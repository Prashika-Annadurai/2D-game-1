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
│   ├── gameObject.js
│   ├── sprite.js
│   ├── objectManager.js
│   ├── opticalDevice.js
│   ├── deviceInteraction.js
│   ├── opticalNetwork.js
│   ├── lightRay.js
│   ├── tideBarrier.js
│   ├── firstLightLevel.js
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
- `game.js` owns game initialization, lifecycle coordination, campaign progression,
  level selection, and the input manager.
- `renderer.js` owns the 2D canvas context and layered reef environment.
- `input.js` tracks keyboard and mouse state independently of rendering and physics.
- `gameObject.js` defines reusable objects with identity, transform, visibility,
  active status, opacity, and lifecycle methods.
- `sprite.js` draws scalable, rotatable Canvas sprites with optional image
  sources and a placeholder when no image is ready.
- `objectManager.js` registers, retrieves, checks, lists, removes, clears,
  updates, and renders game objects.
- `opticalDevice.js` defines mirror, prism, and polariscope device identities
  and Canvas placeholders without optical calculations.
- `deviceInteraction.js` selects optical devices through the existing input
  manager and rotates the selected device with the arrow keys.
- `opticalNetwork.js` manages device-to-device connections and draws their
  underwater-themed visual links behind the devices.
- `lightRay.js` defines reusable, glowing directional rays that can be managed
  and rendered as regular game objects.
- `tideBarrier.js` provides reusable calcifying barriers with deterministic
  warning, opening, growth, blocking, and retraction phases.
-   `firstLightLevel.js` loads any of the five configured scenes, traces geometric
  mirror reflections, and checks crystal, reef-obstacle, stress-bridge, and
  tide-barrier intersections.
- `physics.js` simulates the damped balance beam, crystal sliding, stability,
  and fall state.
- `collision.js` is reserved for collision detection.
- `optics.js` is reserved for reusable optical utilities beyond the first
  level's geometric reflection.
- `levels.js` defines the five named campaign levels, including their objectives,
  device layouts, obstacles, balance thresholds, and tide cycles.
- `hud.js` renders the campaign selection screen, level objectives, scene labels,
  stability and tide indicators, and state overlays.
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

The renderer caches its static background and midground layers, then draws
subtle light rays, plant sway, glow pulses, and deterministic particles on top.
Environmental animation time advances through `renderer.update(deltaTime)` in
the existing `PLAYING` update path.

`game.objectManager` updates active objects and renders visible objects after
the reef background. A loaded level registers only its own source, mirrors,
opaque reef shelves, stress bridges, crystal target, tide barriers, and ray
segments. Loading another level disposes the previous scene and clears its
optical connections.

`game.opticalNetwork` stores connections between registered active optical
devices. It draws subtle curved links between their current attachment points,
so links follow device movement and rotation without implementing light
propagation.

`game.input` exposes `isKeyPressed()`, `wasKeyPressed()`, `wasKeyReleased()`,
mouse-button state and edge-event queries, and `getMousePosition()`. Key
identifiers use `KeyboardEvent.code`; mouse coordinates are returned in Canvas
drawing coordinates. Transient key and mouse events clear after each game-loop
frame, and focus loss clears held inputs.

The `MENU` state is the campaign screen. Level 1 is unlocked initially; a level
is marked complete and the next level unlocks after successful completion.
Unlocked levels remain available to replay for the current game session.
Use the arrow keys or click an unlocked card to select a level, then press
`Enter` to start it. Number keys select their matching unlocked level.

During `PLAYING`, click a visible active optical device to select it; clicking
empty Canvas space deselects it. `ArrowLeft` and `ArrowRight` rotate only the
selected device anticlockwise and clockwise at pi/12 radians per second. When
a ray passes close to a mirror or the crystal, the HUD shows a subtle alignment
hint.

Press `P` to pause/resume and `R` to restart the active level. From the
completion and failure screens, press `Enter` to return to the campaign; `R`
replays or retries the active level. Press `Escape` during play or while paused
to return to the campaign and select another unlocked level. Click a mirror and
use the arrow keys to aim it; use `A` and `D` to tilt the balance beam left and
right. The beam eases back to level when released, while gravity and damping
move the crystal along its surface. The stability meter falls as the crystal
moves from the pivot and recovers as it returns. Each level has its own
completion stability threshold. The crystal triggers `GAME_OVER` only after
sliding off the supported beam edge.

`The Fragile Core` starts with its payload offset to the right and requires
82% stability. Hold `A` to counterbalance it toward the beam center, then
release so the beam can settle while you aim the mirrors.

The source beam intersects each mirror's rendered reflective surface and
reflects using that surface's rotated orientation. Opaque reef shelves block
the path. In `Hidden Fractures` and `The Final Resonance`, transparent stress
bridges show safe green bands and stressed red sections; rays must cross each
bridge through its full safe band. Tide gates cycle through configurable
opening, warning, growth, active, and retraction phases; partial growth blocks
only the portion of the ray path it visibly occupies. Each level displays its
objective and controls, with a delayed mechanics hint if the player gets stuck.
A crystal illuminates only when a traced ray segment reaches its target and all
level-specific route requirements are satisfied.

Audio remains unimplemented. No external assets or third-party dependencies
are included.

Serve the project root over HTTP when testing in a browser so the ES modules
load consistently.
