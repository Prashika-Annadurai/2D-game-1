import { GameObject } from "./gameObject.js";
import { LightRay } from "./lightRay.js";
import {
  OpticalDevice,
  OPTICAL_DEVICE_INTERACTION_STATUS,
  OPTICAL_DEVICE_TYPES,
} from "./opticalDevice.js";

const SOURCE = Object.freeze({ x: 92, y: 300, radius: 17 });
const MIRROR = Object.freeze({ x: 450, y: 300, width: 84, height: 20 });
const CRYSTAL = Object.freeze({ x: 790, y: 170, radius: 29 });
const INITIAL_MIRROR_ROTATION = 0.7;
const MAX_RAY_DISTANCE = 1200;
const LEVEL_HUD_CONTENT = Object.freeze({
  title: "THE FIRST LIGHT",
  objective: "Select the mirror. Use \u2190 / \u2192 to direct the beam into the crystal.",
  labels: Object.freeze([
    Object.freeze({ text: "LIGHT SOURCE", x: SOURCE.x, y: SOURCE.y + 39 }),
    Object.freeze({
      text: "ROTATE MIRROR",
      x: MIRROR.x + MIRROR.width / 2,
      y: MIRROR.y + MIRROR.height / 2 + MIRROR.width / 2 + 20,
    }),
    Object.freeze({
      text: "CRYSTAL",
      x: CRYSTAL.x,
      y: CRYSTAL.y + CRYSTAL.radius + 22,
    }),
  ]),
});

const SOURCE_CONTEXT_METHODS = [
  "save",
  "restore",
  "beginPath",
  "arc",
  "fill",
  "stroke",
];
const CRYSTAL_CONTEXT_METHODS = [
  "save",
  "restore",
  "translate",
  "beginPath",
  "moveTo",
  "lineTo",
  "closePath",
  "fill",
  "stroke",
  "arc",
];
class LightSource extends GameObject {
  constructor() {
    super({
      id: "first-light-source",
      type: "light-source",
      x: SOURCE.x - SOURCE.radius,
      y: SOURCE.y - SOURCE.radius,
      width: SOURCE.radius * 2,
      height: SOURCE.radius * 2,
    });
  }

  render(context) {
    if (!this.visible) {
      return false;
    }
    if (
      !context ||
      SOURCE_CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Light source rendering requires a Canvas 2D context.");
    }

    context.save();
    try {
      context.globalAlpha *= this.active ? 1 : 0.4;
      context.shadowColor = "#8df8ff";
      context.shadowBlur = 20;
      context.beginPath();
      context.arc(SOURCE.x, SOURCE.y, SOURCE.radius, 0, Math.PI * 2);
      context.fillStyle = "#b9ffff";
      context.fill();
      context.strokeStyle = "#55d9f4";
      context.lineWidth = 3;
      context.stroke();
    } finally {
      context.restore();
    }

    return true;
  }
}

class CrystalTarget extends GameObject {
  #pulseTime = 0;

  constructor() {
    super({
      id: "first-light-crystal",
      type: "crystal-target",
      x: CRYSTAL.x - CRYSTAL.radius,
      y: CRYSTAL.y - CRYSTAL.radius,
      width: CRYSTAL.radius * 2,
      height: CRYSTAL.radius * 2,
    });
    this.illuminated = false;
  }

  update(deltaTime) {
    this.#pulseTime = (this.#pulseTime + deltaTime / 1000) % (Math.PI * 2);
  }

  resetAnimation() {
    this.#pulseTime = 0;
  }

