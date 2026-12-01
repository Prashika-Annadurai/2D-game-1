import {
  OpticalDevice,
  OPTICAL_DEVICE_INTERACTION_STATUS,
  OPTICAL_DEVICE_TYPES,
} from "./opticalDevice.js";

const LEFT_MOUSE_BUTTON = 0;
const ROTATE_CLOCKWISE_KEY = "ArrowRight";
const ROTATE_ANTICLOCKWISE_KEY = "ArrowLeft";
const DEFAULT_ROTATION_SPEED = Math.PI;

function isPointOnDevice(device, x, y) {
  const centerX = device.x + device.width / 2;
  const centerY = device.y + device.height / 2;
  const offsetX = x - centerX;
  const offsetY = y - centerY;
  const cosine = Math.cos(device.rotation);
  const sine = Math.sin(device.rotation);
  const localX = offsetX * cosine + offsetY * sine;
  const localY = -offsetX * sine + offsetY * cosine;
  const halfWidth = device.width / 2;
  const halfHeight = device.height / 2;

  if (device.deviceType === OPTICAL_DEVICE_TYPES.MIRROR) {
    return Math.abs(localX) <= halfWidth && Math.abs(localY) <= halfHeight;
  }

  if (device.deviceType === OPTICAL_DEVICE_TYPES.PRISM) {
    return (
      localY >= -halfHeight &&
      localY <= halfHeight &&
      Math.abs(localX) <=
        halfWidth * ((localY + halfHeight) / device.height)
    );
  }

  if (device.deviceType === OPTICAL_DEVICE_TYPES.POLARISCOPE) {
    const radius = Math.min(halfWidth, halfHeight) * 0.36;
    const handleWidth = device.width * 0.22;
    const handleHeight = device.height * 0.4;
    const handleOffset = radius + handleWidth * 0.35;
    const insideLens = localX * localX + localY * localY <= (radius + 2) ** 2;
    const insideHandle =
      Math.abs(localY) <= handleHeight / 2 &&
      (Math.abs(localX + handleOffset) <= handleWidth / 2 ||
        Math.abs(localX - handleOffset) <= handleWidth / 2);

    return insideLens || insideHandle;
  }

  return false;
}

export class DeviceInteraction {
  #objectManager;
  #input;
  #selectedDevice = null;
  #rotationSpeed;

  constructor(objectManager, input, { rotationSpeed = DEFAULT_ROTATION_SPEED } = {}) {
    if (
      !objectManager ||
      typeof objectManager.getAllObjects !== "function" ||
      typeof objectManager.getObjectById !== "function"
    ) {
      throw new TypeError("DeviceInteraction requires an ObjectManager.");
    }
    if (
      !input ||
      typeof input.wasMouseButtonPressed !== "function" ||
      typeof input.getMousePosition !== "function" ||
      typeof input.isKeyPressed !== "function"
    ) {
      throw new TypeError("DeviceInteraction requires the existing input manager.");
    }
    if (!Number.isFinite(rotationSpeed) || rotationSpeed <= 0) {
      throw new RangeError("Rotation speed must be a positive number of radians per second.");
    }

    this.#objectManager = objectManager;
    this.#input = input;
    this.#rotationSpeed = rotationSpeed;
  }

  get selectedDevice() {
    return this.#selectedDevice;
  }

  get rotationSpeed() {
    return this.#rotationSpeed;
  }

  setRotationSpeed(rotationSpeed) {
    if (!Number.isFinite(rotationSpeed) || rotationSpeed <= 0) {
      throw new RangeError("Rotation speed must be a positive number of radians per second.");
    }

    this.#rotationSpeed = rotationSpeed;
    return this;
  }

  clearSelection() {
    this.#setSelectedDevice(null);
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Interaction delta time must be non-negative.");
    }

    if (
      this.#selectedDevice &&
      (this.#objectManager.getObjectById(this.#selectedDevice.id) !==
        this.#selectedDevice ||
        !this.#selectedDevice.active ||
        !this.#selectedDevice.visible)
    ) {
      this.#setSelectedDevice(null);
    }

    if (this.#input.wasMouseButtonPressed(LEFT_MOUSE_BUTTON)) {
      this.#selectAtPointer();
    }

    if (!this.#selectedDevice) {
      return;
    }

    const clockwise = this.#input.isKeyPressed(ROTATE_CLOCKWISE_KEY);
    const anticlockwise = this.#input.isKeyPressed(ROTATE_ANTICLOCKWISE_KEY);
    const direction = Number(clockwise) - Number(anticlockwise);

    if (direction !== 0) {
      const nextRotation =
        this.#selectedDevice.rotation +
        direction * this.#rotationSpeed * (deltaTime / 1000);
      this.#selectedDevice.setRotation(
        Math.atan2(Math.sin(nextRotation), Math.cos(nextRotation)),
      );
    }
  }

  #selectAtPointer() {
    const position = this.#input.getMousePosition();
    if (
      !position.insideCanvas ||
      !Number.isFinite(position.x) ||
      !Number.isFinite(position.y)
    ) {
      return;
    }

    const objects = this.#objectManager.getAllObjects();
    for (let index = objects.length - 1; index >= 0; index -= 1) {
      const object = objects[index];
      if (
        object instanceof OpticalDevice &&
        object.active &&
        object.visible &&
        isPointOnDevice(object, position.x, position.y)
      ) {
        this.#setSelectedDevice(object);
        return;
      }
    }

    this.#setSelectedDevice(null);
  }

  #setSelectedDevice(device) {
    if (this.#selectedDevice === device) {
      return;
    }

    this.#selectedDevice?.setInteractionStatus(
      OPTICAL_DEVICE_INTERACTION_STATUS.IDLE,
    );
    this.#selectedDevice = device;
    this.#selectedDevice?.setInteractionStatus(
      OPTICAL_DEVICE_INTERACTION_STATUS.SELECTED,
    );
  }
}
