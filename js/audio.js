const AUDIO_EVENTS = Object.freeze({
  ui: Object.freeze({
    cooldown: 90,
    notes: [{ frequency: 660, duration: 0.065, volume: 0.055 }],
  }),
  menu: Object.freeze({
    cooldown: 120,
    notes: [
      { frequency: 740, duration: 0.075, volume: 0.045 },
      { frequency: 988, offset: 0.025, duration: 0.08, volume: 0.035 },
    ],
  }),
  mirror: Object.freeze({
    cooldown: 100,
    notes: [
      {
        frequency: 720,
        endFrequency: 560,
        duration: 0.055,
        volume: 0.035,
      },
    ],
  }),
  reflection: Object.freeze({
    cooldown: 160,
    notes: [
      { frequency: 660, duration: 0.13, volume: 0.045 },
      { frequency: 990, offset: 0.025, duration: 0.15, volume: 0.025 },
    ],
  }),
  crystal: Object.freeze({
    cooldown: 500,
    notes: [
      { frequency: 587.33, duration: 0.32, volume: 0.045 },
      { frequency: 783.99, offset: 0.055, duration: 0.34, volume: 0.04 },
      { frequency: 1174.66, offset: 0.11, duration: 0.4, volume: 0.025 },
    ],
  }),
  complete: Object.freeze({
    cooldown: 800,
    notes: [
      { frequency: 523.25, duration: 0.42, volume: 0.045 },
      { frequency: 659.25, offset: 0.07, duration: 0.42, volume: 0.04 },
      { frequency: 783.99, offset: 0.14, duration: 0.46, volume: 0.035 },
      { frequency: 1046.5, offset: 0.21, duration: 0.5, volume: 0.025 },
    ],
  }),
  gameOver: Object.freeze({
    cooldown: 800,
    notes: [
      { frequency: 392, duration: 0.2, volume: 0.035 },
      { frequency: 293.66, offset: 0.08, duration: 0.23, volume: 0.03 },
      { frequency: 220, offset: 0.16, duration: 0.3, volume: 0.025 },
    ],
  }),
});

const MUSIC_DURATION_SECONDS = 16;
const MASTER_VOLUME = 0.7;
const EFFECT_VOLUME_MULTIPLIER = 2;

export class AudioManager {
  #button;
  #context = null;
  #masterGain = null;
  #muted = false;
  #unavailable = false;
  #hasUserGesture = false;
  #gameplayActive = false;
  #musicSource = null;
  #musicFilter = null;
  #musicGain = null;
  #musicStopTimer = null;
  #musicGeneration = 0;
  #pendingCompletionTimer = null;
  #activeEffects = new Set();
  #lastEffectTimes = new Map();
  #disposed = false;

  constructor(toggleButton = null) {
    if (
      toggleButton !== null &&
      (typeof toggleButton.addEventListener !== "function" ||
        typeof toggleButton.setAttribute !== "function")
    ) {
      throw new TypeError("AudioManager requires a button element for its toggle.");
    }

    this.#button = toggleButton;
    this.#syncToggleButton();
    window.addEventListener("pointerdown", this.#handleUserGesture, true);
    window.addEventListener("keydown", this.#handleUserGesture, true);
    window.addEventListener("pagehide", this.dispose, { once: true });
    this.#button?.addEventListener("click", this.#handleToggleClick);
  }

  get muted() {
    return this.#muted;
  }

  toggleMuted() {
    if (this.#disposed || this.#unavailable) {
      return this.#muted;
    }

    this.#muted = !this.#muted;
    if (!this.#muted) {
      this.#hasUserGesture = true;
      this.#resumeContext();
      if (this.#gameplayActive) {
        this.#startMusic();
      }
    }
    this.#applyMasterGain();
    this.#syncToggleButton();
    this.playUi();
    return this.#muted;
  }

  setGameplayActive(active) {
    if (typeof active !== "boolean") {
      throw new TypeError("Gameplay audio state must be a boolean.");
    }

    this.#cancelPendingCompletion();
    this.#gameplayActive = active;
    if (active) {
      if (this.#hasUserGesture && !this.#muted) {
        this.#resumeContext();
        this.#startMusic();
      }
    } else {
      this.#stopMusic();
    }
  }

  playUi() {
    this.#playEffect("ui");
  }

  playMenu() {
    this.#playEffect("menu");
  }

  playMirrorRotation() {
    this.#playEffect("mirror");
  }

  playReflection() {
    this.#playEffect("reflection");
  }

  playCrystalActivation() {
    this.#playEffect("crystal");
  }

  playLevelComplete() {
    this.#cancelPendingCompletion();
    this.#pendingCompletionTimer = window.setTimeout(() => {
      this.#pendingCompletionTimer = null;
      this.#playEffect("complete");
    }, 350);
  }

