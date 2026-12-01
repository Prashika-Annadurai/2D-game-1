import { GameObject } from "./gameObject.js";

export const OPTICAL_DEVICE_TYPES = Object.freeze({
  MIRROR: "mirror",
  PRISM: "prism",
  POLARISCOPE: "polariscope",
});

export const OPTICAL_DEVICE_INTERACTION_STATUS = Object.freeze({
  IDLE: "idle",
  HOVERED: "hovered",
  SELECTED: "selected",
  INTERACTING: "interacting",
});

const DEVICE_DIMENSIONS = Object.freeze({
  [OPTICAL_DEVICE_TYPES.MIRROR]: Object.freeze({ width: 76, height: 18 }),
  [OPTICAL_DEVICE_TYPES.PRISM]: Object.freeze({ width: 56, height: 56 }),
  [OPTICAL_DEVICE_TYPES.POLARISCOPE]: Object.freeze({ width: 64, height: 64 }),
});

const CONTEXT_METHODS = [
  "save",
  "restore",
  "translate",
  "rotate",
  "beginPath",
  "moveTo",
  "lineTo",
  "closePath",
  "fill",
  "stroke",
  "fillRect",
  "strokeRect",
  "arc",
];

function getMirrorSurfacePoints(width, height) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;

  return {
    startX: -halfWidth * 0.68,
    startY: halfHeight * 0.55,
    endX: halfWidth * 0.68,
    endY: -halfHeight * 0.55,
  };
}

export class OpticalDevice extends GameObject {
  constructor(options = {}) {
    const {
      deviceType = OPTICAL_DEVICE_TYPES.MIRROR,
      interactionStatus = OPTICAL_DEVICE_INTERACTION_STATUS.IDLE,
      connectionInfo = null,
      ...objectOptions
    } = options;

    if (!Object.hasOwn(DEVICE_DIMENSIONS, deviceType)) {
      throw new RangeError(`Unsupported optical device type: ${deviceType}`);
    }
    if (!Object.values(OPTICAL_DEVICE_INTERACTION_STATUS).includes(interactionStatus)) {
      throw new RangeError(`Unsupported interaction status: ${interactionStatus}`);
    }

    const dimensions = DEVICE_DIMENSIONS[deviceType];
    super({
      ...objectOptions,
      type: deviceType,
      width: objectOptions.width ?? dimensions.width,
      height: objectOptions.height ?? dimensions.height,
    });

    this.deviceType = deviceType;
    this.interactionStatus = interactionStatus;
    this.connectionInfo = connectionInfo;
  }

  getReflectiveSurfaceSegment() {
    if (this.deviceType !== OPTICAL_DEVICE_TYPES.MIRROR) {
      throw new TypeError("Only mirrors have a reflective surface segment.");
    }

    const points = getMirrorSurfacePoints(this.width, this.height);
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    const cosine = Math.cos(this.rotation);
    const sine = Math.sin(this.rotation);

    return {
      startX: centerX + points.startX * cosine - points.startY * sine,
      startY: centerY + points.startX * sine + points.startY * cosine,
      endX: centerX + points.endX * cosine - points.endY * sine,
      endY: centerY + points.endX * sine + points.endY * cosine,
    };
  }

  setInteractionStatus(status) {
    if (!Object.values(OPTICAL_DEVICE_INTERACTION_STATUS).includes(status)) {
      throw new RangeError(`Unsupported interaction status: ${status}`);
    }

    this.interactionStatus = status;
    return this;
  }

  render(context) {
    if (!this.visible || this.opacity === 0) {
      return false;
    }
    if (
      ![this.x, this.y, this.width, this.height, this.rotation, this.opacity].every(
        Number.isFinite,
      ) ||
      this.width < 0 ||
      this.height < 0 ||
      this.opacity < 0 ||
      this.opacity > 1
    ) {
      throw new RangeError("Optical device render properties are invalid.");
    }
    if (
      !context ||
      CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Optical device rendering requires a Canvas 2D context.");
    }

    context.save();
    try {
      const selected = this.#isSelected();
      context.globalAlpha *= this.opacity * (this.active ? 1 : 0.4);
      context.translate(this.x + this.width / 2, this.y + this.height / 2);
      context.rotate(this.rotation);
      context.shadowColor = selected ? "rgba(140, 246, 255, 0.8)" : "transparent";
      context.shadowBlur = selected ? 8 : 0;

      switch (this.deviceType) {
        case OPTICAL_DEVICE_TYPES.MIRROR:
          this.#drawMirror(context);
          break;
        case OPTICAL_DEVICE_TYPES.PRISM:
          this.#drawPrism(context);
          break;
        case OPTICAL_DEVICE_TYPES.POLARISCOPE:
          this.#drawPolariscope(context);
          break;
      }
    } finally {
      context.restore();
    }

    return true;
  }

