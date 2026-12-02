function freezeLevel(level) {
  return Object.freeze({
    ...level,
    source: Object.freeze({ ...level.source }),
    beam: Object.freeze({ ...level.beam }),
    crystal: Object.freeze({ ...level.crystal }),
    balance: Object.freeze({ ...level.balance }),
    bridges: Object.freeze(
      (level.bridges ?? []).map((bridge) => Object.freeze({ ...bridge })),
    ),
    mirrors: Object.freeze(
      level.mirrors.map((mirror) => Object.freeze({ ...mirror })),
    ),
    obstacles: Object.freeze(
      level.obstacles.map((obstacle) => Object.freeze({ ...obstacle })),
    ),
    tideBarriers: Object.freeze(
      level.tideBarriers.map((barrier) => Object.freeze({ ...barrier })),
    ),
  });
}

export const LEVEL_CONFIGS = Object.freeze([
  freezeLevel({
    id: 1,
    name: "The First Light",
    description: "Learn to guide light with a single mirror.",
    objective: "Select the mirror, aim the reflection, and illuminate the crystal.",
    difficulty: "Gentle",
    controls: "Click a mirror to select · ←/→ aim · A/D balance · P pause · R restart",
    hintDelay: 12000,
    hint: "Try aiming the reflected beam toward the crystal; small rotations make a big difference.",
    source: { x: 92, y: 300, radius: 17 },
    beam: { pivotX: 850, pivotY: 309.62, halfLength: 95, thickness: 12 },
    crystal: { x: 850, y: 281, radius: 29 },
    balance: { supportHalfWidth: 12.18, fallDistance: 29, completionStability: 0.65 },
    maxReflections: 1,
    requiredReflections: 1,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-1-mirror-1", x: 360, y: 290, width: 84, height: 20, initialRotation: 0.24 },
    ],
    bridges: [],
    obstacles: [],
    tideBarriers: [],
  }),
  freezeLevel({
    id: 2,
    name: "Hidden Fractures",
    description: "Thread two reflections through a safe transparent bridge window.",
    objective: "Guide the beam through the green stress-free band to the crystal.",
    difficulty: "Steady",
    controls: "Click a mirror to select · ←/→ aim · A/D balance · P pause · R restart",
    hintDelay: 14000,
    hint: "The bridge's green band is safe; red stress lines block the light.",
    source: { x: 80, y: 260, radius: 16 },
    beam: { pivotX: 870, pivotY: 201.06, halfLength: 90, thickness: 12 },
    crystal: { x: 870, y: 174, radius: 27 },
    balance: { supportHalfWidth: 12, fallDistance: 30, completionStability: 0.68 },
    maxReflections: 2,
    requiredReflections: 2,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-2-mirror-1", x: 260, y: 250, width: 84, height: 20, initialRotation: -0.1 },
      { id: "level-2-mirror-2", x: 550, y: 175, width: 84, height: 20, initialRotation: 0.145 },
    ],
    bridges: [
      {
        id: "level-2-stress-bridge",
        x: 430,
        y: 205,
        width: 16,
        height: 70,
        safeStart: 0.18,
        safeEnd: 0.52,
      },
    ],
    obstacles: [
      { id: "level-2-reef-shelf-west", x: 365, y: 350, width: 130, height: 90 },
      { id: "level-2-reef-shelf-east", x: 700, y: 275, width: 110, height: 85 },
    ],
    tideBarriers: [],
  }),
  freezeLevel({
    id: 3,
    name: "The Fragile Core",
    description: "Steady the fragile core while guiding a precise three-bounce route.",
    objective: "Illuminate the core and maintain at least 82% stability.",
    difficulty: "Challenging",
    controls: "Click a mirror · tap ←/→ to fine-tune · hold A to center the core",
    hintDelay: 15000,
    hint: "The core begins off-center; hold A to steady it, then release to settle.",
    source: { x: 92, y: 340, radius: 17 },
    beam: { pivotX: 875, pivotY: 207.06, halfLength: 82, thickness: 12 },
    crystal: { x: 875, y: 180, radius: 27 },
    balance: {
      supportHalfWidth: 11,
      fallDistance: 30,
      completionStability: 0.82,
      initialPosition: 16,
    },
    maxReflections: 3,
    requiredReflections: 3,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-3-mirror-1", x: 225, y: 330, width: 110, height: 20, initialRotation: 0.35 },
      { id: "level-3-mirror-2", x: 435, y: 210, width: 110, height: 20, initialRotation: 0.35 },
      { id: "level-3-mirror-3", x: 645, y: 290, width: 110, height: 20, initialRotation: -0.08 },
    ],
    bridges: [],
    obstacles: [
      { id: "level-3-reef-shelf-west", x: 350, y: 410, width: 120, height: 80 },
      { id: "level-3-reef-shelf-center", x: 560, y: 350, width: 110, height: 90 },
      { id: "level-3-reef-spire", x: 610, y: 95, width: 48, height: 70 },
    ],
    tideBarriers: [],
  }),
  freezeLevel({
    id: 4,
    name: "The Calcifying Tide",
    description: "Prepare a three-mirror path, then time two synchronized tide gates.",
    objective: "Light the crystal during the 15-second open tide; keep 72% stability.",
    difficulty: "Tidal",
    controls: "Click and aim mirrors first · wait for OPEN · A/D balance · P pause · R restart",
    hintDelay: 15000,
    hint: "Set your mirror route before the gates open; both gates share one long window.",
    source: { x: 75, y: 270, radius: 16 },
    beam: { pivotX: 885, pivotY: 212.84, halfLength: 88, thickness: 12 },
    crystal: { x: 885, y: 185, radius: 28 },
    balance: { supportHalfWidth: 12, fallDistance: 30, completionStability: 0.72 },
    maxReflections: 3,
    requiredReflections: 3,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-4-mirror-1", x: 215, y: 260, width: 84, height: 20, initialRotation: 0.4 },
      { id: "level-4-mirror-2", x: 430, y: 190, width: 84, height: 20, initialRotation: -0.25 },
      { id: "level-4-mirror-3", x: 640, y: 275, width: 84, height: 20, initialRotation: 0.28 },
    ],
    bridges: [],
    obstacles: [
      { id: "level-4-reef-shelf-west", x: 325, y: 380, width: 130, height: 90 },
      { id: "level-4-reef-shelf-east", x: 545, y: 330, width: 125, height: 90 },
    ],
    tideBarriers: [
      {
        id: "level-4-tide-barrier-west",
        x: 355,
        y: 210,
        width: 26,
        height: 110,
        openDuration: 15000,
        warningDuration: 4000,
        growthDuration: 2500,
        activeDuration: 3500,
        retractionDuration: 2000,
      },
      {
        id: "level-4-tide-barrier-east",
        x: 780,
        y: 140,
        width: 26,
        height: 140,
        openDuration: 15000,
        warningDuration: 4000,
        growthDuration: 2500,
        activeDuration: 3500,
        retractionDuration: 2000,
      },
    ],
  }),
  freezeLevel({
    id: 5,
    name: "The Final Resonance",
    description: "Combine four reflections, safe stress lanes, twin gates, and a fragile core.",
    objective: "Complete the four-mirror route in the open tide and hold 78% stability.",
    difficulty: "Expert",
    controls: "Select/aim mirrors · wait for OPEN · tap A/D to balance · P pause · R restart",
    hintDelay: 18000,
    hint: "Prepare the whole route first; green stress lanes are safe, and the gates open together.",
    source: { x: 80, y: 320, radius: 17 },
    beam: { pivotX: 900, pivotY: 203.06, halfLength: 84, thickness: 12 },
    crystal: { x: 900, y: 176, radius: 27 },
    balance: { supportHalfWidth: 10, fallDistance: 30, completionStability: 0.78 },
    maxReflections: 4,
    requiredReflections: 4,
    maxRayDistance: 1300,
    mirrors: [
      { id: "level-5-mirror-1", x: 193, y: 310, width: 84, height: 20, initialRotation: 0.15 },
      { id: "level-5-mirror-2", x: 373, y: 230, width: 84, height: 20, initialRotation: -0.35 },
      { id: "level-5-mirror-3", x: 553, y: 290, width: 84, height: 20, initialRotation: 0.4 },
      { id: "level-5-mirror-4", x: 718, y: 195, width: 84, height: 20, initialRotation: -0.4 },
    ],
    bridges: [
      {
        id: "level-5-stress-bridge",
        x: 470,
        y: 205,
        width: 15,
        height: 72,
        safeStart: 0.52,
        safeEnd: 0.98,
      },
    ],
    obstacles: [
      { id: "level-5-reef-shelf-west", x: 300, y: 390, width: 130, height: 86 },
      { id: "level-5-reef-spire", x: 510, y: 90, width: 52, height: 82 },
      { id: "level-5-reef-shelf-east", x: 675, y: 360, width: 132, height: 86 },
    ],
    tideBarriers: [
      {
        id: "level-5-tide-barrier-west",
        x: 650,
        y: 225,
        width: 26,
        height: 120,
        openDuration: 18000,
        warningDuration: 4000,
        growthDuration: 2500,
        activeDuration: 3500,
        retractionDuration: 2000,
      },
      {
        id: "level-5-tide-barrier-east",
        x: 832,
        y: 112,
        width: 26,
        height: 112,
        openDuration: 18000,
        warningDuration: 4000,
        growthDuration: 2500,
        activeDuration: 3500,
        retractionDuration: 2000,
      },
    ],
  }),
]);

export const LEVEL_COUNT = LEVEL_CONFIGS.length;

export function getLevelConfig(levelId) {
  if (!Number.isInteger(levelId)) {
    return null;
  }
  return LEVEL_CONFIGS.find((level) => level.id === levelId) ?? null;
}

export function getLevelSelectionBounds(index) {
  if (!Number.isInteger(index) || index < 0 || index >= LEVEL_COUNT) {
    throw new RangeError("Level selection index is outside the campaign.");
  }

  const columns = 3;
  const cardWidth = 264;
  const cardHeight = 126;
  const gapX = 20;
  const gapY = 18;
  const rowCount = Math.ceil(LEVEL_COUNT / columns);
  const totalHeight = rowCount * cardHeight + (rowCount - 1) * gapY;
  const startY = (600 - totalHeight) / 2 + 34;
  const row = Math.floor(index / columns);
  const column = index % columns;
  const itemsInRow = Math.min(columns, LEVEL_COUNT - row * columns);
  const rowStartX = (1000 - (itemsInRow * cardWidth + (itemsInRow - 1) * gapX)) / 2;

  return {
    x: rowStartX + column * (cardWidth + gapX),
    y: startY + row * (cardHeight + gapY),
    width: cardWidth,
    height: cardHeight,
  };
}
