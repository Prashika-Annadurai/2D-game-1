import { GameObject } from "./gameObject.js";

const DEFAULT_DURATIONS = Object.freeze({
  openDuration: 10000,
  warningDuration: 4000,
  growthDuration: 2500,
  activeDuration: 3500,
  retractionDuration: 2000,
});

const PHASE_ORDER = Object.freeze([
  "open",
  "warning",
  "growing",
  "active",
  "retracting",
]);

const CONTEXT_METHODS = [
  "save",
  "restore",
  "beginPath",
  "moveTo",
  "lineTo",
  "closePath",
  "fill",
  "fillRect",
  "stroke",
  "arc",
];

export class TideBarrier extends GameObject {
  #durations;
  #cycleDuration;
  #elapsed = 0;

  constructor({
    id,
    x,
    y,
    width,
    height,
    active = true,
    visible = true,
    opacity = 1,
    openDuration = DEFAULT_DURATIONS.openDuration,
    warningDuration = DEFAULT_DURATIONS.warningDuration,
    growthDuration = DEFAULT_DURATIONS.growthDuration,
    activeDuration = DEFAULT_DURATIONS.activeDuration,
    retractionDuration = DEFAULT_DURATIONS.retractionDuration,
  } = {}) {
    const durations = {
      open: openDuration,
      warning: warningDuration,
      growing: growthDuration,
      active: activeDuration,
      retracting: retractionDuration,
    };

    if (
      ![x, y, width, height].every(Number.isFinite) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError("Tide barrier position and dimensions are invalid.");
    }
    if (
      Object.values(durations).some(
        (duration) => !Number.isFinite(duration) || duration <= 0,
      )
    ) {
      throw new RangeError("Tide barrier phase durations must be positive finite numbers.");
    }
    const cycleDuration = Object.values(durations).reduce(
      (total, duration) => total + duration,
      0,
    );
    if (!Number.isFinite(cycleDuration)) {
      throw new RangeError("Tide barrier cycle duration must be finite.");
    }

    super({
      id: id ?? "tide-barrier",
      type: "tide-barrier",
      x,
      y,
      width,
      height,
      active,
      visible,
      opacity,
    });

    this.#durations = durations;
    this.#cycleDuration = cycleDuration;
  }

  get phase() {
    return this.#getPhaseState().phase;
  }

  get phaseProgress() {
    const { elapsed, duration } = this.#getPhaseState();
    return elapsed / duration;
  }

  get phaseTimeRemaining() {
    const { elapsed, duration } = this.#getPhaseState();
    return duration - elapsed;
  }

  get growthProgress() {
    const { phase, elapsed, duration } = this.#getPhaseState();

    if (phase === "growing") {
      return elapsed / duration;
    }
    if (phase === "active") {
      return 1;
    }
    if (phase === "retracting") {
      return 1 - elapsed / duration;
    }
    return 0;
  }

  get isFullyGrown() {
    return this.active && this.growthProgress >= 1;
  }

  get isBlocking() {
    return this.active && this.growthProgress > 0;
  }

  getCollisionBounds() {
    const progress = this.growthProgress;
    if (!this.isBlocking) {
      return null;
    }

    const grownHeight = this.height * progress;
    return {
      x: this.x,
      y: this.y + this.height - grownHeight,
      width: this.width,
      height: grownHeight,
    };
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Tide barrier delta time must be non-negative.");
    }
    if (!this.active || deltaTime === 0) {
      return;
    }

    this.#elapsed = (this.#elapsed + deltaTime) % this.#cycleDuration;
  }

  reset() {
    this.#elapsed = 0;
    return this;
  }

  render(context) {
    if (!this.visible || this.opacity === 0) {
      return false;
    }
    if (
      !context ||
      CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Tide barrier rendering requires a Canvas 2D context.");
    }

    const progress = this.growthProgress;
    const baseY = this.y + this.height;
    const visibleHeight = Math.max(this.height * progress, Math.min(7, this.height));
    const topY = baseY - visibleHeight;
    const centerX = this.x + this.width / 2;
    const phasePulse =
      this.phase === "warning"
        ? 0.5 + 0.5 * Math.sin(this.phaseProgress * Math.PI * 2)
        : 0;

    context.save();
    try {
      context.globalAlpha *= this.opacity * (this.active ? 1 : 0.4);
      context.shadowColor = this.phase === "warning" ? "#ffd28c" : "#72e7dd";
      context.shadowBlur = (progress > 0 ? 8 + progress * 12 : 2) + phasePulse * 8;

      if (progress > 0) {
        context.fillStyle = `rgba(92, 207, 198, ${0.14 + progress * 0.14})`;
        context.fillRect(this.x, topY, this.width, baseY - topY);
      }

      context.beginPath();
      context.moveTo(this.x + this.width * 0.12, baseY);
      context.lineTo(this.x + this.width * 0.28, baseY - visibleHeight * 0.36);
      context.lineTo(this.x + this.width * 0.43, baseY - visibleHeight * 0.2);
      context.lineTo(centerX, topY);
      context.lineTo(this.x + this.width * 0.62, baseY - visibleHeight * 0.3);
      context.lineTo(this.x + this.width * 0.83, baseY - visibleHeight * 0.5);
      context.lineTo(this.x + this.width * 0.92, baseY);
      context.closePath();
      context.fillStyle =
        this.phase === "warning"
          ? `rgba(255, 190, 130, ${0.22 + phasePulse * 0.12})`
          : `rgba(101, 222, 207, ${0.2 + progress * 0.28})`;
      context.fill();
      context.strokeStyle =
        this.phase === "warning" ? "#ffd28c" : "rgba(160, 255, 237, 0.9)";
      context.lineWidth = 2;
      context.stroke();

      context.beginPath();
      context.moveTo(centerX, baseY - visibleHeight * 0.18);
      context.lineTo(this.x + this.width * 0.08, baseY - visibleHeight * 0.58);
      context.moveTo(centerX, baseY - visibleHeight * 0.38);
      context.lineTo(this.x + this.width * 0.96, baseY - visibleHeight * 0.76);
      context.moveTo(centerX, baseY - visibleHeight * 0.62);
      context.lineTo(this.x + this.width * 0.38, baseY - visibleHeight * 0.9);
      context.strokeStyle = "rgba(192, 255, 240, 0.86)";
      context.lineWidth = 2;
      context.stroke();

      context.beginPath();
      context.arc(centerX, baseY - visibleHeight * 0.52, 2.5, 0, Math.PI * 2);
      context.arc(
        this.x + this.width * 0.3,
        baseY - visibleHeight * 0.68,
        1.8,
        0,
        Math.PI * 2,
      );
      context.arc(
        this.x + this.width * 0.72,
        baseY - visibleHeight * 0.34,
        1.8,
        0,
        Math.PI * 2,
      );
      context.fillStyle = "#d1fff0";
      context.fill();
    } finally {
      context.restore();
    }

    return true;
  }

  #getPhaseState() {
    let remainingElapsed = this.#elapsed;

    for (const phase of PHASE_ORDER) {
      const duration = this.#durations[phase];
      if (remainingElapsed < duration) {
        return { phase, elapsed: remainingElapsed, duration };
      }
      remainingElapsed -= duration;
    }

    const finalPhase = PHASE_ORDER[PHASE_ORDER.length - 1];
    return {
      phase: finalPhase,
      elapsed: 0,
      duration: this.#durations[finalPhase],
    };
  }
}