  #isSelected() {
    return (
      this.interactionStatus === OPTICAL_DEVICE_INTERACTION_STATUS.SELECTED ||
      this.interactionStatus === OPTICAL_DEVICE_INTERACTION_STATUS.INTERACTING
    );
  }

  #drawMirror(context) {
    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;

    context.fillStyle = "#124b67";
    context.fillRect(-halfWidth, -halfHeight, this.width, this.height);
    context.strokeStyle = this.#isSelected()
      ? "#fff0a8"
      : this.active
        ? "#8cf6ff"
        : "#557d88";
    context.lineWidth = 2;
    context.strokeRect(-halfWidth, -halfHeight, this.width, this.height);

    context.beginPath();
    const surface = getMirrorSurfacePoints(this.width, this.height);
    context.moveTo(surface.startX, surface.startY);
    context.lineTo(surface.endX, surface.endY);
    context.strokeStyle = "rgba(228, 255, 255, 0.92)";
    context.lineWidth = 2;
    context.stroke();
  }

  #drawPrism(context) {
    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;

    context.beginPath();
    context.moveTo(0, -halfHeight);
    context.lineTo(halfWidth, halfHeight);
    context.lineTo(-halfWidth, halfHeight);
    context.closePath();
    context.fillStyle = "rgba(93, 220, 239, 0.4)";
    context.fill();
    context.strokeStyle = this.#isSelected()
      ? "#fff0a8"
      : this.active
        ? "#9af8ff"
        : "#557d88";
    context.lineWidth = 2;
    context.stroke();

    context.beginPath();
    context.moveTo(0, -halfHeight * 0.55);
    context.lineTo(0, halfHeight * 0.7);
    context.strokeStyle = "rgba(228, 206, 255, 0.9)";
    context.lineWidth = 2;
    context.stroke();
  }

  #drawPolariscope(context) {
    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;
    const radius = Math.min(halfWidth, halfHeight) * 0.36;
    const handleWidth = this.width * 0.22;
    const handleHeight = this.height * 0.4;
    const handleOffset = radius + handleWidth * 0.35;
    const leftHandleX = -handleOffset - handleWidth / 2;
    const rightHandleX = handleOffset - handleWidth / 2;

    context.fillStyle = "#103d5a";
    context.fillRect(leftHandleX, -handleHeight / 2, handleWidth, handleHeight);
    context.fillRect(rightHandleX, -handleHeight / 2, handleWidth, handleHeight);
    context.strokeStyle = this.#isSelected()
      ? "#fff0a8"
      : this.active
        ? "#77eaff"
        : "#557d88";
    context.lineWidth = 2;
    context.strokeRect(leftHandleX, -handleHeight / 2, handleWidth, handleHeight);
    context.strokeRect(rightHandleX, -handleHeight / 2, handleWidth, handleHeight);

    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fillStyle = "#0b314b";
    context.fill();
    context.strokeStyle = this.#isSelected()
      ? "#fff0a8"
      : this.active
        ? "#8cf6ff"
        : "#557d88";
    context.lineWidth = 3;
    context.stroke();

    context.beginPath();
    context.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
    context.fillStyle = "rgba(94, 219, 239, 0.38)";
    context.fill();
    context.strokeStyle = "#b8fbff";
    context.lineWidth = 2;
    context.stroke();

    context.beginPath();
    context.moveTo(-radius * 0.72, 0);
    context.lineTo(radius * 0.72, 0);
    context.moveTo(0, -radius * 0.72);
    context.lineTo(0, radius * 0.72);
    context.strokeStyle = "rgba(225, 251, 255, 0.9)";
    context.lineWidth = 1.5;
    context.stroke();
  }
}
