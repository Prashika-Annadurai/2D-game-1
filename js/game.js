import { InputManager } from "./input.js";
import { ObjectManager } from "./objectManager.js";
import { DeviceInteraction } from "./deviceInteraction.js";
import { FirstLightLevel } from "./firstLightLevel.js";
import { HUD } from "./hud.js";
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

const MAX_DELTA_TIME_MS = 100;

export class Game {
  #state = GAME_STATES.MENU;
  #initialized = false;
  #running = false;
  #lastTimestamp = null;
  #level = null;

  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.hud = new HUD(canvas.width, canvas.height);
    this.input = new InputManager(canvas);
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

  initialize() {
    if (this.#initialized) {
      return false;
    }

    this.input.initialize();
    this.#level = new FirstLightLevel(
      this.objectManager,
      this.renderer.canvas,
    );
    this.render();
    this.#initialized = true;
    return true;
  }

  setState(nextState) {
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

    this.#state = nextState;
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

    this.deviceInteraction.update(deltaTime);
    this.objectManager.update(deltaTime);
    this.opticalNetwork.update();
    this.renderer.update(deltaTime);

    const tiltInput =
      Number(this.input.isKeyPressed("KeyD")) -
      Number(this.input.isKeyPressed("KeyA"));
    const completed = this.#level.update(deltaTime, tiltInput);
    if (this.#level.failed) {
      this.setState(GAME_STATES.GAME_OVER);
    } else if (completed) {
      this.setState(GAME_STATES.LEVEL_COMPLETE);
    }
  }

  render() {
    this.renderer.render();
    this.opticalNetwork.render(this.renderer.context);
    this.objectManager.render(this.renderer.context);
    if (this.#level) {
      this.hud.render(this.renderer.context, {
        state: this.#state,
        ...this.#level.hudContent,
      });
    }
    this.renderer.canvas.setAttribute(
      "aria-label",
      `Bioluminescent Reef, The First Light, ${this.#state.toLowerCase().replace("_", " ")}`,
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
    const startPressed =
      this.input.wasKeyPressed("Enter") ||
      this.input.wasKeyPressed("NumpadEnter") ||
      this.input.wasKeyPressed("Space");
    const pausePressed = this.input.wasKeyPressed("KeyP");
    const restartPressed = this.input.wasKeyPressed("KeyR");

    if (this.#state === GAME_STATES.MENU && startPressed) {
      this.setState(GAME_STATES.PLAYING);
      return;
    }

    if (
      this.#state === GAME_STATES.PLAYING &&
      pausePressed
    ) {
      this.setState(GAME_STATES.PAUSED);
      return;
    }

    if (this.#state === GAME_STATES.PAUSED && (pausePressed || startPressed)) {
      this.setState(GAME_STATES.PLAYING);
      return;
    }

    if (
      restartPressed &&
      [
        GAME_STATES.PLAYING,
        GAME_STATES.PAUSED,
        GAME_STATES.LEVEL_COMPLETE,
        GAME_STATES.GAME_OVER,
      ].includes(
        this.#state,
      )
    ) {
      this.#level.reset();
      this.deviceInteraction.clearSelection();
      if (this.#state !== GAME_STATES.PLAYING) {
        this.setState(GAME_STATES.PLAYING);
      }
    }
  }
}
