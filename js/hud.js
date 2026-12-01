const CONTEXT_METHODS = ["save", "restore", "fillRect", "fillText"];

const STATE_MESSAGES = Object.freeze({
  MENU: Object.freeze({
    title: "THE FIRST LIGHT",
    instruction: "Press ENTER to begin",
  }),
  PAUSED: Object.freeze({
    title: "PAUSED",
    instruction: "Press P or ENTER to resume",
  }),
  GAME_OVER: Object.freeze({
    title: "CRYSTAL LOST",
    instruction: "The crystal fell from the beam. Press R to retry.",
  }),
  LEVEL_COMPLETE: Object.freeze({
    title: "LEVEL COMPLETE",
    instruction: "The crystal is illuminated. Press R to play again.",
  }),
});

export class HUD {
  constructor(width, height) {
    if (
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0
    ) {
      throw new RangeError("HUD dimensions must be positive finite numbers.");
    }

    this.width = width;
    this.height = height;
  }

  render(
    context,
    {
      state,
      title,
      objective,
      labels = [],
      feedback = "",
      hint = "",
      stability = null,
      tide = null,
    },
  ) {
    if (
      !context ||
      CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("HUD rendering requires a Canvas 2D context.");
    }
    if (typeof title !== "string" || typeof objective !== "string") {
      throw new TypeError("HUD title and objective must be strings.");
    }
    if (typeof hint !== "string") {
      throw new TypeError("HUD alignment hint must be a string.");
    }
    if (
      stability !== null &&
      (!Number.isFinite(stability) || stability < 0 || stability > 1)
    ) {
      throw new RangeError("HUD stability must be between 0 and 1.");
    }
    if (
      tide !== null &&
      (typeof tide.message !== "string" ||
        typeof tide.phase !== "string" ||
        !Number.isFinite(tide.timeRemainingRatio) ||
        tide.timeRemainingRatio < 0 ||
        tide.timeRemainingRatio > 1)
    ) {
      throw new TypeError("HUD tide status is invalid.");
    }

    context.save();
    try {
      if (stability !== null) {
        this.#drawStabilityMeter(context, stability);
      }
      if (tide !== null) {
        this.#drawTideStatus(context, tide);
      }

      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "rgba(3, 18, 35, 0.78)";
      context.fillRect(this.width * 0.26, 18, this.width * 0.48, 66);
      context.fillStyle = "#e7ffff";
      context.font = "600 21px system-ui, sans-serif";
      context.fillText(title, this.width / 2, 42);
      context.font = "14px system-ui, sans-serif";
      context.fillStyle = "#b9e8ef";
      context.fillText(objective, this.width / 2, 66);

      context.font = "13px system-ui, sans-serif";
      context.fillStyle = "#d6f7fa";
      for (const label of labels) {
        context.fillText(label.text, label.x, label.y);
      }

      if (feedback) {
        context.fillStyle = "#ffd8a1";
        context.font = "600 14px system-ui, sans-serif";
        context.fillText(feedback, this.width / 2, 105);
      }

      if (hint) {
        context.fillStyle = "rgba(201, 246, 239, 0.9)";
        context.font = "600 12px system-ui, sans-serif";
        context.fillText(hint, this.width / 2, 168);
      }

      const stateMessage = STATE_MESSAGES[state];
      if (stateMessage) {
        this.#drawStateOverlay(context, stateMessage);
      }

      context.textAlign = "right";
      context.fillStyle = "rgba(218, 249, 250, 0.86)";
      context.font = "13px system-ui, sans-serif";
      context.fillText("P: pause   R: restart", this.width - 22, 30);
    } finally {
      context.restore();
    }
  }

  #drawStabilityMeter(context, stability) {
    const isLow = stability <= 0.35;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.font = "600 12px system-ui, sans-serif";
    context.fillStyle = isLow ? "#ffc09f" : "#c8f5ed";
    context.fillText(
      isLow ? "STABILITY - LOW" : `STABILITY ${Math.round(stability * 100)}%`,
      24,
      28,
    );
    context.fillStyle = "rgba(4, 24, 39, 0.8)";
    context.fillRect(24, 39, 180, 12);
    context.fillStyle = isLow ? "#ff8e72" : "#73e3d1";
    context.fillRect(26, 41, 176 * stability, 8);
  }

  #drawTideStatus(context, tide) {
    const phaseColors = {
      open: "#9af4df",
      warning: "#ffd18b",
      growing: "#ffc18f",
      active: "#ff9d8c",
      retracting: "#a7e8ef",
    };
    const color = phaseColors[tide.phase] ?? "#c8f5ed";

    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "600 12px system-ui, sans-serif";
    context.fillStyle = "rgba(3, 18, 35, 0.72)";
    context.fillRect(342, 116, 316, 36);
    context.fillStyle = color;
    context.fillText(tide.message, this.width / 2, 128);
    context.fillStyle = "rgba(4, 24, 39, 0.82)";
    context.fillRect(402, 140, 196, 5);
    context.fillStyle = color;
    context.fillRect(405, 141, 190 * tide.timeRemainingRatio, 3);
  }

  #drawStateOverlay(context, { title, instruction }) {
    context.fillStyle = "rgba(1, 10, 27, 0.62)";
    context.fillRect(0, 0, this.width, this.height);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#edffff";
    context.font = "700 42px system-ui, sans-serif";
    context.shadowColor = "#4fdde9";
    context.shadowBlur = 18;
    context.fillText(title, this.width / 2, this.height / 2 - 24);
    context.shadowBlur = 0;
    context.font = "18px system-ui, sans-serif";
    context.fillStyle = "#c7eef0";
    context.fillText(instruction, this.width / 2, this.height / 2 + 28);
  }
}
