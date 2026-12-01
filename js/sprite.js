function isImageReady(image) {
  if (!image) {
    return false;
  }

  if (typeof image.complete === "boolean") {
    return (
      image.complete &&
      Number.isFinite(image.naturalWidth) &&
      image.naturalWidth > 0 &&
      Number.isFinite(image.naturalHeight) &&
      image.naturalHeight > 0
    );
  }

  return (
    Number.isFinite(image.width) &&
    image.width > 0 &&
    Number.isFinite(image.height) &&
    image.height > 0
  );
}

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
      image = null,
      src = null,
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
    if (image !== null && (typeof image !== "object" || image === null)) {
      throw new TypeError("Sprite image must be an image source or null.");
    }
    if (src !== null && typeof src !== "string") {
      throw new TypeError("Sprite image source must be a string or null.");
    }
    if (image && src?.trim()) {
      throw new TypeError("Provide either an image or an image source, not both.");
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
    this.image = image;
    this.imageFailed = false;

    if (src?.trim()) {
      if (typeof Image !== "function") {
        this.imageFailed = true;
      } else {
        this.image = new Image();
        this.image.onload = () => {
          this.imageFailed = false;
        };
        this.image.onerror = () => {
          this.image = null;
          this.imageFailed = true;
        };
        this.image.src = src;
      }
    }
  }

  render(context, transform = {}) {
    const width = transform.width ?? this.width;
    const height = transform.height ?? this.height;
    const x = transform.x ?? this.x;
    const y = transform.y ?? this.y;
    const rotation = this.rotation + (transform.rotation ?? 0);
    const transformOpacity = transform.opacity ?? 1;
    const opacity = this.opacity * transformOpacity;

    if (!this.visible || this.opacity === 0 || width === 0 || height === 0) {
      return false;
    }
    if (
      ![x, y, width, height, rotation, transformOpacity].every(Number.isFinite) ||
      width < 0 ||
      height < 0 ||
      transformOpacity < 0 ||
      transformOpacity > 1
    ) {
      throw new RangeError("Sprite render transform is invalid.");
    }
    if (
      !context ||
      [
        "save",
        "restore",
        "translate",
        "rotate",
        "scale",
        "fillRect",
        "strokeRect",
      ].some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Sprite rendering requires a Canvas 2D context.");
    }

    context.save();
    try {
      context.globalAlpha *= opacity;
      context.translate(x + width / 2, y + height / 2);
      context.rotate(rotation);
      context.scale(this.scaleX, this.scaleY);

      if (isImageReady(this.image)) {
        if (typeof context.drawImage !== "function") {
          throw new TypeError("Canvas context cannot draw the provided image.");
        }
        context.drawImage(this.image, -width / 2, -height / 2, width, height);
      } else {
        context.fillStyle = this.fillColor;
        context.fillRect(-width / 2, -height / 2, width, height);
      }

      if (this.strokeColor) {
        context.strokeStyle = this.strokeColor;
        context.lineWidth = 2;
        context.strokeRect(-width / 2, -height / 2, width, height);
      }
    } finally {
      context.restore();
    }

    return true;
  }
}
