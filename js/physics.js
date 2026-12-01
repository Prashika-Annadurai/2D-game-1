const MAX_TILT_ANGLE = 0.2;
const MAX_PHYSICS_STEP_SECONDS = 1 / 60;
const ANGULAR_STIFFNESS = 36;
const ANGULAR_DAMPING = 12;
const GRAVITY = 260;
const SLIDE_DAMPING = 2.2;
const STABILITY_RESPONSE = 2.4;

export class CrystalBalance {
  #halfBeamLength;
  #supportHalfWidth;
  #fallDistance;
  #initialPosition;
  #angle = 0;
  #angularVelocity = 0;
  #position;
  #velocity = 0;
  #stability = 1;
  #fallOffset = 0;
  #fallVelocity = 0;
  #falling = false;
  #failed = false;

  constructor({
    halfBeamLength,
    supportHalfWidth,
    fallDistance,
    initialPosition = 0,
  } = {}) {
    if (
      !Number.isFinite(halfBeamLength) ||
      halfBeamLength <= 0 ||
      !Number.isFinite(supportHalfWidth) ||
      supportHalfWidth < 0 ||
      supportHalfWidth >= halfBeamLength ||
      !Number.isFinite(fallDistance) ||
      fallDistance <= 0 ||
      !Number.isFinite(initialPosition) ||
      Math.abs(initialPosition) >= halfBeamLength - supportHalfWidth
    ) {
      throw new RangeError("Crystal balance dimensions and starting position are invalid.");
    }

    this.#halfBeamLength = halfBeamLength;
    this.#supportHalfWidth = supportHalfWidth;
    this.#fallDistance = fallDistance;
    this.#initialPosition = initialPosition;
    this.#position = initialPosition;
  }

  get angle() {
    return this.#angle;
  }

  get crystalPosition() {
    return this.#position;
  }

  get crystalVelocity() {
    return this.#velocity;
  }

  get stability() {
    return this.#stability;
  }

  get fallOffset() {
    return this.#fallOffset;
  }

  get isFalling() {
    return this.#falling;
  }

  get failed() {
    return this.#failed;
  }

  update(deltaTime, tiltInput = 0) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Physics delta time must be non-negative.");
    }
    if (!Number.isFinite(tiltInput) || tiltInput < -1 || tiltInput > 1) {
      throw new RangeError("Beam tilt input must be between -1 and 1.");
    }
    if (this.#failed || deltaTime === 0) {
      return;
    }

    const totalTime = deltaTime / 1000;
    const stepCount = Math.max(
      1,
      Math.ceil(totalTime / MAX_PHYSICS_STEP_SECONDS),
    );
    const step = totalTime / stepCount;
    const targetAngle = tiltInput * MAX_TILT_ANGLE;

    for (let index = 0; index < stepCount; index += 1) {
      if (this.#falling) {
        this.#fallVelocity += GRAVITY * step;
        this.#fallOffset += this.#fallVelocity * step;
        this.#failed = this.#fallOffset >= this.#fallDistance;
        if (this.#failed) {
          this.#stability = 0;
          return;
        }
        continue;
      }

      const angularAcceleration =
        (targetAngle - this.#angle) * ANGULAR_STIFFNESS -
        this.#angularVelocity * ANGULAR_DAMPING;
      this.#angularVelocity += angularAcceleration * step;
      this.#angle += this.#angularVelocity * step;

      if (this.#angle > MAX_TILT_ANGLE) {
        this.#angle = MAX_TILT_ANGLE;
        this.#angularVelocity = Math.min(this.#angularVelocity, 0);
      } else if (this.#angle < -MAX_TILT_ANGLE) {
        this.#angle = -MAX_TILT_ANGLE;
        this.#angularVelocity = Math.max(this.#angularVelocity, 0);
      }

      this.#velocity += GRAVITY * Math.sin(this.#angle) * step;
      this.#velocity *= Math.exp(-SLIDE_DAMPING * step);
      this.#position += this.#velocity * step;

      const fallLimit = this.#halfBeamLength - this.#supportHalfWidth;
      const positionRatio = Math.min(
        Math.abs(this.#position) / fallLimit,
        1,
      );
      const targetStability = 1 - positionRatio;
      const stabilityBlend = 1 - Math.exp(-STABILITY_RESPONSE * step);
      this.#stability +=
        (targetStability - this.#stability) * stabilityBlend;

      if (positionRatio >= 1) {
        this.#position = Math.sign(this.#position) * fallLimit;
        this.#velocity = 0;
        this.#falling = true;
        this.#stability = Math.min(this.#stability, 0.05);
      }
    }
  }

  reset() {
    this.#angle = 0;
    this.#angularVelocity = 0;
    this.#position = this.#initialPosition;
    this.#velocity = 0;
    this.#stability = 1;
    this.#fallOffset = 0;
    this.#fallVelocity = 0;
    this.#falling = false;
    this.#failed = false;
  }
}
