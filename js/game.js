import { InputManager } from "./input.js";
import { ObjectManager } from "./objectManager.js";
import { DeviceInteraction } from "./deviceInteraction.js";
import { AudioManager } from "./audio.js";
import { FirstLightLevel } from "./firstLightLevel.js";
import { HUD } from "./hud.js";
import { LEVEL_CONFIGS, getLevelConfig, getLevelSelectionBounds } from "./levels.js";
import { OpticalNetwork } from "./opticalNetwork.js";
import { Renderer } from "./renderer.js";

export const GAME_STATES = Object.freeze({
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
});

const VALID_STATES = new Set(Object.values(GAME_STATES));
const ALLOWED_TRANSITIONS = Object.freeze({
  [GAME_STATES.MENU]: Object.freeze([GAME_STATES.PLAYING]),
  [GAME_STATES.PLAYING]: Object.freeze([
    GAME_STATES.PAUSED,
    GAME_STATES.LEVEL_COMPLETE,
    GAME_STATES.GAME_OVER,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.PAUSED]: Object.freeze([
    GAME_STATES.PLAYING,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.LEVEL_COMPLETE]: Object.freeze([
    GAME_STATES.PLAYING,
    GAME_STATES.MENU,
  ]),
  [GAME_STATES.GAME_OVER]: Object.freeze([
    GAME_STATES.PLAYING,
    GAME_STATES.MENU,
  ]),
});

const LEFT_MOUSE_BUTTON = 0;
const MAX_DELTA_TIME_MS = 100;

export class Game {
  #state = GAME_STATES.MENU;
  #initialized = false;
  #running = false;
  #lastTimestamp = null;
  #level = null;
  #activeLevelId = 1;
  #selectedLevelId = 1;
  #unlockedLevelIds = new Set([1]);
  #completedLevelIds = new Set();
  #campaignNotice = "";
  #lastReflectionCount = 0;

  constructor(canvas, { audioToggleButton = null } = {}) {
    this.renderer = new Renderer(canvas);
    this.hud = new HUD(canvas.width, canvas.height);
    this.input = new InputManager(canvas);
    this.audio = new AudioManager(audioToggleButton);
    this.objectManager = new ObjectManager();
    this.deviceInteraction = new DeviceInteraction(
      this.objectManager,
      this.input,
      { rotationSpeed: Math.PI / 12 },
    );
    this.opticalNetwork = new OpticalNetwork(this.objectManager);
  }

  get state() {
    return this.#state;
  }

  get activeLevelId() {
    return this.#activeLevelId;
  }

  get selectedLevelId() {
    return this.#selectedLevelId;
  }

  get unlockedLevelIds() {
    return [...this.#unlockedLevelIds];
  }

  get completedLevelIds() {
    return [...this.#completedLevelIds];
  }

  initialize() {
    if (this.#initialized) {
      return false;
    }

    this.input.initialize();
    this.#loadLevel(1);
    this.render();
    this.#initialized = true;
    return true;
  }

  setState(nextState, { audioFeedback = true } = {}) {
    if (!VALID_STATES.has(nextState)) {
      throw new RangeError(`Unknown game state: ${nextState}`);
    }

    if (nextState === this.#state) {
      return false;
    }

    if (!ALLOWED_TRANSITIONS[this.#state].includes(nextState)) {
      throw new Error(
        `Cannot transition game state from ${this.#state} to ${nextState}.`,
      );
    }
    if (
      this.#state === GAME_STATES.MENU &&
      nextState === GAME_STATES.PLAYING &&
      !this.#unlockedLevelIds.has(this.#selectedLevelId)
    ) {
      throw new Error("Locked campaign levels cannot be started.");
    }

    const previousState = this.#state;
    this.#state = nextState;
    this.audio.setGameplayActive(nextState === GAME_STATES.PLAYING);
    if (audioFeedback) {
      if (nextState === GAME_STATES.PAUSED) {
        this.audio.playPause();
      } else if (
        previousState === GAME_STATES.PAUSED &&
        nextState === GAME_STATES.PLAYING
      ) {
        this.audio.playResume();
      } else if (nextState === GAME_STATES.LEVEL_COMPLETE) {
        this.audio.playLevelComplete();
      } else if (nextState === GAME_STATES.GAME_OVER) {
        this.audio.playGameOver();
      } else if (
        (previousState === GAME_STATES.MENU &&
          nextState === GAME_STATES.PLAYING) ||
        (previousState !== GAME_STATES.MENU &&
          nextState === GAME_STATES.MENU)
      ) {
        this.audio.playMenu();
      }
    }
    return true;
  }

  start() {
    if (!this.#initialized) {
      throw new Error("Initialize the game before starting its loop.");
    }

    if (this.#running) {
      return false;
    }

    if (typeof requestAnimationFrame !== "function") {
      throw new Error("requestAnimationFrame is not available.");
    }

    this.#running = true;
    this.#lastTimestamp = null;
    requestAnimationFrame(this.#onAnimationFrame);
    return true;
  }

  update(deltaTime) {
    if (this.#state !== GAME_STATES.PLAYING) {
      return;
    }

    const mirrorRotations = new Map(
      this.#level.mirrors.map((mirror) => [mirror, mirror.rotation]),
    );
    this.deviceInteraction.update(deltaTime);
    if (
      this.#level.mirrors.some(
        (mirror) => mirror.rotation !== mirrorRotations.get(mirror),
      )
    ) {
      this.audio.playMirrorRotation();
    }
    this.objectManager.update(deltaTime);
    this.opticalNetwork.update();
    this.renderer.update(deltaTime);

    const tiltInput =
      Number(this.input.isKeyPressed("KeyD")) -
      Number(this.input.isKeyPressed("KeyA"));
    const crystalWasIlluminated = this.#level.crystal.illuminated;
    const completed = this.#level.update(deltaTime, tiltInput);
    if (this.#level.reflectionCount > this.#lastReflectionCount) {
      this.audio.playReflection();
    }
    this.#lastReflectionCount = this.#level.reflectionCount;
    if (!crystalWasIlluminated && this.#level.crystal.illuminated) {
      this.audio.playCrystalActivation();
    }
    if (this.#level.failed) {
      this.setState(GAME_STATES.GAME_OVER);
    } else if (completed) {
      this.#recordLevelCompletion();
      this.setState(GAME_STATES.LEVEL_COMPLETE);
    }
  }

  render() {
    this.renderer.render();
    this.opticalNetwork.render(this.renderer.context);
    this.objectManager.render(this.renderer.context);

    if (this.#state === GAME_STATES.MENU) {
      this.hud.render(this.renderer.context, {
        state: this.#state,
        campaign: this.#campaignContent(),
      });
    } else if (this.#level) {
      this.hud.render(this.renderer.context, {
        state: this.#state,
        ...this.#level.hudContent,
      });
    }

    const stateLabel =
      this.#state === GAME_STATES.MENU
        ? "level selection"
        : this.#state.toLowerCase().replace("_", " ");
    this.renderer.canvas.setAttribute(
      "aria-label",
      `Bioluminescent Reef, level ${this.#activeLevelId}: ${this.#level.name}, ${stateLabel}`,
    );
  }

  #onAnimationFrame = (timestamp) => {
    if (!this.#running) {
      return;
    }

    const elapsedTime =
      this.#lastTimestamp === null ? 0 : timestamp - this.#lastTimestamp;
    const deltaTime = Math.min(
      Math.max(elapsedTime, 0),
      MAX_DELTA_TIME_MS,
    );
    this.#lastTimestamp = timestamp;

    this.#handleStateInput();

    if (this.#state === GAME_STATES.PLAYING) {
      this.update(deltaTime);
    }

    this.render();
    this.input.clearFrameEvents();
    requestAnimationFrame(this.#onAnimationFrame);
  };

  #handleStateInput() {
    if (this.input.wasKeyPressed("KeyM")) {
      this.audio.toggleMuted();
    }

    const startPressed =
      this.input.wasKeyPressed("Enter") ||
      this.input.wasKeyPressed("NumpadEnter") ||
      this.input.wasKeyPressed("Space");
    const pausePressed = this.input.wasKeyPressed("KeyP");
    const restartPressed = this.input.wasKeyPressed("KeyR");
    const campaignPressed = this.input.wasKeyPressed("Escape");

    if (this.#state === GAME_STATES.MENU) {
      this.#handleCampaignSelection();
      if (startPressed) {
        if (this.#loadLevel(this.#selectedLevelId)) {
          this.setState(GAME_STATES.PLAYING);
        }
      }
      return;
    }

    if (
      [GAME_STATES.PLAYING, GAME_STATES.PAUSED].includes(this.#state) &&
      campaignPressed
    ) {
      this.setState(GAME_STATES.MENU);
      return;
    }

    if (this.#state === GAME_STATES.PLAYING && pausePressed) {
      this.setState(GAME_STATES.PAUSED);
      return;
    }

    if (
      [GAME_STATES.PLAYING, GAME_STATES.PAUSED].includes(this.#state) &&
      restartPressed
    ) {
      this.#restartActiveLevel();
      return;
    }

    if (this.#state === GAME_STATES.PAUSED && (pausePressed || startPressed)) {
      this.setState(GAME_STATES.PLAYING);
      return;
    }

    if (
      [GAME_STATES.LEVEL_COMPLETE, GAME_STATES.GAME_OVER].includes(this.#state)
    ) {
      if (restartPressed) {
        this.#restartActiveLevel();
      } else if (startPressed) {
        this.setState(GAME_STATES.MENU);
      }
    }
  }

  #handleCampaignSelection() {
    const leftPressed =
      this.input.wasKeyPressed("ArrowLeft") ||
      this.input.wasKeyPressed("ArrowUp");
    const rightPressed =
      this.input.wasKeyPressed("ArrowRight") ||
      this.input.wasKeyPressed("ArrowDown");

    if (leftPressed !== rightPressed) {
      this.#selectNextUnlockedLevel(leftPressed ? -1 : 1);
    }

    for (const level of LEVEL_CONFIGS) {
      if (
        this.input.wasKeyPressed(`Digit${level.id}`) ||
        this.input.wasKeyPressed(`Numpad${level.id}`)
      ) {
        this.#selectLevel(level.id);
      }
    }

    if (this.input.wasMouseButtonPressed(LEFT_MOUSE_BUTTON)) {
      const position = this.input.getMousePosition();
      if (position.insideCanvas) {
        for (let index = 0; index < LEVEL_CONFIGS.length; index += 1) {
          const bounds = getLevelSelectionBounds(index);
          if (
            position.x >= bounds.x &&
            position.x <= bounds.x + bounds.width &&
            position.y >= bounds.y &&
            position.y <= bounds.y + bounds.height
          ) {
            this.#selectLevel(LEVEL_CONFIGS[index].id);
            break;
          }
        }
      }
    }
  }

  #selectNextUnlockedLevel(direction) {
    const unlockedLevels = LEVEL_CONFIGS.filter((level) =>
      this.#unlockedLevelIds.has(level.id),
    );
    const currentIndex = unlockedLevels.findIndex(
      (level) => level.id === this.#selectedLevelId,
    );
    const nextIndex =
      (currentIndex + direction + unlockedLevels.length) %
      unlockedLevels.length;
    this.#selectLevel(unlockedLevels[nextIndex].id);
  }

  #selectLevel(levelId) {
    const configuration = getLevelConfig(levelId);
    if (!configuration) {
      return false;
    }
    if (!this.#unlockedLevelIds.has(levelId)) {
      this.#campaignNotice = `LOCKED - complete ${getLevelConfig(levelId - 1).name} to unlock this level.`;
      return false;
    }

    const selectionChanged = this.#selectedLevelId !== levelId;
    this.#selectedLevelId = levelId;
    this.#campaignNotice = "";
    if (selectionChanged) {
      this.audio.playMenu();
    }
    return true;
  }

  #loadLevel(levelId) {
    const configuration = getLevelConfig(levelId);
    if (!configuration) {
      throw new RangeError(`Unknown campaign level: ${levelId}`);
    }
    if (!this.#unlockedLevelIds.has(levelId)) {
      this.#campaignNotice = `LOCKED - complete ${getLevelConfig(levelId - 1).name} to unlock this level.`;
      return false;
    }

    this.deviceInteraction.clearSelection();
    this.opticalNetwork.clear();
    this.#level?.dispose();
    this.objectManager.clear();

    this.#level = new FirstLightLevel(
      this.objectManager,
      this.renderer.canvas,
      configuration,
    );
    this.#lastReflectionCount = 0;
    this.#activeLevelId = levelId;
    this.#selectedLevelId = levelId;
    this.#campaignNotice = "";
    return true;
  }

  #restartActiveLevel() {
    this.#loadLevel(this.#activeLevelId);
    if (this.#state !== GAME_STATES.PLAYING) {
      this.setState(GAME_STATES.PLAYING, { audioFeedback: false });
    }
    this.audio.playRestart();
  }

  #recordLevelCompletion() {
    this.#completedLevelIds.add(this.#activeLevelId);
    const nextLevelId = this.#activeLevelId + 1;
    if (getLevelConfig(nextLevelId)) {
      this.#unlockedLevelIds.add(nextLevelId);
      this.#selectedLevelId = nextLevelId;
      this.#campaignNotice = `${getLevelConfig(nextLevelId).name} unlocked.`;
    } else {
      this.#selectedLevelId = this.#activeLevelId;
      this.#campaignNotice = "All five levels complete.";
    }
  }

  #campaignContent() {
    return {
      notice: this.#campaignNotice,
      levels: LEVEL_CONFIGS.map((level, index) => ({
        id: level.id,
        name: level.name,
        description: level.description,
        difficulty: level.difficulty,
        unlocked: this.#unlockedLevelIds.has(level.id),
        completed: this.#completedLevelIds.has(level.id),
        selected: this.#selectedLevelId === level.id,
        bounds: getLevelSelectionBounds(index),
      })),
    };
  }
}
