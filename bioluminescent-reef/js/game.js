import { Renderer } from "./renderer.js";

export class Game {
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
  }

  initialize() {
    this.renderer.clear();
  }
}
