function freezeLevel(level) {
  return Object.freeze({
    ...level,
    source: Object.freeze({ ...level.source }),
    beam: Object.freeze({ ...level.beam }),
    crystal: Object.freeze({ ...level.crystal }),
    balance: Object.freeze({ ...level.balance }),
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
    description: "Learn to guide a beam through mirrors and an opening tide gate.",
    objective: "Aim both mirrors, then illuminate the crystal at 65% stability.",
    difficulty: "Gentle",
    source: { x: 92, y: 300, radius: 17 },
    beam: { pivotX: 900, pivotY: 218.62, halfLength: 95, thickness: 12 },
    crystal: { x: 900, y: 190, radius: 29 },
    balance: { supportHalfWidth: 12.18, fallDistance: 29, completionStability: 0.65 },
    maxReflections: 4,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-1-mirror-1", x: 340, y: 290, width: 84, height: 20, initialRotation: 0.42 },
      { id: "level-1-mirror-2", x: 610, y: 180, width: 84, height: 20, initialRotation: 0.15 },
    ],
    obstacles: [
      { id: "level-1-reef-shelf-west", x: 420, y: 350, width: 110, height: 85 },
      { id: "level-1-reef-shelf-east", x: 710, y: 205, width: 100, height: 80 },
    ],
    tideBarriers: [
      {
        id: "level-1-tide-barrier",
        x: 832,
        y: 125,
        width: 28,
        height: 115,
        openDuration: 10000,
        warningDuration: 4000,
        growthDuration: 2500,
        activeDuration: 3500,
        retractionDuration: 2000,
      },
    ],
  }),
  freezeLevel({
    id: 2,
    name: "Hidden Fractures",
    description: "Thread the beam between reef shelves to reveal a fracture crystal.",
    objective: "Route the light through both mirrors and around the shelves.",
    difficulty: "Steady",
    source: { x: 80, y: 270, radius: 16 },
    beam: { pivotX: 870, pivotY: 207.06, halfLength: 90, thickness: 12 },
    crystal: { x: 870, y: 180, radius: 27 },
    balance: { supportHalfWidth: 12, fallDistance: 30, completionStability: 0.65 },
    maxReflections: 4,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-2-mirror-1", x: 260, y: 260, width: 84, height: 20, initialRotation: 0.2 },
      { id: "level-2-mirror-2", x: 560, y: 170, width: 84, height: 20, initialRotation: -0.3 },
    ],
    obstacles: [
      { id: "level-2-reef-shelf-west", x: 390, y: 345, width: 130, height: 100 },
      { id: "level-2-reef-shelf-east", x: 690, y: 225, width: 115, height: 85 },
      { id: "level-2-reef-spire", x: 430, y: 110, width: 52, height: 80 },
    ],
    tideBarriers: [],
  }),
  freezeLevel({
    id: 3,
    name: "The Fragile Core",
    description: "Balance the heavier core while threading a three-mirror route.",
    objective: "Illuminate the core and keep stability above 80%.",
    difficulty: "Challenging",
    source: { x: 92, y: 320, radius: 17 },
    beam: { pivotX: 880, pivotY: 225.5, halfLength: 86, thickness: 12 },
    crystal: { x: 880, y: 200, radius: 25 },
    balance: { supportHalfWidth: 10, fallDistance: 26, completionStability: 0.8 },
    maxReflections: 4,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-3-mirror-1", x: 260, y: 310, width: 84, height: 20, initialRotation: 0.35 },
      { id: "level-3-mirror-2", x: 480, y: 250, width: 84, height: 20, initialRotation: 0.35 },
      { id: "level-3-mirror-3", x: 700, y: 165, width: 84, height: 20, initialRotation: -0.2 },
    ],
    obstacles: [
      { id: "level-3-reef-shelf-west", x: 390, y: 365, width: 115, height: 90 },
      { id: "level-3-reef-shelf-center", x: 585, y: 325, width: 105, height: 100 },
      { id: "level-3-reef-shelf-east", x: 810, y: 275, width: 95, height: 90 },
      { id: "level-3-reef-spire", x: 610, y: 95, width: 45, height: 78 },
    ],
    tideBarriers: [],
  }),
  freezeLevel({
    id: 4,
    name: "The Calcifying Tide",
    description: "Prepare a three-mirror route and time it between two rising gates.",
    objective: "Light the crystal during a clear tide window; stability must reach 70%.",
    difficulty: "Tidal",
    source: { x: 85, y: 285, radius: 16 },
    beam: { pivotX: 885, pivotY: 212.84, halfLength: 88, thickness: 12 },
    crystal: { x: 885, y: 185, radius: 28 },
    balance: { supportHalfWidth: 11, fallDistance: 29, completionStability: 0.7 },
    maxReflections: 4,
    maxRayDistance: 1200,
    mirrors: [
      { id: "level-4-mirror-1", x: 218, y: 275, width: 84, height: 20, initialRotation: 0.4 },
      { id: "level-4-mirror-2", x: 428, y: 205, width: 84, height: 20, initialRotation: -0.25 },
      { id: "level-4-mirror-3", x: 643, y: 140, width: 84, height: 20, initialRotation: 0.3 },
    ],
    obstacles: [
      { id: "level-4-reef-shelf-west", x: 320, y: 370, width: 130, height: 92 },
      { id: "level-4-reef-shelf-east", x: 550, y: 305, width: 130, height: 100 },
    ],
    tideBarriers: [
      {
        id: "level-4-tide-barrier-west",
        x: 370,
        y: 220,
        width: 26,
        height: 105,
        openDuration: 12000,
        warningDuration: 4000,
        growthDuration: 2500,
        activeDuration: 3500,
        retractionDuration: 2000,
      },
      {
        id: "level-4-tide-barrier-east",
        x: 785,
        y: 120,
        width: 26,
        height: 110,
        openDuration: 12000,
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
    description: "Chain four reflections through a narrow corridor and twin tide gates.",
    objective: "Complete the four-mirror route and hold the crystal above 75% stability.",
    difficulty: "Expert",
    source: { x: 82, y: 320, radius: 17 },
    beam: { pivotX: 900, pivotY: 197.06, halfLength: 84, thickness: 12 },
    crystal: { x: 900, y: 170, radius: 27 },
    balance: { supportHalfWidth: 9, fallDistance: 28, completionStability: 0.75 },
    maxReflections: 4,
    maxRayDistance: 1300,
    mirrors: [
      { id: "level-5-mirror-1", x: 208, y: 310, width: 84, height: 20, initialRotation: 0.15 },
      { id: "level-5-mirror-2", x: 388, y: 210, width: 84, height: 20, initialRotation: -0.35 },
      { id: "level-5-mirror-3", x: 568, y: 290, width: 84, height: 20, initialRotation: 0.4 },
      { id: "level-5-mirror-4", x: 738, y: 190, width: 84, height: 20, initialRotation: -0.2 },
    ],
    obstacles: [
      { id: "level-5-reef-shelf-west", x: 300, y: 370, width: 130, height: 90 },
      { id: "level-5-reef-spire", x: 490, y: 105, width: 52, height: 85 },
      { id: "level-5-reef-shelf-east", x: 670, y: 350, width: 132, height: 90 },
    ],
    tideBarriers: [
      {
        id: "level-5-tide-barrier-west",
        x: 660,
        y: 205,
        width: 26,
        height: 120,
        openDuration: 14000,
        warningDuration: 4000,
        growthDuration: 2500,
        activeDuration: 3500,
        retractionDuration: 2000,
      },
      {
        id: "level-5-tide-barrier-east",
        x: 842,
        y: 112,
        width: 26,
        height: 112,
        openDuration: 14000,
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
