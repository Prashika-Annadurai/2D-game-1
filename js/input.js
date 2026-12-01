const DEFAULT_PREVENT_DEFAULT_KEYS = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
];

const isEditableTarget = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export class InputManager {
  #canvas;
  #preventDefaultKeys;
  #initialized = false;
  #pressedKeys = new Set();
  #pressedMouseButtons = new Set();
  #justPressedKeys = new Set();
  #justReleasedKeys = new Set();
  #justPressedMouseButtons = new Set();
  #justReleasedMouseButtons = new Set();
  #mousePosition = { x: 0, y: 0, insideCanvas: false };

  constructor(canvas, { preventDefaultKeys = DEFAULT_PREVENT_DEFAULT_KEYS } = {}) {
    if (!canvas || typeof canvas.getBoundingClientRect !== "function") {
      throw new TypeError("InputManager requires a canvas element.");
    }

    this.#canvas = canvas;
    this.#preventDefaultKeys = new Set(preventDefaultKeys);
  }

  initialize() {
    if (this.#initialized) {
      return false;
    }

    window.addEventListener("keydown", this.#handleKeyDown);
    window.addEventListener("keyup", this.#handleKeyUp);
    window.addEventListener("mousemove", this.#handleMouseMove);
    window.addEventListener("mouseup", this.#handleMouseUp);
    window.addEventListener("blur", this.#handleFocusLoss);
    document.addEventListener("visibilitychange", this.#handleVisibilityChange);
    this.#canvas.addEventListener("mousedown", this.#handleMouseDown);

    this.#initialized = true;
    return true;
  }

  isKeyPressed(code) {
    return this.#pressedKeys.has(code);
  }

  wasKeyPressed(code) {
    return this.#justPressedKeys.has(code);
  }

  wasKeyReleased(code) {
    return this.#justReleasedKeys.has(code);
  }

  isMouseButtonPressed(button) {
    return this.#pressedMouseButtons.has(button);
  }

  wasMouseButtonPressed(button) {
    return this.#justPressedMouseButtons.has(button);
  }

  wasMouseButtonReleased(button) {
    return this.#justReleasedMouseButtons.has(button);
  }

  getMousePosition() {
    return { ...this.#mousePosition };
  }

  clearFrameEvents() {
    this.#justPressedKeys.clear();
    this.#justReleasedKeys.clear();
    this.#justPressedMouseButtons.clear();
    this.#justReleasedMouseButtons.clear();
  }

  #handleKeyDown = (event) => {
    const code = event.code || event.key;
    const isEditable = isEditableTarget(event.target);

    if (isEditable || !code) {
      return;
    }

    if (this.#preventDefaultKeys.has(code) && event.cancelable) {
      event.preventDefault();
    }

    if (this.#pressedKeys.has(code)) {
      return;
    }

    this.#pressedKeys.add(code);
    this.#justPressedKeys.add(code);
  };

  #handleKeyUp = (event) => {
    const code = event.code || event.key;

    if (!code || (isEditableTarget(event.target) && !this.#pressedKeys.has(code))) {
      return;
    }

    if (this.#preventDefaultKeys.has(code) && event.cancelable) {
      event.preventDefault();
    }

    if (this.#pressedKeys.delete(code)) {
      this.#justReleasedKeys.add(code);
    }
  };

  #handleMouseDown = (event) => {
    this.#updateMousePosition(event);

    if (!this.#mousePosition.insideCanvas) {
      return;
    }

    if (!this.#pressedMouseButtons.has(event.button)) {
      this.#pressedMouseButtons.add(event.button);
      this.#justPressedMouseButtons.add(event.button);
    }
  };

  #handleMouseMove = (event) => {
    this.#updateMousePosition(event);
  };

  #handleMouseUp = (event) => {
    this.#updateMousePosition(event);

    if (this.#pressedMouseButtons.delete(event.button)) {
      this.#justReleasedMouseButtons.add(event.button);
    }
  };

  #handleFocusLoss = () => {
    this.#justPressedKeys.clear();
    this.#justPressedMouseButtons.clear();

    for (const code of this.#pressedKeys) {
      this.#justReleasedKeys.add(code);
    }
    this.#pressedKeys.clear();

    for (const button of this.#pressedMouseButtons) {
      this.#justReleasedMouseButtons.add(button);
    }
    this.#pressedMouseButtons.clear();

    this.#mousePosition = { ...this.#mousePosition, insideCanvas: false };
  };

  #handleVisibilityChange = () => {
    if (document.hidden) {
      this.#handleFocusLoss();
    }
  };

  #updateMousePosition(event) {
    const bounds = this.#canvas.getBoundingClientRect();

    if (bounds.width === 0 || bounds.height === 0) {
      this.#mousePosition = { ...this.#mousePosition, insideCanvas: false };
      return;
    }

    const x = (event.clientX - bounds.left) * (this.#canvas.width / bounds.width);
    const y = (event.clientY - bounds.top) * (this.#canvas.height / bounds.height);
    const insideCanvas =
      event.clientX >= bounds.left &&
      event.clientX < bounds.right &&
      event.clientY >= bounds.top &&
      event.clientY < bounds.bottom;

    this.#mousePosition = { x, y, insideCanvas };
  }
}
