const CONTEXT_METHODS = [
  "save",
  "restore",
  "fillRect",
  "strokeRect",
  "fillText",
];

const STATE_MESSAGES = Object.freeze({
  MENU: Object.freeze({
    title: "CAMPAIGN",
    instruction: "Choose an unlocked level",
  }),
  PAUSED: Object.freeze({
    title: "PAUSED",
    instruction: "Press P or ENTER to resume",
  }),
  GAME_OVER: Object.freeze({
    title: "CRYSTAL LOST",
    instruction: "The crystal fell. Press R to retry or ENTER for the campaign.",
  }),
  LEVEL_COMPLETE: Object.freeze({
    title: "LEVEL COMPLETE",
    instruction: "Press ENTER for the campaign or R to replay this level.",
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
      controls,
      labels = [],
      feedback = "",
      hint = "",
      stability = null,
      tide = null,
      campaign = null,
    },
  ) {
    if (
      !context ||
      CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("HUD rendering requires a Canvas 2D context.");
    }
    if (state === "MENU") {
      if (
        !campaign ||
        !Array.isArray(campaign.levels) ||
        campaign.levels.length !== 5 ||
        campaign.levels.some(
          (level) =>
            !level ||
            typeof level.name !== "string" ||
            typeof level.description !== "string" ||
            typeof level.difficulty !== "string" ||
            typeof level.unlocked !== "boolean" ||
            typeof level.completed !== "boolean" ||
            typeof level.selected !== "boolean" ||
            !level.bounds ||
            ![
              level.bounds.x,
              level.bounds.y,
              level.bounds.width,
              level.bounds.height,
            ].every(Number.isFinite),
        ) ||
        typeof campaign.notice !== "string"
      ) {
        throw new TypeError("Campaign selection data is invalid.");
      }

      context.save();
      try {
        this.#drawCampaignSelection(context, campaign);
      } finally {
        context.restore();
      }
      return true;
    }

    if (
      typeof title !== "string" ||
      typeof objective !== "string" ||
      typeof controls !== "string"
    ) {
      throw new TypeError("HUD title, objective, and controls must be strings.");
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
      context.fillText(objective, this.width / 2, 66, this.width * 0.47);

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

      context.textAlign = "center";
      context.fillStyle = "rgba(218, 249, 250, 0.88)";
      context.font = "12px system-ui, sans-serif";
      context.fillText(controls, this.width / 2, this.height - 18, this.width - 36);

      const stateMessage = STATE_MESSAGES[state];
      if (stateMessage) {
        this.#drawStateOverlay(context, stateMessage);
      }

      context.textAlign = "right";
      context.fillStyle = "rgba(218, 249, 250, 0.86)";
      context.font = "13px system-ui, sans-serif";
      context.fillText("P: pause   R: restart   ESC: campaign", this.width - 22, 30);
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

  #drawCampaignSelection(context, campaign) {
    context.fillStyle = "rgba(1, 10, 27, 0.84)";
    context.fillRect(0, 0, this.width, this.height);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#edffff";
    context.font = "700 34px system-ui, sans-serif";
    context.shadowColor = "#4fdde9";
    context.shadowBlur = 14;
    context.fillText("BIOLUMINESCENT REEF", this.width / 2, 54);
    context.shadowBlur = 0;
    context.font = "600 15px system-ui, sans-serif";
    context.fillStyle = "#b9e8ef";
    context.fillText("FIVE-LEVEL CAMPAIGN", this.width / 2, 88);

    for (const level of campaign.levels) {
      const { x, y, width, height } = level.bounds;
      const fill = level.selected
        ? "rgba(22, 89, 106, 0.94)"
        : level.unlocked
          ? "rgba(8, 43, 61, 0.92)"
          : "rgba(11, 25, 39, 0.92)";
      context.fillStyle = fill;
      context.fillRect(x, y, width, height);
      context.strokeStyle = level.selected
        ? "#fff0a8"
        : level.unlocked
          ? "rgba(116, 235, 239, 0.72)"
          : "rgba(117, 145, 153, 0.42)";
      context.lineWidth = level.selected ? 3 : 1.5;
      context.strokeRect(x, y, width, height);

      context.textAlign = "left";
      context.fillStyle = level.unlocked ? "#e7ffff" : "#91a9ad";
      context.font = "600 16px system-ui, sans-serif";
      context.fillText(`${level.id}. ${level.name}`, x + 14, y + 23, width - 28);

      context.font = "12px system-ui, sans-serif";
      context.fillStyle = level.unlocked ? "#c4e7e9" : "#899da2";
      const words = level.description.split(/\s+/);
      const lines = [];
      let line = "";
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (candidate.length > 34 && line) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) {
        lines.push(line);
      }
      context.fillText(lines[0] ?? "", x + 14, y + 52, width - 28);
      context.fillText(lines[1] ?? "", x + 14, y + 68, width - 28);

      context.font = "600 11px system-ui, sans-serif";
      context.fillStyle = level.completed
        ? "#9af4df"
        : level.unlocked
          ? "#ffd18b"
          : "#83969b";
      const status = level.completed
        ? "COMPLETE"
        : level.unlocked
          ? "UNLOCKED"
          : "LOCKED";
      context.fillText(status, x + 14, y + 96);
      context.textAlign = "right";
      context.fillStyle = level.unlocked ? "#b9e8ef" : "#83969b";
      context.fillText(
        level.difficulty.toUpperCase(),
        x + width - 14,
        y + 96,
      );
    }

    context.textAlign = "center";
    context.font = "600 14px system-ui, sans-serif";
    context.fillStyle = campaign.notice ? "#ffd18b" : "#c8f5ed";
    context.fillText(
      campaign.notice || "Click a level or use arrow keys to select.",
      this.width / 2,
      500,
    );
    context.font = "13px system-ui, sans-serif";
    context.fillStyle = "#b9e8ef";
    context.fillText(
      "ENTER: start   Arrows: choose unlocked level   Click: select   1-5: choose level",
      this.width / 2,
      542,
    );
  }
}
