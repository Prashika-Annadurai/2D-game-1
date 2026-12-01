import { ObjectManager } from "./objectManager.js";
import { OpticalDevice, OPTICAL_DEVICE_TYPES } from "./opticalDevice.js";

const CANVAS_METHODS = [
  "save",
  "restore",
  "beginPath",
  "moveTo",
  "quadraticCurveTo",
  "stroke",
];

function isValidDeviceId(id) {
  return (
    (typeof id === "string" && id.trim().length > 0) ||
    (typeof id === "number" && Number.isFinite(id))
  );
}

function deviceIdKey(id) {
  return JSON.stringify([typeof id, id]);
}

function connectionKey(deviceAId, deviceBId) {
  return JSON.stringify(
    [deviceIdKey(deviceAId), deviceIdKey(deviceBId)].sort(),
  );
}

function getEndpointId(endpoint) {
  const id = endpoint instanceof OpticalDevice ? endpoint.id : endpoint;
  if (!isValidDeviceId(id)) {
    throw new TypeError("Optical network endpoints require valid device IDs.");
  }
  return id;
}

function getRectangleRayExtent(
  halfWidth,
  halfHeight,
  centerX,
  centerY,
  directionX,
  directionY,
) {
  let minimum = -Infinity;
  let maximum = Infinity;

  for (const [origin, direction, lower, upper] of [
    [0, directionX, centerX - halfWidth, centerX + halfWidth],
    [0, directionY, centerY - halfHeight, centerY + halfHeight],
  ]) {
    if (Math.abs(direction) < Number.EPSILON) {
      if (origin < lower || origin > upper) {
        return 0;
      }
      continue;
    }

    const first = (lower - origin) / direction;
    const second = (upper - origin) / direction;
    minimum = Math.max(minimum, Math.min(first, second));
    maximum = Math.min(maximum, Math.max(first, second));
  }

  return maximum >= Math.max(minimum, 0) ? maximum : 0;
}

function getLocalAnchorDistance(device, directionX, directionY) {
  const halfWidth = device.width / 2;
  const halfHeight = device.height / 2;

  if (halfWidth === 0 || halfHeight === 0) {
    return 0;
  }

  if (device.deviceType === OPTICAL_DEVICE_TYPES.PRISM) {
    const sideDenominator =
      Math.abs(directionX) - (halfWidth * directionY) / (2 * halfHeight);
    const sideDistance =
      sideDenominator > 0 ? halfWidth / 2 / sideDenominator : Infinity;
    const baseDistance =
      directionY > 0 ? halfHeight / directionY : Infinity;
    return Math.min(sideDistance, baseDistance);
  }

  if (device.deviceType === OPTICAL_DEVICE_TYPES.POLARISCOPE) {
    const radius = Math.min(halfWidth, halfHeight) * 0.36;
    const handleWidth = device.width * 0.22;
    const handleHeight = device.height * 0.4;
    const handleOffset = radius + handleWidth * 0.35;
    const leftHandleX = -handleOffset - handleWidth / 2;
    const rightHandleX = handleOffset - handleWidth / 2;
    const leftDistance = getRectangleRayExtent(
      handleWidth / 2,
      handleHeight / 2,
      leftHandleX + handleWidth / 2,
      0,
      directionX,
      directionY,
    );
    const rightDistance = getRectangleRayExtent(
      handleWidth / 2,
      handleHeight / 2,
      rightHandleX + handleWidth / 2,
      0,
      directionX,
      directionY,
    );

    return Math.max(radius, leftDistance, rightDistance);
  }

  return 1 / Math.max(
    Math.abs(directionX) / halfWidth,
    Math.abs(directionY) / halfHeight,
  );
}

function getAnchor(device, targetX, targetY) {
  const centerX = device.x + device.width / 2;
  const centerY = device.y + device.height / 2;
  const direction = Math.atan2(targetY - centerY, targetX - centerX);
  const localDirection = direction - device.rotation;
  const directionX = Math.cos(localDirection);
  const directionY = Math.sin(localDirection);
  const distance = getLocalAnchorDistance(device, directionX, directionY);
  if (distance === 0) {
    return { x: centerX, y: centerY };
  }

  const localX = directionX * distance;
  const localY = directionY * distance;
  const cosine = Math.cos(device.rotation);
  const sine = Math.sin(device.rotation);

  return {
    x: centerX + localX * cosine - localY * sine,
    y: centerY + localX * sine + localY * cosine,
  };
}

export class OpticalNetwork {
  #objectManager;
  #connections = new Map();
  #nextConnectionId = 1;

