# Bioluminescent Reef

A single-screen HTML5 Canvas game scaffold built with vanilla JavaScript ES modules.

## Project structure

```text
bioluminescent-reef/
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
- `input.js` is reserved for keyboard and pointer input.
- `physics.js` is reserved for beam and crystal physics.
- `collision.js` is reserved for collision detection.
- `optics.js` is reserved for mirrors, prisms, and light propagation.
- `levels.js` declares the planned five-level count; level data is not defined yet.
- `hud.js` is reserved for interface and feedback.
- `audio.js` is reserved for sound management.

The feature modules are intentionally empty until their systems are specified.
No gameplay mechanics, level data, external assets, or third-party dependencies
are included in this scaffold.

Serve this directory over HTTP when testing in a browser so the ES modules load
consistently.
