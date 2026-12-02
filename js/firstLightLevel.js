import { GameObject } from "./gameObject.js";
import { LightRay } from "./lightRay.js";
import {
  OpticalDevice,
  OPTICAL_DEVICE_INTERACTION_STATUS,
  OPTICAL_DEVICE_TYPES,
} from "./opticalDevice.js";
import { CrystalBalance } from "./physics.js";
import { TideBarrier } from "./tideBarrier.js";
import { LEVEL_CONFIGS } from "./levels.js";

const MIRROR_ALIGNMENT_DISTANCE = 12;
const CRYSTAL_ALIGNMENT_MARGIN = 14;
const RAY_INTERSECTION_EPSILON = 1e-8;
const RAY_ORIGIN_EPSILON = 1e-4;

function createHudContent(configuration) {
  const { source, mirrors, crystal, tideBarriers } = configuration;
  return Object.freeze({
    title: configuration.name.toUpperCase(),
    objective: configuration.objective,
    controls: configuration.controls,
    labels: Object.freeze([
      Object.freeze({
        text: "LIGHT SOURCE",
        x: source.x,
        y: source.y + source.radius + 22,
      }),
      ...mirrors.map((mirror, index) =>
        Object.freeze({
          text: `MIRROR ${index + 1}`,
          x: mirror.x + mirror.width / 2,
          y: mirror.y + mirror.height / 2 + mirror.width / 2 + 18,
        }),
      ),
      Object.freeze({
        text: "CRYSTAL",
        x: crystal.x,
        y: crystal.y + crystal.radius + 22,
      }),
      ...tideBarriers.map((barrier, index) =>
        Object.freeze({
          text: tideBarriers.length > 1 ? `TIDE GATE ${index + 1}` : "TIDE GATE",
          x: barrier.x + barrier.width / 2,
          y: barrier.y + barrier.height + 19,
        }),
      ),
    ]),
  });
}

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
  "fillRect",
  "strokeRect",
  "arc",
  "rotate",
];

const BEAM_CONTEXT_METHODS = [
  "save",
  "restore",
  "translate",
  "rotate",
  "fillRect",
  "strokeRect",
  "beginPath",
  "moveTo",
  "lineTo",
  "closePath",
  "fill",
  "stroke",
  "arc",
];

const OBSTACLE_CONTEXT_METHODS = [
  "save",
  "restore",
  "fillRect",
  "strokeRect",
  "beginPath",
  "moveTo",
  "lineTo",
  "stroke",
];
class LightSource extends GameObject {
  #source;

