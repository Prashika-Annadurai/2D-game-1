import { Game } from "./game.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Expected a canvas element with id "game-canvas".');
}

const game = new Game(canvas);
game.initialize();
