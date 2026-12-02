import { Game } from "./game.js";

try {
  const canvas = document.querySelector("#game-canvas");

  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Expected a canvas element with id "game-canvas".');
  }

  const game = new Game(canvas, {
    audioToggleButton: document.querySelector("#audio-toggle"),
  });
  game.initialize();
  game.start();
} catch (error) {
  console.error("Failed to initialize Bioluminescent Reef.", error);
  throw error;
}