  constructor(levelId, source) {
    super({
      id: `level-${levelId}-light-source`,
      type: "light-source",
      x: source.x - source.radius,
      y: source.y - source.radius,
      width: source.radius * 2,
      height: source.radius * 2,
    });
    this.#source = source;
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
      context.arc(
        this.#source.x,
        this.#source.y,
        this.#source.radius,
        0,
        Math.PI * 2,
      );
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

class BalanceBeam extends GameObject {
  #beam;

  constructor(levelId, beam) {
    super({
      id: `level-${levelId}-balance-beam`,
      type: "balance-beam",
      x: beam.pivotX - beam.halfLength,
      y: beam.pivotY - beam.thickness / 2,
      width: beam.halfLength * 2,
      height: beam.thickness,
    });
    this.#beam = beam;
  }

  render(context) {
    if (!this.visible) {
      return false;
    }
    if (
      !context ||
      BEAM_CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Balance beam rendering requires a Canvas 2D context.");
    }

    context.save();
    try {
      context.globalAlpha *= this.active ? 1 : 0.4;
      context.translate(this.#beam.pivotX, this.#beam.pivotY);
      context.rotate(this.rotation);
      context.fillStyle = "#174b5b";
      context.fillRect(
        -this.#beam.halfLength,
        -this.#beam.thickness / 2,
        this.#beam.halfLength * 2,
        this.#beam.thickness,
      );
      context.strokeStyle = "#8be8e8";
      context.lineWidth = 2;
      context.strokeRect(
        -this.#beam.halfLength,
        -this.#beam.thickness / 2,
        this.#beam.halfLength * 2,
        this.#beam.thickness,
      );
      context.beginPath();
      context.moveTo(-this.#beam.halfLength * 0.78, 0);
      context.lineTo(this.#beam.halfLength * 0.78, 0);
      context.strokeStyle = "rgba(204, 255, 246, 0.68)";
      context.lineWidth = 2;
      context.stroke();
    } finally {
      context.restore();
    }

    context.save();
    try {
      context.globalAlpha *= this.active ? 1 : 0.4;
      context.beginPath();
      context.moveTo(this.#beam.pivotX, this.#beam.pivotY + 2);
      context.lineTo(this.#beam.pivotX - 18, this.#beam.pivotY + 34);
      context.lineTo(this.#beam.pivotX + 18, this.#beam.pivotY + 34);
      context.closePath();
      context.fillStyle = "#123c4b";
      context.fill();
      context.strokeStyle = "#75cfd2";
      context.lineWidth = 2;
      context.stroke();
      context.beginPath();
      context.arc(this.#beam.pivotX, this.#beam.pivotY, 6, 0, Math.PI * 2);
      context.fillStyle = "#d5ffff";
      context.fill();
      context.strokeStyle = "#69dce5";
      context.stroke();
    } finally {
      context.restore();
    }

    return true;
  }
}

class ReefObstacle extends GameObject {
  constructor({ id, x, y, width, height }) {
    super({ id, type: "opaque-reef-shelf", x, y, width, height });
  }

  render(context) {
    if (!this.visible) {
      return false;
    }
    if (
      !context ||
      OBSTACLE_CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Reef obstacle rendering requires a Canvas 2D context.");
    }

    context.save();
    try {
      context.globalAlpha *= this.active ? 1 : 0.4;
      context.fillStyle = "#123c4b";
      context.fillRect(this.x, this.y, this.width, this.height);
      context.strokeStyle = "rgba(123, 224, 222, 0.72)";
      context.lineWidth = 2;
      context.strokeRect(this.x, this.y, this.width, this.height);
      context.beginPath();
      context.moveTo(this.x + this.width * 0.2, this.y + this.height * 0.3);
      context.lineTo(this.x + this.width * 0.42, this.y + this.height * 0.55);
      context.lineTo(this.x + this.width * 0.32, this.y + this.height * 0.72);
      context.moveTo(this.x + this.width * 0.72, this.y + this.height * 0.22);
      context.lineTo(this.x + this.width * 0.59, this.y + this.height * 0.47);
      context.strokeStyle = "rgba(137, 206, 204, 0.48)";
      context.lineWidth = 2;
      context.stroke();
    } finally {
      context.restore();
    }

    return true;
  }
}

class StressBridge extends GameObject {
  constructor({ id, x, y, width, height, safeStart, safeEnd }) {
    if (
      ![safeStart, safeEnd].every(Number.isFinite) ||
      safeStart < 0 ||
      safeEnd > 1 ||
      safeStart >= safeEnd
    ) {
      throw new RangeError("Bridge safe-section bounds must be ordered fractions.");
    }

    super({ id, type: "transparent-stress-bridge", x, y, width, height });
    this.safeStart = safeStart;
    this.safeEnd = safeEnd;
  }

  getSafeBounds() {
    return {
      top: this.y + this.height * this.safeStart,
      bottom: this.y + this.height * this.safeEnd,
    };
  }

  render(context) {
    if (!this.visible) {
      return false;
    }
    if (
      !context ||
      OBSTACLE_CONTEXT_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Stress bridge rendering requires a Canvas 2D context.");
    }

    const safeTop = this.y + this.height * this.safeStart;
    const safeHeight = this.height * (this.safeEnd - this.safeStart);

    context.save();
    try {
      context.globalAlpha *= this.active ? 1 : 0.4;
      context.fillStyle = "rgba(102, 210, 230, 0.13)";
      context.fillRect(this.x, this.y, this.width, this.height);
      context.strokeStyle = "rgba(174, 245, 255, 0.72)";
      context.lineWidth = 2;
      context.strokeRect(this.x, this.y, this.width, this.height);

      context.fillStyle = "rgba(82, 231, 173, 0.36)";
      context.fillRect(this.x + 1, safeTop, this.width - 2, safeHeight);
      context.strokeStyle = "rgba(157, 255, 208, 0.95)";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(this.x - 4, safeTop);
      context.lineTo(this.x + this.width + 4, safeTop);
      context.moveTo(this.x - 4, safeTop + safeHeight);
      context.lineTo(this.x + this.width + 4, safeTop + safeHeight);
      context.stroke();

      context.strokeStyle = "rgba(255, 131, 117, 0.9)";
      context.lineWidth = 1.5;
      const dangerZones = [
        [this.y + 6, Math.max(0, safeTop - this.y - 6)],
        [
          safeTop + safeHeight + 6,
          Math.max(0, this.y + this.height - safeTop - safeHeight - 6),
        ],
      ];
      for (const [zoneTop, zoneHeight] of dangerZones) {
        if (zoneHeight <= 0) {
          continue;
        }
        for (let offset = 0; offset < zoneHeight; offset += 12) {
          const lineY = zoneTop + offset;
          context.beginPath();
          context.moveTo(this.x + 2, lineY);
          context.lineTo(this.x + this.width - 2, Math.min(lineY + 7, zoneTop + zoneHeight));
          context.stroke();
        }
      }

      context.fillStyle = "#baffd8";
      context.font = "600 10px system-ui, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("SAFE", this.x + this.width / 2, safeTop + safeHeight / 2);
      context.font = "9px system-ui, sans-serif";
      context.fillStyle = "#ffd1c9";
      context.fillText("STRESS", this.x + this.width / 2, this.y + 12);
      context.fillText("STRESS", this.x + this.width / 2, this.y + this.height - 11);
    } finally {
      context.restore();
    }

    return true;
  }
}

function getCrystalVertices(centerX, centerY, radius, rotation) {
  const shape = [
    [0, -1],
    [0.68, -0.18],
    [0.42, 0.78],
    [-0.42, 0.78],
    [-0.68, -0.18],
  ];
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);

  return shape.map(([x, y]) => ({
    x: centerX + radius * (x * cosine - y * sine),
    y: centerY + radius * (x * sine + y * cosine),
  }));
}

class CrystalTarget extends GameObject {
  #pulseTime = 0;
  #radius;

  constructor(levelId, crystal) {
    super({
      id: `level-${levelId}-crystal`,
      type: "crystal-target",
      x: crystal.x - crystal.radius,
      y: crystal.y - crystal.radius,
      width: crystal.radius * 2,
      height: crystal.radius * 2,
    });
    this.#radius = crystal.radius;
    this.illuminated = false;
  }

  get centerX() {
    return this.x + this.#radius;
  }

  get centerY() {
    return this.y + this.#radius;
  }

  getCollisionVertices() {
    return getCrystalVertices(
      this.centerX,
      this.centerY,
      this.#radius,
      this.rotation,
    );
  }

  setCenterPosition(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError("Crystal position must use finite coordinates.");
    }

    this.x = x - this.#radius;
    this.y = y - this.#radius;
    return this;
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
      ? this.#radius * (1.12 + Math.sin(this.#pulseTime * 2) * 0.035)
      : this.#radius;

    context.save();
    try {
      context.globalAlpha *= this.active ? 1 : 0.4;
      context.translate(this.centerX, this.centerY);
      context.rotate(this.rotation);
      context.shadowColor = this.illuminated ? "#fff2a1" : "#7befff";
      context.shadowBlur = this.illuminated ? 30 : 10;
      const vertices = getCrystalVertices(0, 0, radius, 0);
      context.beginPath();
      context.moveTo(vertices[0].x, vertices[0].y);
      for (let index = 1; index < vertices.length; index += 1) {
        context.lineTo(vertices[index].x, vertices[index].y);
      }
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
  const surface = mirror.getReflectiveSurfaceSegment();
  const segment = {
    x: surface.endX - surface.startX,
    y: surface.endY - surface.startY,
  };
  const segmentLength = Math.hypot(segment.x, segment.y);
  if (segmentLength <= Number.EPSILON) {
    return null;
  }

  const tangent = {
    x: segment.x / segmentLength,
    y: segment.y / segmentLength,
  };
  const start = { x: surface.startX, y: surface.startY };
  const offset = { x: start.x - rayX, y: start.y - rayY };
  const denominator = cross(rayDirection, segment);

  if (Math.abs(denominator) < RAY_INTERSECTION_EPSILON) {
    return null;
  }

  const rayDistance = cross(offset, segment) / denominator;
  const segmentRatio = cross(offset, rayDirection) / denominator;
  if (
    rayDistance < -RAY_INTERSECTION_EPSILON ||
    segmentRatio < -RAY_INTERSECTION_EPSILON ||
    segmentRatio > 1 + RAY_INTERSECTION_EPSILON
  ) {
    return null;
  }

  const distance = Math.max(0, rayDistance);
  return {
    x: rayX + rayDirection.x * distance,
    y: rayY + rayDirection.y * distance,
    distance,
    tangentX: tangent.x,
    tangentY: tangent.y,
  };
}

function isPointInsidePolygon(point, vertices) {
  let inside = false;

  for (let index = 0, previous = vertices.length - 1; index < vertices.length; previous = index, index += 1) {
    const currentVertex = vertices[index];
    const previousVertex = vertices[previous];
    const crossesHorizontalRay =
      (currentVertex.y > point.y) !== (previousVertex.y > point.y);
    if (
      crossesHorizontalRay &&
      point.x <
        ((previousVertex.x - currentVertex.x) *
          (point.y - currentVertex.y)) /
          (previousVertex.y - currentVertex.y) +
          currentVertex.x
    ) {
      inside = !inside;
    }
  }

  return inside;
}

function getRayPolygonIntersection(origin, direction, vertices) {
  if (isPointInsidePolygon(origin, vertices)) {
    return { distance: 0 };
  }

  const directionX = Math.cos(direction);
  const directionY = Math.sin(direction);
  const rayDirection = { x: directionX, y: directionY };
  let nearestDistance = Infinity;

  for (let index = 0; index < vertices.length; index += 1) {
    const start = vertices[index];
    const end = vertices[(index + 1) % vertices.length];
    const segment = { x: end.x - start.x, y: end.y - start.y };
    const offset = { x: start.x - origin.x, y: start.y - origin.y };
    const denominator = cross(rayDirection, segment);
    if (Math.abs(denominator) < RAY_INTERSECTION_EPSILON) {
      continue;
    }

    const distance = cross(offset, segment) / denominator;
    const segmentRatio = cross(offset, rayDirection) / denominator;
    if (
      distance < -RAY_INTERSECTION_EPSILON ||
      segmentRatio < -RAY_INTERSECTION_EPSILON ||
      segmentRatio > 1 + RAY_INTERSECTION_EPSILON
    ) {
      continue;
    }

    nearestDistance = Math.min(nearestDistance, Math.max(0, distance));
  }

  return Number.isFinite(nearestDistance)
    ? { distance: nearestDistance }
    : null;
}

function getRayPointDistance(origin, direction, point, maximumDistance) {
  const directionX = Math.cos(direction);
  const directionY = Math.sin(direction);
  const distanceAlongRay =
    (point.x - origin.x) * directionX + (point.y - origin.y) * directionY;

  if (distanceAlongRay < 0 || distanceAlongRay > maximumDistance) {
    return null;
  }

  const closestX = origin.x + directionX * distanceAlongRay;
  const closestY = origin.y + directionY * distanceAlongRay;
  return Math.hypot(point.x - closestX, point.y - closestY);
}

function getRayMirrorProximity(origin, direction, maximumDistance, mirror) {
  const surface = mirror.getReflectiveSurfaceSegment();
  const distances = [
    getRayPointDistance(
      origin,
      direction,
      { x: surface.startX, y: surface.startY },
      maximumDistance,
    ),
    getRayPointDistance(
      origin,
      direction,
      { x: surface.endX, y: surface.endY },
      maximumDistance,
    ),
  ].filter((distance) => distance !== null);

  return distances.length > 0 ? Math.min(...distances) : null;
}

function getPointSegmentDistance(point, start, end) {
  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
  const projection =
    segmentLengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((point.x - start.x) * segmentX +
              (point.y - start.y) * segmentY) /
              segmentLengthSquared,
          ),
        );
  return Math.hypot(
    point.x - (start.x + projection * segmentX),
    point.y - (start.y + projection * segmentY),
  );
}

function getRayPolygonProximity(origin, direction, maximumDistance, vertices) {
  const intersection = getRayPolygonIntersection(origin, direction, vertices);
  if (intersection && intersection.distance <= maximumDistance) {
    return 0;
  }

  const directionX = Math.cos(direction);
  const directionY = Math.sin(direction);
  const rayEnd = {
    x: origin.x + directionX * maximumDistance,
    y: origin.y + directionY * maximumDistance,
  };
  let proximity = Infinity;

  for (let index = 0; index < vertices.length; index += 1) {
    const start = vertices[index];
    const end = vertices[(index + 1) % vertices.length];
    const vertexProjection = Math.max(
      0,
      Math.min(
        maximumDistance,
        (start.x - origin.x) * directionX +
          (start.y - origin.y) * directionY,
      ),
    );
    const closestRayPoint = {
      x: origin.x + directionX * vertexProjection,
      y: origin.y + directionY * vertexProjection,
    };

    proximity = Math.min(
      proximity,
      Math.hypot(start.x - closestRayPoint.x, start.y - closestRayPoint.y),
      getPointSegmentDistance(origin, start, end),
      getPointSegmentDistance(rayEnd, start, end),
    );
  }

  return proximity;
}

function getRayRectangleIntersection(origin, direction, rectangle) {
  const directionX = Math.cos(direction);
  const directionY = Math.sin(direction);
  if (
    origin.x > rectangle.x &&
    origin.x < rectangle.x + rectangle.width &&
    origin.y > rectangle.y &&
    origin.y < rectangle.y + rectangle.height
  ) {
    return { distance: 0, x: origin.x, y: origin.y, startsInside: true };
  }

  let minimumDistance = -Infinity;
  let maximumDistance = Infinity;

  for (const [position, directionComponent, minimum, maximum] of [
    [origin.x, directionX, rectangle.x, rectangle.x + rectangle.width],
    [origin.y, directionY, rectangle.y, rectangle.y + rectangle.height],
  ]) {
    if (Math.abs(directionComponent) < 1e-8) {
      if (position < minimum || position > maximum) {
        return null;
      }
      continue;
    }

    const first = (minimum - position) / directionComponent;
    const second = (maximum - position) / directionComponent;
    minimumDistance = Math.max(
      minimumDistance,
      Math.min(first, second),
    );
    maximumDistance = Math.min(
      maximumDistance,
      Math.max(first, second),
    );
  }

  if (maximumDistance < Math.max(minimumDistance, 0)) {
    return null;
  }

  const distance =
    minimumDistance >= 0 ? minimumDistance : maximumDistance;
  if (distance < 0 || !Number.isFinite(distance)) {
    return null;
  }

  return {
    distance,
    x: origin.x + directionX * distance,
    y: origin.y + directionY * distance,
  };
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
  #configuration;
  #hudContent;
  #crystalContactOffset;
  #balance;
  #source;
  #beam;
  #rays = [];
  #mirrors = [];
  #obstacles = [];
  #bridges = [];
  #tideBarriers = [];
  #crystal;
  #completed = false;
  #hit = false;
  #blockedReason = null;
  #alignmentHint = "";
  #reflectionCount = 0;
  #registeredObjects = [];
  #timeSinceStart = 0;

  constructor(objectManager, canvas, configuration = LEVEL_CONFIGS[0]) {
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
    if (!LEVEL_CONFIGS.includes(configuration)) {
      throw new RangeError("FirstLightLevel requires a configured campaign level.");
    }

    this.#objectManager = objectManager;
    this.#canvas = canvas;
    this.#configuration = configuration;
    this.#hudContent = createHudContent(configuration);
    this.#crystalContactOffset =
      configuration.beam.thickness / 2 + configuration.crystal.radius * 0.78;
    this.#balance = new CrystalBalance({
      halfBeamLength: configuration.beam.halfLength,
      supportHalfWidth: configuration.balance.supportHalfWidth,
      fallDistance: configuration.balance.fallDistance,
      initialPosition: configuration.balance.initialPosition ?? 0,
    });
    this.#createScene();
    this.#syncCrystalAndBeam();
    this.#updateRayGeometry();
  }

  get completed() {
    return this.#completed;
  }

  get id() {
    return this.#configuration.id;
  }

  get name() {
    return this.#configuration.name;
  }

  get objectCount() {
    return this.#registeredObjects.length;
  }

  get failed() {
    return this.#balance.failed;
  }

  get stability() {
    return this.#balance.stability;
  }

  get mirror() {
    return this.#mirrors[0];
  }

  get mirrors() {
    return [...this.#mirrors];
  }

  get crystal() {
    return this.#crystal;
  }

  get beam() {
    return this.#beam;
  }

  get incomingRay() {
    return this.#rays[0];
  }

  get outgoingRay() {
    return this.#rays[1];
  }

  get rays() {
    return [...this.#rays];
  }

  get obstacles() {
    return [...this.#obstacles];
  }

  get bridges() {
    return [...this.#bridges];
  }

  get tideBarriers() {
    return [...this.#tideBarriers];
  }

  get blockedReason() {
    return this.#blockedReason;
  }

  get reflectionCount() {
    return this.#reflectionCount;
  }

  get hudContent() {
    const feedback = {
      "reef-obstacle": "LIGHT BLOCKED - a reef shelf stopped the beam.",
      "tide-barrier": "LIGHT BLOCKED - a calcifying tide gate stopped the beam.",
      "unsafe-bridge": "LIGHT BLOCKED - the beam crossed a stressed bridge section.",
      "bridge-missed": "LIGHT PATH MISSED - guide the beam through every green bridge band.",
      "route-incomplete": `INCOMPLETE ROUTE - reflect from all ${this.#configuration.requiredReflections} mirrors before the crystal.`,
      "reflection-limit": "LIGHT PATH LOST - adjust the mirrors to continue the route.",
    }[this.#blockedReason];

    const barrier = this.#tideBarriers[0];
    let tide = null;
    if (barrier) {
      const phaseLabel = {
        open: `TIDE OPEN - clear for ${Math.ceil(barrier.phaseTimeRemaining / 1000)}s`,
        warning: `TIDE WARNING - barrier grows in ${Math.ceil(barrier.phaseTimeRemaining / 1000)}s`,
        growing: `BARRIER GROWING - ${Math.round(barrier.growthProgress * 100)}%`,
        active: "BARRIER FULLY GROWN - LIGHT BLOCKED",
        retracting: "BARRIER RECEDING - partial growth may still block",
      }[barrier.phase];
      tide = {
        phase: barrier.phase,
        message:
          this.#tideBarriers.length > 1
            ? `TIDE GATES ${barrier.phase.toUpperCase()} - ${this.#tideBarriers.length} BARRIERS`
            : phaseLabel,
        timeRemainingRatio: 1 - barrier.phaseProgress,
      };
    }

    return {
      ...this.#hudContent,
      ...(feedback ? { feedback } : {}),
      hint:
        this.#alignmentHint ||
        (this.#timeSinceStart >= this.#configuration.hintDelay
          ? this.#configuration.hint
          : ""),
      stability: this.#balance.stability,
      tide,
    };
  }

  update(deltaTime, tiltInput = 0) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Level delta time must be non-negative.");
    }
    if (!Number.isFinite(tiltInput) || tiltInput < -1 || tiltInput > 1) {
      throw new RangeError("Beam tilt input must be between -1 and 1.");
    }
    if (this.#completed || this.#balance.failed) {
      return this.#completed;
    }

    this.#timeSinceStart += deltaTime;
    this.#balance.update(deltaTime, tiltInput);
    this.#syncCrystalAndBeam();
    this.#updateRayGeometry();
    this.#crystal.illuminated = this.#hit && !this.#balance.isFalling;
    if (
      this.#crystal.illuminated &&
      this.#balance.stability >=
        this.#configuration.balance.completionStability
    ) {
      this.#completed = true;
    }

    return this.#completed;
  }

  reset() {
    this.#balance.reset();
    for (let index = 0; index < this.#mirrors.length; index += 1) {
      this.#mirrors[index].setRotation(
        this.#configuration.mirrors[index].initialRotation,
      );
      this.#mirrors[index].setInteractionStatus(
        OPTICAL_DEVICE_INTERACTION_STATUS.IDLE,
      );
    }
    this.#completed = false;
    this.#hit = false;
    this.#blockedReason = null;
    this.#timeSinceStart = 0;
    this.#crystal.illuminated = false;
    this.#crystal.resetAnimation();
    for (const ray of this.#rays) {
      ray.setIntensity(0.9).show().activate();
    }
    for (const barrier of this.#tideBarriers) {
      barrier.reset();
    }
    this.#syncCrystalAndBeam();
    this.#updateRayGeometry();
  }

  dispose() {
    for (const object of this.#registeredObjects) {
      this.#objectManager.removeObject(object.id);
    }
    this.#registeredObjects = [];
    this.#rays = [];
    this.#mirrors = [];
    this.#obstacles = [];
    this.#bridges = [];
    this.#tideBarriers = [];
    return this;
  }

  #createScene() {
    const {
      id,
      source,
      beam,
      mirrors,
      bridges,
      obstacles,
      tideBarriers,
      crystal,
    } =
      this.#configuration;
    this.#source = new LightSource(id, source);
    this.#beam = new BalanceBeam(id, beam);
      this.#bridges = bridges.map((bridge) => new StressBridge(bridge));
    this.#rays = Array.from(
      {
        length:
          this.#configuration.maxReflections + this.#bridges.length + 1,
      },
      (_, index) =>
        new LightRay({
          id: `level-${id}-ray-${index + 1}`,
          x: source.x + source.radius,
          y: source.y,
          direction: 0,
          length: this.#canvas.width,
          intensity: 0.9,
          color: index === 0 ? "#8df8ff" : "#b4faff",
          visible: index === 0,
        }),
    );
    this.#mirrors = mirrors.map(
      ({ id, x, y, width, height, initialRotation }) =>
        new OpticalDevice({
          id,
          deviceType: OPTICAL_DEVICE_TYPES.MIRROR,
          x,
          y,
          width,
          height,
          rotation: initialRotation,
          interactionStatus: OPTICAL_DEVICE_INTERACTION_STATUS.IDLE,
        }),
    );
    this.#obstacles = obstacles.map((obstacle) => new ReefObstacle(obstacle));
    this.#tideBarriers = tideBarriers.map(
      (barrier) => new TideBarrier(barrier),
    );
    this.#crystal = new CrystalTarget(id, crystal);

    this.#registeredObjects = [
      ...this.#rays,
      ...this.#bridges,
      this.#beam,
      this.#source,
      ...this.#obstacles,
      ...this.#tideBarriers,
      this.#crystal,
      ...this.#mirrors,
    ];
    for (const object of this.#registeredObjects) {
      this.#objectManager.registerObject(object);
    }
  }

  #syncCrystalAndBeam() {
    const angle = this.#balance.angle;
    const position = this.#balance.crystalPosition;
    const fallOffset = this.#balance.fallOffset;
    const tangentX = Math.cos(angle);
    const tangentY = Math.sin(angle);
    const normalX = Math.sin(angle);
    const normalY = -Math.cos(angle);

    this.#beam.setRotation(angle);
    this.#crystal
      .setCenterPosition(
        this.#configuration.beam.pivotX +
          position * tangentX +
          this.#crystalContactOffset * normalX -
          fallOffset * normalX,
        this.#configuration.beam.pivotY +
          position * tangentY +
          this.#crystalContactOffset * normalY -
          fallOffset * normalY,
      )
      .setRotation(angle);
  }

  #updateRayGeometry() {
    const { source, crystal, maxRayDistance, maxReflections } =
      this.#configuration;
    let origin = { x: source.x + source.radius, y: source.y };
    let direction = 0;
    let usedRayCount = 0;
    let reflectionCount = 0;
    this.#reflectionCount = 0;
    const visitedMirrors = new Set();
    const passedBridges = new Set();
    let lastMirrorIndex = null;
    const target = {
      x: this.#crystal.centerX,
      y: this.#crystal.centerY,
      radius: crystal.radius,
    };
    this.#hit = false;
    this.#blockedReason = null;
    this.#alignmentHint = "";

    for (let index = 0; index < this.#rays.length; index += 1) {
      const ray = this.#rays[index];
      let nearest = {
        type: "canvas-edge",
        distance: Math.min(
          getCanvasExitDistance(
            origin,
            direction,
            this.#canvas.width,
            this.#canvas.height,
          ),
          maxRayDistance,
        ),
      };

      const targetIntersection = getRayPolygonIntersection(
        origin,
        direction,
        this.#crystal.getCollisionVertices(),
      );
      if (
        targetIntersection &&
        targetIntersection.distance < nearest.distance
      ) {
        nearest = { type: "crystal", ...targetIntersection };
      }

      for (const obstacle of this.#obstacles) {
        if (!obstacle.active) {
          continue;
        }

        const intersection = getRayRectangleIntersection(
          origin,
          direction,
          obstacle,
        );
        if (
          intersection &&
          (intersection.distance > 1e-5 || intersection.startsInside) &&
          intersection.distance < nearest.distance
        ) {
          nearest = { type: "obstacle", obstacle, ...intersection };
        }
      }

      for (const barrier of this.#tideBarriers) {
        const bounds = barrier.getCollisionBounds();
        if (!bounds) {
          continue;
        }

        const intersection = getRayRectangleIntersection(
          origin,
          direction,
          bounds,
        );
        if (
          intersection &&
          (intersection.distance > 1e-5 || intersection.startsInside) &&
          intersection.distance < nearest.distance
        ) {
          nearest = { type: "tide-barrier", barrier, ...intersection };
        }
      }

      for (const bridge of this.#bridges) {
        if (!bridge.active || passedBridges.has(bridge.id)) {
          continue;
        }

        const intersection = getRayRectangleIntersection(
          origin,
          direction,
          bridge,
        );
        if (
          intersection &&
          (intersection.distance > 1e-5 || intersection.startsInside) &&
          intersection.distance < nearest.distance
        ) {
          const directionX = Math.cos(direction);
          const directionY = Math.sin(direction);
          let safe = false;
          if (Math.abs(directionX) > 1e-8) {
            const safeBounds = bridge.getSafeBounds();
            const safeStartX =
              directionX > 0 ? bridge.x : bridge.x + bridge.width;
            const safeEndX =
              directionX > 0 ? bridge.x + bridge.width : bridge.x;
            const safeStartY =
              origin.y +
              directionY * ((safeStartX - origin.x) / directionX);
            const safeEndY =
              origin.y +
              directionY * ((safeEndX - origin.x) / directionX);
            safe =
              safeStartY >= safeBounds.top &&
              safeStartY <= safeBounds.bottom &&
              safeEndY >= safeBounds.top &&
              safeEndY <= safeBounds.bottom;
          }
          nearest = { type: "bridge", bridge, safe, ...intersection };
        }
      }

      for (const mirror of this.#mirrors) {
        if (!mirror.active || visitedMirrors.has(mirror.id)) {
          continue;
        }

        const intersection = getRayMirrorIntersection(
          origin.x,
          origin.y,
          direction,
          mirror,
        );
        if (
          intersection &&
          intersection.distance > 1e-5 &&
          intersection.distance < nearest.distance
        ) {
          nearest = { type: "mirror", mirror, ...intersection };
        }
      }

      if (nearest.type === "canvas-edge") {
        const crystalProximity = getRayPolygonProximity(
          origin,
          direction,
          nearest.distance,
          this.#crystal.getCollisionVertices(),
        );
        if (
          reflectionCount >= this.#configuration.requiredReflections &&
          crystalProximity !== null &&
          crystalProximity <= CRYSTAL_ALIGNMENT_MARGIN
        ) {
          this.#alignmentHint = `CRYSTAL NEARLY ALIGNED - fine-tune MIRROR ${lastMirrorIndex + 1}.`;
        } else {
          for (let mirrorIndex = 0; mirrorIndex < this.#mirrors.length; mirrorIndex += 1) {
            const mirror = this.#mirrors[mirrorIndex];
            if (!mirror.active || visitedMirrors.has(mirror.id)) {
              continue;
            }

            const proximity = getRayMirrorProximity(
              origin,
              direction,
              nearest.distance,
              mirror,
            );
            if (
              proximity !== null &&
              proximity <= MIRROR_ALIGNMENT_DISTANCE
            ) {
              this.#alignmentHint =
                lastMirrorIndex === null
                  ? `MIRROR ${mirrorIndex + 1} NEARLY ALIGNED.`
                  : `MIRROR ${mirrorIndex + 1} NEARLY ALIGNED - fine-tune MIRROR ${lastMirrorIndex + 1}.`;
              break;
            }
          }
        }
      }

      ray
        .setStartPosition(origin.x, origin.y)
        .setDirection(direction)
        .setLength(nearest.distance)
        .setIntensity(0.9)
        .show()
        .activate();
      usedRayCount += 1;

      if (nearest.type === "crystal") {
        const bridgesComplete = passedBridges.size === this.#bridges.length;
        const reflectionsComplete =
          visitedMirrors.size >=
          this.#configuration.requiredReflections;
        this.#hit = bridgesComplete && reflectionsComplete;
        if (!this.#hit) {
          this.#blockedReason = !bridgesComplete
            ? "bridge-missed"
            : "route-incomplete";
        }
        break;
      }
      if (nearest.type === "obstacle") {
        this.#blockedReason = "reef-obstacle";
        break;
      }
      if (nearest.type === "tide-barrier") {
        this.#blockedReason = "tide-barrier";
        break;
      }
      if (nearest.type === "bridge") {
        if (!nearest.safe) {
          this.#blockedReason = "unsafe-bridge";
          break;
        }

        passedBridges.add(nearest.bridge.id);
        const directionX = Math.cos(direction);
        const exitX =
          directionX > 0
            ? nearest.bridge.x + nearest.bridge.width
            : nearest.bridge.x;
        const exitDistance = (exitX - origin.x) / directionX + 1e-4;
        origin = {
          x: origin.x + directionX * exitDistance,
          y: origin.y + Math.sin(direction) * exitDistance,
        };
        continue;
      }
      if (nearest.type !== "mirror") {
        break;
      }
      if (reflectionCount >= maxReflections) {
        this.#blockedReason = "reflection-limit";
        break;
      }

      visitedMirrors.add(nearest.mirror.id);
      lastMirrorIndex = this.#mirrors.indexOf(nearest.mirror);
      const incident = { x: Math.cos(direction), y: Math.sin(direction) };
      const normal = {
        x: -nearest.tangentY,
        y: nearest.tangentX,
      };
      const projection = incident.x * normal.x + incident.y * normal.y;
      const reflected = {
        x: incident.x - 2 * projection * normal.x,
        y: incident.y - 2 * projection * normal.y,
      };
      const reflectedLength = Math.hypot(reflected.x, reflected.y);
      const reflectedX = reflected.x / reflectedLength;
      const reflectedY = reflected.y / reflectedLength;
      direction = Math.atan2(reflectedY, reflectedX);
      origin = {
        x: nearest.x + reflectedX * RAY_ORIGIN_EPSILON,
        y: nearest.y + reflectedY * RAY_ORIGIN_EPSILON,
      };
      reflectionCount += 1;
      this.#reflectionCount = reflectionCount;
    }

    for (let index = usedRayCount; index < this.#rays.length; index += 1) {
      this.#rays[index].hide();
    }
  }
}