  playGameOver() {
    this.#playEffect("gameOver");
  }

  playPause() {
    this.playUi();
  }

  playResume() {
    this.playUi();
  }

  playRestart() {
    this.playUi();
  }

  dispose = () => {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    this.#gameplayActive = false;
    window.removeEventListener("pointerdown", this.#handleUserGesture, true);
    window.removeEventListener("keydown", this.#handleUserGesture, true);
    this.#button?.removeEventListener("click", this.#handleToggleClick);
    if (this.#musicStopTimer !== null) {
      window.clearTimeout(this.#musicStopTimer);
      this.#musicStopTimer = null;
    }
    this.#cancelPendingCompletion();
    this.#disposeMusic();
    for (const effect of this.#activeEffects) {
      for (const oscillator of effect.oscillators) {
        try {
          oscillator.stop();
        } catch (error) {
          if (error.name !== "InvalidStateError") {
            console.warn("Could not stop a game sound effect.", error);
          }
        }
      }
    }
    this.#activeEffects.clear();
    if (this.#context && this.#context.state !== "closed") {
      this.#context.close().catch((error) => this.#reportAudioError(error));
    }
  };

  #handleToggleClick = () => {
    this.toggleMuted();
  };

  #handleUserGesture = () => {
    if (this.#disposed) {
      return;
    }
    this.#hasUserGesture = true;
    if (!this.#muted) {
      this.#resumeContext();
    }
  };

  #resumeContext() {
    const context = this.#ensureContext();
    if (!context || context.state === "running" || context.state === "closed") {
      return;
    }

    context.resume().catch((error) => this.#reportAudioError(error));
  }

  #ensureContext() {
    if (this.#context || this.#unavailable) {
      return this.#context;
    }

    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      this.#markUnavailable(new Error("Web Audio API is not supported."));
      return null;
    }

