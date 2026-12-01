import { GameObject } from "./game-object.js";

export class ObjectManager {
  #objects = new Map();

  get size() {
    return this.#objects.size;
  }

  registerObject(object) {
    if (!(object instanceof GameObject)) {
      throw new TypeError("ObjectManager can only register GameObject instances.");
    }
    if (this.#objects.has(object.id)) {
      throw new Error(`A game object with id "${object.id}" is already registered.`);
    }

    object.initialize();
    this.#objects.set(object.id, object);
    return object;
  }

  getObjectById(id) {
    return this.#objects.get(id) ?? null;
  }

  removeObject(id) {
    return this.#objects.delete(id);
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Object update delta time must be non-negative.");
    }

    for (const object of this.#objects.values()) {
      if (object.active) {
        object.update(deltaTime);
      }
    }
  }

  render(context) {
    for (const object of this.#objects.values()) {
      if (object.visible) {
        object.render(context);
      }
    }
  }
}