  constructor(objectManager) {
    if (!(objectManager instanceof ObjectManager)) {
      throw new TypeError("OpticalNetwork requires an ObjectManager instance.");
    }

    this.#objectManager = objectManager;
  }

  get size() {
    return this.#connections.size;
  }

  connect(deviceA, deviceB) {
    this.#validateDevice(deviceA);
    this.#validateDevice(deviceB);

    if (
      deviceA === deviceB ||
      deviceIdKey(deviceA.id) === deviceIdKey(deviceB.id)
    ) {
      throw new Error("An optical device cannot connect to itself.");
    }
    if (
      this.#objectManager.getObjectById(deviceA.id) !== deviceA ||
      this.#objectManager.getObjectById(deviceB.id) !== deviceB
    ) {
      throw new Error("Both optical devices must be registered with the ObjectManager.");
    }
    if (!deviceA.active || !deviceB.active) {
      throw new Error("Inactive optical devices cannot be connected.");
    }

    const key = connectionKey(deviceA.id, deviceB.id);
    if (this.#connections.has(key)) {
      throw new Error("These optical devices are already connected.");
    }

    const connection = Object.freeze({
      id: `optical-connection-${this.#nextConnectionId++}`,
      deviceAId: deviceA.id,
      deviceBId: deviceB.id,
      deviceA,
      deviceB,
    });
    this.#connections.set(key, connection);
    return connection;
  }

  removeConnection(deviceA, deviceB) {
    return this.#connections.delete(
      connectionKey(getEndpointId(deviceA), getEndpointId(deviceB)),
    );
  }

  hasConnection(deviceA, deviceB) {
    this.pruneInvalidConnections();
    return this.#connections.has(
      connectionKey(getEndpointId(deviceA), getEndpointId(deviceB)),
    );
  }

  getConnectionsForDevice(device) {
    const id = getEndpointId(device);
    this.pruneInvalidConnections();

    return Array.from(this.#connections.values()).filter(
      (connection) => connection.deviceAId === id || connection.deviceBId === id,
    );
  }

  getAllConnections() {
    this.pruneInvalidConnections();
    return Array.from(this.#connections.values());
  }

  clear() {
    this.#connections.clear();
  }

  update() {
    this.pruneInvalidConnections();
  }

  pruneInvalidConnections() {
    let removedCount = 0;

    for (const [key, connection] of this.#connections) {
      if (
        this.#objectManager.getObjectById(connection.deviceAId) !== connection.deviceA ||
        this.#objectManager.getObjectById(connection.deviceBId) !== connection.deviceB ||
        !connection.deviceA.active ||
        !connection.deviceB.active
      ) {
        this.#connections.delete(key);
        removedCount += 1;
      }
    }

    return removedCount;
  }

  render(context) {
    if (
      !context ||
      CANVAS_METHODS.some((method) => typeof context[method] !== "function")
    ) {
      throw new TypeError("Optical network rendering requires a Canvas 2D context.");
    }

    this.pruneInvalidConnections();
    context.save();
    try {
      context.globalAlpha *= 0.75;
      context.strokeStyle = "rgba(116, 235, 239, 0.58)";
      context.lineWidth = 2;
      context.shadowColor = "rgba(83, 224, 232, 0.42)";
      context.shadowBlur = 6;

      for (const connection of this.#connections.values()) {
        const { deviceA, deviceB } = connection;
        if (!deviceA.visible || !deviceB.visible) {
          continue;
        }

        const centerA = {
          x: deviceA.x + deviceA.width / 2,
          y: deviceA.y + deviceA.height / 2,
        };
        const centerB = {
          x: deviceB.x + deviceB.width / 2,
          y: deviceB.y + deviceB.height / 2,
        };
        const start = getAnchor(deviceA, centerB.x, centerB.y);
        const end = getAnchor(deviceB, centerA.x, centerA.y);
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const distance = Math.hypot(dx, dy);
        const curveOffset = Math.min(18, distance * 0.08);

        context.beginPath();
        context.moveTo(start.x, start.y);
        context.quadraticCurveTo(
          (start.x + end.x) / 2 - (dy / (distance || 1)) * curveOffset,
          (start.y + end.y) / 2 + (dx / (distance || 1)) * curveOffset,
          end.x,
          end.y,
        );
        context.stroke();
      }
    } finally {
      context.restore();
    }
  }

  #validateDevice(device) {
    if (!(device instanceof OpticalDevice)) {
      throw new TypeError("OpticalNetwork only accepts OpticalDevice instances.");
    }
    if (!isValidDeviceId(device.id)) {
      throw new TypeError("Optical devices must have valid IDs.");
    }
  }
}