    try {
      this.#context = new AudioContextConstructor();
      this.#masterGain = this.#context.createGain();
      this.#masterGain.gain.value = this.#muted ? 0 : MASTER_VOLUME;
      this.#masterGain.connect(this.#context.destination);
      return this.#context;
    } catch (error) {
      this.#markUnavailable(error);
      return null;
    }
  }

  #applyMasterGain() {
    if (!this.#context || !this.#masterGain) {
      return;
    }

    const now = this.#context.currentTime;
    this.#masterGain.gain.cancelScheduledValues(now);
    this.#masterGain.gain.setTargetAtTime(
      this.#muted ? 0 : MASTER_VOLUME,
      now,
      0.025,
    );
  }

  #startMusic() {
    const context = this.#ensureContext();
    if (
      !context ||
      this.#muted ||
      !this.#gameplayActive ||
      !this.#hasUserGesture
    ) {
      return;
    }

    if (this.#musicStopTimer !== null) {
      window.clearTimeout(this.#musicStopTimer);
      this.#musicStopTimer = null;
    }
    try {
      if (!this.#musicSource) {
        this.#createMusicLoop(context);
      }

      const now = context.currentTime;
      const gain = this.#musicGain.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(0.65, now + 1.2);
    } catch (error) {
      this.#reportAudioError(error);
    }
  }

  #createMusicLoop(context) {
    const frameCount = Math.floor(
      context.sampleRate * MUSIC_DURATION_SECONDS,
    );
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const samples = buffer.getChannelData(0);
    const frequencies = [73.4375, 110, 146.875, 220, 293.75];

    for (let frame = 0; frame < frameCount; frame += 1) {
      const time = frame / context.sampleRate;
      const swell =
        0.82 +
        0.11 * Math.sin((Math.PI * 2 * time) / MUSIC_DURATION_SECONDS) +
        0.07 * Math.sin((Math.PI * 4 * time) / MUSIC_DURATION_SECONDS);
      const chord =
        0.34 * Math.sin(Math.PI * 2 * frequencies[0] * time) +
        0.25 * Math.sin(Math.PI * 2 * frequencies[1] * time) +
        0.2 * Math.sin(Math.PI * 2 * frequencies[2] * time) +
        0.13 * Math.sin(Math.PI * 2 * frequencies[3] * time) +
        0.08 * Math.sin(Math.PI * 2 * frequencies[4] * time);
      samples[frame] = 0.4 * swell * chord;
    }

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 900;
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.#masterGain);
    source.start();
    this.#musicSource = source;
    this.#musicFilter = filter;
    this.#musicGain = gain;
  }

  #stopMusic() {
    if (!this.#musicSource || !this.#context) {
      return;
    }

    const generation = ++this.#musicGeneration;
    const now = this.#context.currentTime;
    const gain = this.#musicGain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0, now + 0.45);
    this.#musicStopTimer = window.setTimeout(() => {
      this.#musicStopTimer = null;
      if (generation === this.#musicGeneration && !this.#gameplayActive) {
        this.#disposeMusic();
      }
    }, 500);
  }

  #disposeMusic() {
    const source = this.#musicSource;
    const filter = this.#musicFilter;
    const gain = this.#musicGain;
    this.#musicSource = null;
    this.#musicFilter = null;
    this.#musicGain = null;
    if (!source) {
      return;
    }
    try {
      source.stop();
    } catch (error) {
      if (error.name !== "InvalidStateError") {
        this.#reportAudioError(error);
      }
    }
    source.disconnect();
    filter.disconnect();
    gain.disconnect();
  }

  #cancelPendingCompletion() {
    if (this.#pendingCompletionTimer !== null) {
      window.clearTimeout(this.#pendingCompletionTimer);
      this.#pendingCompletionTimer = null;
    }
  }

  #playEffect(name) {
    const event = AUDIO_EVENTS[name];
    if (
      !event ||
      this.#disposed ||
      this.#muted ||
      !this.#hasUserGesture ||
      this.#activeEffects.size >= 4
    ) {
      return false;
    }

    const context = this.#ensureContext();
    if (!context) {
      return false;
    }
    const nowMs = performance.now();
    const lastPlayed = this.#lastEffectTimes.get(name) ?? -Infinity;
    if (nowMs - lastPlayed < event.cooldown) {
      return false;
    }
    this.#lastEffectTimes.set(name, nowMs);

    const group = { oscillators: [], remaining: event.notes.length };
    this.#activeEffects.add(group);
    try {
      const startTime = context.currentTime + 0.01;
      for (const note of event.notes) {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        const noteStart = startTime + (note.offset ?? 0);
        const noteEnd = noteStart + note.duration;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(note.frequency, noteStart);
        if (note.endFrequency) {
          oscillator.frequency.exponentialRampToValueAtTime(
            note.endFrequency,
            noteStart + note.duration * 0.75,
          );
        }
        envelope.gain.setValueAtTime(0.0001, noteStart);
        envelope.gain.linearRampToValueAtTime(
          note.volume * EFFECT_VOLUME_MULTIPLIER,
          noteStart + 0.012,
        );
        envelope.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
        oscillator.connect(envelope);
        envelope.connect(this.#masterGain);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
          group.remaining -= 1;
          if (group.remaining === 0) {
            this.#activeEffects.delete(group);
          }
        };
        group.oscillators.push(oscillator);
        oscillator.start(noteStart);
        oscillator.stop(noteEnd + 0.02);
      }
      return true;
    } catch (error) {
      this.#reportAudioError(error);
      return false;
    }
  }

  #syncToggleButton() {
    if (!this.#button) {
      return;
    }
    this.#button.textContent = this.#unavailable
      ? "Sound: unavailable"
      : `Sound: ${this.#muted ? "off" : "on"}`;
    this.#button.setAttribute("aria-pressed", String(!this.#muted));
    this.#button.setAttribute(
      "aria-label",
      this.#unavailable
        ? "Sound unavailable in this browser"
        : `Mute game music and sound effects: ${this.#muted ? "off" : "on"}`,
    );
    this.#button.disabled = this.#unavailable;
  }

  #markUnavailable(error) {
    if (this.#unavailable) {
      return;
    }
    this.#reportAudioError(error);
  }

  #reportAudioError(error) {
    if (this.#unavailable) {
      return;
    }
    this.#unavailable = true;
    console.warn("Game audio is unavailable; gameplay will continue.", error);
    if (this.#musicStopTimer !== null) {
      window.clearTimeout(this.#musicStopTimer);
      this.#musicStopTimer = null;
    }
    this.#disposeMusic();
    const context = this.#context;
    this.#context = null;
    this.#masterGain = null;
    this.#activeEffects.clear();
    this.#syncToggleButton();
    if (context && context.state !== "closed") {
      context
        .close()
        .catch((closeError) =>
          console.warn("Could not close the game audio context.", closeError),
        );
    }
  }
}
