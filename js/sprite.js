export class Sprite {
  constructor(options = {}) {
    const {
      x = 0,
      y = 0,
      width = 0,
      height = 0,
      rotation = 0,
      scaleX = 1,
      scaleY = 1,
      opacity = 1,
      visible = true,
      fillColor = "#75e7da",
      strokeColor = "rgba(214, 255, 251, 0.9)",
    } = options;

    if (
      ![x, y, width, height, rotation, scaleX, scaleY, opacity].every(
        Number.isFinite,
      ) ||
      width < 0 ||
      height < 0 ||
      opacity < 0 ||
      opacity > 1
    ) {
      throw new RangeError("Sprite dimensions, transform, or opacity are invalid.");
    }
    if (typeof visible !== "boolean") {
      throw new TypeError("Sprite visibility must be a boolean.");
    }
    if (typeof fillColor !== "string" || typeof strokeColor !== "string") {
      throw new TypeError("Sprite colors must be CSS color strings.");
    }

    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.rotation = rotation;
    this.scaleX = scaleX;
    this.scaleY = scaleY;
    this.opacity = opacity;
    this.visible = visible;
    this.fillColor = fillColor;
    this.strokeColor = strokeColor;
  }

  render(context, transform = {}) {
    const width = transform.width ?? this.width;
    const height = transform.height ?? this.height;

    if (!this.visible || this.opacity === 0 || width === 0 || height === 0) {
      return false;
    }
    if (!context || typeof context.save !== "function") {
      throw new TypeError("Sprite rendering requires a Canvas 2D context.");
    }

    const x = transform.x ?? this.x;
    const y = transform.y ?? this.y;
    const rotation = this.rotation + (transform.rotation ?? 0);
    const opacity = this.opacity * (transform.opacity ?? 1);

    context.save();
    context.globalAlpha *= opacity;
    context.translate(x + width / 2, y + height / 2);
    context.rotate(rotation);
    context.scale(this.scaleX, this.scaleY);
    context.fillStyle = this.fillColor;
    context.fillRect(-width / 2, -height / 2, width, height);

    if (this.strokeColor) {
      context.strokeStyle = this.strokeColor;
      context.lineWidth = 2;
      context.strokeRect(-width / 2, -height / 2, width, height);
    }

    context.restore();
    return true;
  }
}
