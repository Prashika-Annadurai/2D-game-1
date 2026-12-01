let nextObjectId = 1;

export class GameObject {
  #initialized = false;

  constructor(options = {}) {
    const {
      id,
      type = "generic",
      x = 0,
      y = 0,
      width,
      height,
      visible = true,
      active = true,
      opacity = 1,
      rotation = 0,
      sprite = null,
    } = options;
    const objectWidth = width ?? sprite?.width ?? 0;
    const objectHeight = height ?? sprite?.height ?? 0;

    if (
      id !== undefined &&
      id !== null &&
      !(
        (typeof id === "string" && id.trim().length > 0) ||
        (typeof id === "number" && Number.isFinite(id))
      )
    ) {
      throw new TypeError("GameObject id must be a non-empty string or finite number.");
    }
    if (typeof type !== "string" || type.trim().length === 0) {
      throw new TypeError("GameObject type must be a non-empty string.");
    }
    if (
      ![x, y, objectWidth, objectHeight, rotation, opacity].every(
        Number.isFinite,
      ) ||
      objectWidth < 0 ||
      objectHeight < 0 ||
      opacity < 0 ||
      opacity > 1
    ) {
      throw new RangeError(
        "GameObject coordinates, dimensions, and opacity are invalid.",
      );
    }
    if (typeof visible !== "boolean" || typeof active !== "boolean") {
      throw new TypeError("GameObject visibility and active status must be booleans.");
    }
    if (sprite !== null && typeof sprite.render !== "function") {
      throw new TypeError("GameObject sprite must provide a render(context) method.");
    }

    this.id = id ?? `game-object-${nextObjectId++}`;
    this.type = type;
    this.x = x;
    this.y = y;
    this.width = objectWidth;
    this.height = objectHeight;
    this.visible = visible;
    this.active = active;
    this.opacity = opacity;
    this.rotation = rotation;
    this.sprite = sprite;
  }

  get initialized() {
    return this.#initialized;
  }

  initialize() {
    if (this.#initialized) {
      return false;
    }

    this.#initialized = true;
    return true;
  }

  update(_deltaTime) {}

  render(context) {
    if (!this.visible || this.opacity === 0 || !this.sprite) {
      return false;
    }

    return this.sprite.render(context, {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      rotation: this.rotation,
      opacity: this.opacity,
    });
  }

  setPosition(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError("GameObject position must use finite coordinates.");
    }

    this.x = x;
    this.y = y;
    return this;
  }

  setSize(width, height) {
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width < 0 ||
      height < 0
    ) {
      throw new RangeError("GameObject size must use finite, non-negative dimensions.");
    }

    this.width = width;
    this.height = height;
    return this;
  }

  setRotation(radians) {
    if (!Number.isFinite(radians)) {
      throw new RangeError("GameObject rotation must be a finite number in radians.");
    }

    this.rotation = radians;
    return this;
  }

  setOpacity(opacity) {
    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
      throw new RangeError("GameObject opacity must be between 0 and 1.");
    }

    this.opacity = opacity;
    return this;
  }

  activate() {
    this.active = true;
    return this;
  }

  deactivate() {
    this.active = false;
    return this;
  }

  show() {
    this.visible = true;
    return this;
  }

  hide() {
    this.visible = false;
    return this;
  }
}
