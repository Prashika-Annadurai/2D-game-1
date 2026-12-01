# Bioluminescent Reef

A single-screen HTML5 Canvas game scaffold built with vanilla JavaScript ES modules.

## Project structure

```text
project root/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── game.js
│   ├── renderer.js
│   ├── input.js
│   ├── physics.js
│   ├── collision.js
│   ├── optics.js
│   ├── levels.js
│   ├── hud.js
│   └── audio.js
├── assets/
│   ├── images/
│   ├── sprites/
│   └── audio/
└── README.md
```

## Module responsibilities

- `main.js` locates the canvas and starts the game.
- `game.js` owns game initialization and lifecycle coordination.
- `renderer.js` owns the 2D canvas context and clearing.
- `input.js` is reserved for keyboard and mouse input.
- `physics.js` is reserved for crystal and tilting-beam physics.
- `collision.js` is reserved for collision detection.
- `optics.js` is reserved for mirrors, prisms, and light rays.
- `levels.js` holds five ordered configuration records with difficulty metadata.
- `hud.js` is reserved for the game interface and feedback.
- `audio.js` is reserved for sound management.

## Game loop and state

`game.js` owns the current state, initialized to `MENU`. Its `state` getter
exposes the current value and `setState()` validates requested transitions.
The available states are `MENU`, `PLAYING`, `PAUSED`, `LEVEL_COMPLETE`, and
`GAME_OVER`.

The animation loop uses `requestAnimationFrame`, calculates delta time in
milliseconds, and caps each update step at 100 ms. Updates run only in
`PLAYING`; rendering continues in every state. Calling `initialize()` or
`start()` repeatedly does not create duplicate initialization or animation
loops.

The feature modules are intentionally empty until their systems are specified.
Level records contain only structural metadata; level content and gameplay
logic are not implemented. No external assets or third-party dependencies are
included in this scaffold.

Serve the project root over HTTP when testing in a browser so the ES modules
load consistently.