  render(context) {
    if (!this.visible) {
      return false;
    }
    if (
      !context ||
      CRYSTAL_CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Crystal rendering requires a Canvas 2D context.");
    }

    const radius = this.illuminated
      ? CRYSTAL.radius * (1.12 + Math.sin(this.#pulseTime * 2) * 0.035)
      : CRYSTAL.radius;

    context.save();
    try {
      context.globalAlpha *= this.active ? 1 : 0.4;
      context.translate(CRYSTAL.x, CRYSTAL.y);
      context.shadowColor = this.illuminated ? "#fff2a1" : "#7befff";
      context.shadowBlur = this.illuminated ? 30 : 10;
      context.beginPath();
      context.moveTo(0, -radius);
      context.lineTo(radius * 0.68, -radius * 0.18);
      context.lineTo(radius * 0.42, radius * 0.78);
      context.lineTo(-radius * 0.42, radius * 0.78);
      context.lineTo(-radius * 0.68, -radius * 0.18);
      context.closePath();
      context.fillStyle = this.illuminated
        ? "rgba(255, 236, 151, 0.9)"
        : "rgba(99, 229, 244, 0.48)";
      context.fill();
      context.strokeStyle = this.illuminated ? "#fff7c0" : "#b2fbff";
      context.lineWidth = 2;
      context.stroke();

      context.beginPath();
      context.moveTo(0, -radius * 0.72);
      context.lineTo(0, radius * 0.64);
      context.moveTo(-radius * 0.42, -radius * 0.12);
      context.lineTo(radius * 0.44, -radius * 0.12);
      context.strokeStyle = "rgba(235, 255, 255, 0.82)";
      context.lineWidth = 1.5;
      context.stroke();

      if (this.illuminated) {
        context.beginPath();
        context.arc(0, 0, radius * 1.35, 0, Math.PI * 2);
        context.strokeStyle = "rgba(255, 239, 166, 0.55)";
        context.lineWidth = 2;
        context.stroke();
      }
    } finally {
      context.restore();
    }

    return true;
  }
}

function cross(a, b) {
  return a.x * b.y - a.y * b.x;
}

function getRayMirrorIntersection(rayX, rayY, direction, mirror) {
  const rayDirection = { x: Math.cos(direction), y: Math.sin(direction) };
  const tangent = {
    x: Math.cos(mirror.rotation),
    y: Math.sin(mirror.rotation),
  };
  const center = {
    x: mirror.x + mirror.width / 2,
    y: mirror.y + mirror.height / 2,
  };
  const halfLength = mirror.width / 2;
  const start = {
    x: center.x - tangent.x * halfLength,
    y: center.y - tangent.y * halfLength,
  };
  const segment = { x: tangent.x * mirror.width, y: tangent.y * mirror.width };
  const offset = { x: start.x - rayX, y: start.y - rayY };
  const denominator = cross(rayDirection, segment);

  if (Math.abs(denominator) < 1e-8) {
    return null;
  }

  const rayDistance = cross(offset, segment) / denominator;
  const segmentRatio = cross(offset, rayDirection) / denominator;
  if (rayDistance < 0 || segmentRatio < 0 || segmentRatio > 1) {
    return null;
  }

  return {
    x: rayX + rayDirection.x * rayDistance,
    y: rayY + rayDirection.y * rayDistance,
    distance: rayDistance,
  };
}

function getRayCircleIntersection(origin, direction, circle) {
  const directionX = Math.cos(direction);
  const directionY = Math.sin(direction);
  const offsetX = origin.x - circle.x;
  const offsetY = origin.y - circle.y;
  const projection = offsetX * directionX + offsetY * directionY;
  const discriminant =
    projection * projection -
    (offsetX * offsetX + offsetY * offsetY - circle.radius * circle.radius);

  if (discriminant < 0) {
    return null;
  }

  const root = Math.sqrt(discriminant);
  const nearDistance = -projection - root;
  const farDistance = -projection + root;
  const distance =
    nearDistance >= 0 ? nearDistance : farDistance >= 0 ? farDistance : null;

  return distance === null ? null : { distance };
}

function getCanvasExitDistance(origin, direction, width, height) {
  const directionX = Math.cos(direction);
  const directionY = Math.sin(direction);
  const distances = [];

  if (directionX > 0) distances.push((width - origin.x) / directionX);
  if (directionX < 0) distances.push(-origin.x / directionX);
  if (directionY > 0) distances.push((height - origin.y) / directionY);
  if (directionY < 0) distances.push(-origin.y / directionY);

  return Math.min(...distances.filter((distance) => distance >= 0));
}

export class FirstLightLevel {
  #objectManager;
  #canvas;
  #source;
  #incomingRay;
  #outgoingRay;
  #mirror;
  #crystal;
  #completed = false;
  #hit = false;

  constructor(objectManager, canvas) {
    if (
      !objectManager ||
      typeof objectManager.registerObject !== "function" ||
      typeof objectManager.removeObject !== "function"
    ) {
      throw new TypeError("FirstLightLevel requires an ObjectManager.");
    }
    if (!canvas || !Number.isFinite(canvas.width) || !Number.isFinite(canvas.height)) {
      throw new TypeError("FirstLightLevel requires the game Canvas.");
    }

    this.#objectManager = objectManager;
    this.#canvas = canvas;
    this.#createScene();
    this.#updateRayGeometry();
  }

  get completed() {
    return this.#completed;
  }

  get mirror() {
    return this.#mirror;
  }

  get crystal() {
    return this.#crystal;
  }

  get incomingRay() {
    return this.#incomingRay;
  }

  get outgoingRay() {
    return this.#outgoingRay;
  }

  get hudContent() {
    return LEVEL_HUD_CONTENT;
  }

  update(deltaTime) {
    if (this.#completed) {
      return true;
    }

    this.#updateRayGeometry();
    this.#crystal.illuminated = this.#hit;
    if (this.#hit) {
      this.#completed = true;
    }

    return this.#completed;
  }

  reset() {
    this.#mirror.setRotation(INITIAL_MIRROR_ROTATION);
    this.#completed = false;
    this.#hit = false;
    this.#crystal.illuminated = false;
    this.#crystal.resetAnimation();
    this.#incomingRay.setIntensity(0.9).show().activate();
    this.#outgoingRay.setIntensity(0.9).show().activate();
    this.#updateRayGeometry();
  }

  #createScene() {
    this.#source = new LightSource();
    this.#incomingRay = new LightRay({
      id: "first-light-incoming-ray",
      x: SOURCE.x + SOURCE.radius,
      y: SOURCE.y,
      direction: 0,
      length: this.#canvas.width,
      intensity: 0.9,
      color: "#8df8ff",
    });
    this.#outgoingRay = new LightRay({
      id: "first-light-reflected-ray",
      x: MIRROR.x + MIRROR.width / 2,
      y: MIRROR.y + MIRROR.height / 2,
      direction: 0,
      length: this.#canvas.width,
      intensity: 0.9,
      color: "#b4faff",
    });
    this.#mirror = new OpticalDevice({
      id: "first-light-mirror",
      deviceType: OPTICAL_DEVICE_TYPES.MIRROR,
      x: MIRROR.x,
      y: MIRROR.y,
      width: MIRROR.width,
      height: MIRROR.height,
      rotation: INITIAL_MIRROR_ROTATION,
      interactionStatus: OPTICAL_DEVICE_INTERACTION_STATUS.IDLE,
    });
    this.#crystal = new CrystalTarget();

    for (const object of [
      this.#incomingRay,
      this.#outgoingRay,
      this.#source,
      this.#crystal,
      this.#mirror,
    ]) {
      this.#objectManager.registerObject(object);
    }
  }

  #updateRayGeometry() {
    const incomingDirection = 0;
    const intersection = getRayMirrorIntersection(
      SOURCE.x + SOURCE.radius,
      SOURCE.y,
      incomingDirection,
      this.#mirror,
    );

    if (!intersection) {
      this.#incomingRay.setStartPosition(SOURCE.x + SOURCE.radius, SOURCE.y);
      this.#incomingRay.setDirection(incomingDirection);
      this.#incomingRay.setLength(
        getCanvasExitDistance(
          { x: SOURCE.x + SOURCE.radius, y: SOURCE.y },
          incomingDirection,
          this.#canvas.width,
          this.#canvas.height,
        ),
      );
      this.#outgoingRay.hide();
      this.#hit = false;
      return;
    }

    this.#incomingRay
      .setStartPosition(SOURCE.x + SOURCE.radius, SOURCE.y)
      .setDirection(incomingDirection)
      .setLength(intersection.distance);
    this.#outgoingRay.show();

    const incident = { x: 1, y: 0 };
    const tangent = {
      x: Math.cos(this.#mirror.rotation),
      y: Math.sin(this.#mirror.rotation),
    };
    const projection = incident.x * tangent.x + incident.y * tangent.y;
    const reflected = {
      x: 2 * projection * tangent.x - incident.x,
      y: 2 * projection * tangent.y - incident.y,
    };
    const reflectedDirection = Math.atan2(reflected.y, reflected.x);
    const target = { x: CRYSTAL.x, y: CRYSTAL.y, radius: CRYSTAL.radius };
    const targetIntersection = getRayCircleIntersection(
      intersection,
      reflectedDirection,
      target,
    );
    const exitDistance = getCanvasExitDistance(
      intersection,
      reflectedDirection,
      this.#canvas.width,
      this.#canvas.height,
    );
    const rayLength = Math.min(
      targetIntersection?.distance ?? Infinity,
      exitDistance,
      MAX_RAY_DISTANCE,
    );

    this.#outgoingRay
      .setStartPosition(intersection.x, intersection.y)
      .setDirection(reflectedDirection)
      .setLength(rayLength);
    this.#hit =
      targetIntersection !== null && targetIntersection.distance <= rayLength;
    if (!this.#hit && rayLength === 0) {
      this.#outgoingRay.hide();
    }
  }
}
