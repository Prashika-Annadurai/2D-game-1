import { GameObject } from "./gameObject.js";

const DEFAULT_LENGTH = 180;
const DEFAULT_INTENSITY = 0.8;
const DEFAULT_COLOR = "#8df8ff";
const PULSE_ANGULAR_SPEED = Math.PI * 1.2;
const PULSE_VARIATION = 0.05;
const CONTEXT_METHODS = ["save", "restore", "beginPath", "moveTo", "lineTo", "stroke"];
const SUPPORTED_PROPERTIES = new Set([
  "x",
  "y",
  "direction",
  "length",
  "intensity",
  "color",
  "active",
  "visible",
  "opacity",
]);

function normalizeDirection(direction) {
  return Math.atan2(Math.sin(direction), Math.cos(direction));
}

export class LightRay extends GameObject {
  #pulsePhase = 0;

  constructor(options = {}) {
    const {
      id,
      x = 0,
      y = 0,
      direction = 0,
      length = DEFAULT_LENGTH,
      intensity = DEFAULT_INTENSITY,
      color = DEFAULT_COLOR,
      active = true,
      visible = true,
      opacity = 1,
    } = options;

    if (!Number.isFinite(direction)) {
      throw new RangeError("Light ray direction must be a finite angle in radians.");
    }
    if (!Number.isFinite(length) || length < 0) {
      throw new RangeError("Light ray length must be a non-negative number.");
    }
    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
      throw new RangeError("Light ray intensity must be between 0 and 1.");
    }
    if (typeof color !== "string" || color.trim().length === 0) {
      throw new TypeError("Light ray color must be a non-empty CSS color string.");
    }

    super({
      id,
      type: "light-ray",
      x,
      y,
      width: length,
      height: 0,
      rotation: normalizeDirection(direction),
      opacity,
      visible,
      active,
    });

    this.length = length;
    this.intensity = intensity;
    this.color = color;
  }

  get direction() {
    return this.rotation;
  }

  setDirection(direction) {
    if (!Number.isFinite(direction)) {
      throw new RangeError("Light ray direction must be a finite angle in radians.");
    }

    this.rotation = normalizeDirection(direction);
    return this;
  }

  changeDirection(direction) {
    return this.setDirection(direction);
  }

  setRotation(direction) {
    return this.setDirection(direction);
  }

  setStartPosition(x, y) {
    return this.setPosition(x, y);
  }

  setSize(length, height = 0) {
    if (height !== 0) {
      throw new RangeError("Light ray height must remain zero.");
    }

    return this.setLength(length);
  }

  setLength(length) {
    if (!Number.isFinite(length) || length < 0) {
      throw new RangeError("Light ray length must be a non-negative number.");
    }

    this.length = length;
    this.width = length;
    this.height = 0;
    return this;
  }

  setIntensity(intensity) {
    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
      throw new RangeError("Light ray intensity must be between 0 and 1.");
    }

    this.intensity = intensity;
    return this;
  }

  changeIntensity(intensity) {
    return this.setIntensity(intensity);
  }

  setColor(color) {
    if (typeof color !== "string" || color.trim().length === 0) {
      throw new TypeError("Light ray color must be a non-empty CSS color string.");
    }

    this.color = color;
    return this;
  }

  updateProperties(properties) {
    if (!properties || typeof properties !== "object" || Array.isArray(properties)) {
      throw new TypeError("Light ray properties must be provided as an object.");
    }

    for (const property of Object.keys(properties)) {
      if (!SUPPORTED_PROPERTIES.has(property)) {
        throw new TypeError(`Unsupported light ray property: ${property}`);
      }
    }

    const x = "x" in properties ? properties.x : this.x;
    const y = "y" in properties ? properties.y : this.y;
    if (
      ("x" in properties || "y" in properties) &&
      (!Number.isFinite(x) || !Number.isFinite(y))
    ) {
      throw new RangeError("Light ray position must use finite coordinates.");
    }
    if ("direction" in properties && !Number.isFinite(properties.direction)) {
      throw new RangeError("Light ray direction must be a finite angle in radians.");
    }
    if (
      "length" in properties &&
      (!Number.isFinite(properties.length) || properties.length < 0)
    ) {
      throw new RangeError("Light ray length must be a non-negative number.");
    }
    if (
      "intensity" in properties &&
      (!Number.isFinite(properties.intensity) ||
        properties.intensity < 0 ||
        properties.intensity > 1)
    ) {
      throw new RangeError("Light ray intensity must be between 0 and 1.");
    }
    if (
      "color" in properties &&
      (typeof properties.color !== "string" ||
        properties.color.trim().length === 0)
    ) {
      throw new TypeError("Light ray color must be a non-empty CSS color string.");
    }
    if ("active" in properties && typeof properties.active !== "boolean") {
      throw new TypeError("Light ray active state must be a boolean.");
    }
    if ("visible" in properties && typeof properties.visible !== "boolean") {
      throw new TypeError("Light ray visibility must be a boolean.");
    }
    if (
      "opacity" in properties &&
      (!Number.isFinite(properties.opacity) ||
        properties.opacity < 0 ||
        properties.opacity > 1)
    ) {
      throw new RangeError("GameObject opacity must be between 0 and 1.");
    }

    if ("x" in properties || "y" in properties) {
      this.setPosition(x, y);
    }
    if ("direction" in properties) {
      this.setDirection(properties.direction);
    }
    if ("length" in properties) {
      this.setLength(properties.length);
    }
    if ("intensity" in properties) {
      this.setIntensity(properties.intensity);
    }
    if ("color" in properties) {
      this.setColor(properties.color);
    }
    if ("active" in properties) {
      properties.active ? this.activate() : this.deactivate();
    }
    if ("visible" in properties) {
      properties.visible ? this.show() : this.hide();
    }
    if ("opacity" in properties) {
      this.setOpacity(properties.opacity);
    }

    return this;
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Light ray delta time must be non-negative.");
    }

    this.#pulsePhase =
      (this.#pulsePhase + (deltaTime / 1000) * PULSE_ANGULAR_SPEED) %
      (Math.PI * 2);
  }

  render(context) {
    if (!this.visible || this.opacity === 0 || this.intensity === 0 || this.length === 0) {
      return false;
    }
    if (
      ![
        this.x,
        this.y,
        this.direction,
        this.length,
        this.intensity,
        this.opacity,
      ].every(Number.isFinite) ||
      this.length < 0 ||
      this.intensity < 0 ||
      this.intensity > 1 ||
      this.opacity < 0 ||
      this.opacity > 1
    ) {
      throw new RangeError("Light ray render properties are invalid.");
    }
    if (
      !context ||
      CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Light ray rendering requires a Canvas 2D context.");
    }

    const endX = this.x + Math.cos(this.direction) * this.length;
    const endY = this.y + Math.sin(this.direction) * this.length;
    const pulse =
      1 - PULSE_VARIATION * (0.5 - 0.5 * Math.sin(this.#pulsePhase));

    context.save();
    try {
      context.globalAlpha *= this.opacity * this.intensity * pulse;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(this.x, this.y);
      context.lineTo(endX, endY);

      context.strokeStyle = this.color;
      context.lineWidth = 6;
      context.shadowColor = this.color;
      context.shadowBlur = 14;
      context.stroke();

      context.lineWidth = 1.5;
      context.shadowBlur = 4;
      context.stroke();
    } finally {
      context.restore();
    }

    return true;
  }
}
