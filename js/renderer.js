const LIGHT_BEAMS = [
  [[80, 0], [175, 0], [405, 490], [320, 490]],
  [[405, 0], [485, 0], [590, 470], [525, 470]],
  [[810, 0], [900, 0], [700, 490], [620, 490]],
];

const AQUATIC_PLANTS = [
  { x: 34, baseY: 565, height: 190, scale: 1, phase: 0.3, color: "#177b82" },
  { x: 142, baseY: 558, height: 135, scale: 0.72, phase: 1.8, color: "#176c7c" },
  { x: 858, baseY: 558, height: 145, scale: 0.78, phase: 2.4, color: "#176c7c" },
  { x: 966, baseY: 567, height: 205, scale: 1.05, phase: 0.9, color: "#16747e" },
];

const GLOW_POINTS = [
  { x: 82, y: 440, radius: 54, color: "85, 246, 220", phase: 0.1 },
  { x: 210, y: 475, radius: 38, color: "174, 123, 255", phase: 1.7 },
  { x: 786, y: 470, radius: 42, color: "80, 218, 255", phase: 2.5 },
  { x: 916, y: 430, radius: 62, color: "178, 113, 255", phase: 0.8 },
];

const PARTICLES = Array.from({ length: 32 }, (_, index) => {
  const lane = index % 4;
  const x =
    lane === 0
      ? 24 + ((index * 39) % 178)
      : lane === 1
        ? 798 + ((index * 43) % 178)
        : 260 + ((index * (lane === 2 ? 61 : 47)) % 480);

  return {
    x,
    y: (index * 97 + 53) % 620,
    radius: 0.8 + (index % 3) * 0.4,
    speed: 5 + (index % 5) * 3,
    phase: index * 1.71,
    drift: 1.5 + (index % 4),
    color: ["#9af8ec", "#83dff5", "#c4a8ff"][index % 3],
  };
});

export class Renderer {
  #environmentLayer;
  #animationTime = 0;

  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to initialize the 2D canvas context.");
    }

    this.#environmentLayer = canvas.ownerDocument.createElement("canvas");
    this.#environmentLayer.width = canvas.width;
    this.#environmentLayer.height = canvas.height;

    const layerContext = this.#environmentLayer.getContext("2d");
    if (!layerContext) {
      throw new Error("Unable to initialize the reef background layer.");
    }

    this.#drawBackgroundLayer(layerContext);
    this.#drawMidgroundLayer(layerContext);
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Renderer delta time must be a non-negative number.");
    }

    this.#animationTime = (this.#animationTime + deltaTime / 1000) % 3600;
  }

  clear() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  render() {
    this.clear();
    this.drawBackground();
  }

  drawBackground() {
    const context = this.context;

    context.save();
    context.drawImage(this.#environmentLayer, 0, 0);
    this.#drawLightRays(context);
    this.#drawAquaticPlants(context);
    this.#drawGlowEffects(context);
    this.#drawForegroundLayer(context);
    this.#drawParticles(context);
    context.restore();
  }

  #drawBackgroundLayer(context) {
    const { width, height } = this.canvas;
    const waterGradient = context.createLinearGradient(0, 0, 0, height);
    waterGradient.addColorStop(0, "#04152f");
    waterGradient.addColorStop(0.42, "#063653");
    waterGradient.addColorStop(0.78, "#075064");
    waterGradient.addColorStop(1, "#041c32");
    context.fillStyle = waterGradient;
    context.fillRect(0, 0, width, height);

    const ambientGlow = context.createRadialGradient(510, 80, 8, 510, 220, 560);
    ambientGlow.addColorStop(0, "rgba(76, 195, 220, 0.13)");
    ambientGlow.addColorStop(1, "rgba(22, 89, 128, 0)");
    context.fillStyle = ambientGlow;
    context.fillRect(0, 0, width, height);

    context.fillStyle = "rgba(8, 38, 65, 0.64)";
    context.beginPath();
    context.moveTo(0, 470);
    context.bezierCurveTo(150, 425, 255, 474, 390, 448);
    context.bezierCurveTo(545, 420, 660, 478, 790, 442);
    context.bezierCurveTo(875, 420, 938, 442, width, 418);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    context.fillStyle = "rgba(12, 57, 78, 0.55)";
    context.beginPath();
    context.moveTo(0, 510);
    context.bezierCurveTo(110, 475, 220, 522, 330, 493);
    context.bezierCurveTo(430, 470, 560, 514, 675, 484);
    context.bezierCurveTo(810, 455, 910, 508, width, 472);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();
  }

  #drawMidgroundLayer(context) {
    const { width, height } = this.canvas;
    const seabedGradient = context.createLinearGradient(0, 500, 0, height);
    seabedGradient.addColorStop(0, "#0a424e");
    seabedGradient.addColorStop(1, "#031522");
    context.fillStyle = seabedGradient;
    context.beginPath();
    context.moveTo(0, 535);
    context.bezierCurveTo(170, 503, 285, 557, 450, 528);
    context.bezierCurveTo(620, 500, 782, 560, width, 520);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    this.#drawRock(context, -18, 580, 230, 120, "#174653", "#062331");
    this.#drawRock(context, 1018, 578, 245, 128, "#154450", "#061f2c");
    this.#drawRock(context, 505, 612, 300, 70, "#0b3442", "#031824");

    this.#drawCoral(context, 78, 548, 78, "#80539d", "#d9a0ff");
    this.#drawCoral(context, 190, 555, 54, "#267f88", "#85f2df");
    this.#drawCoral(context, 822, 552, 58, "#247987", "#7ce9e7");
    this.#drawCoral(context, 926, 544, 92, "#80539d", "#d49bff");

    this.#drawCrystalCluster(context, 235, 552, 0.82, "#66eadc", "#b69cff");
    this.#drawCrystalCluster(context, 776, 552, 0.9, "#79ddff", "#c79cff");
  }

  #drawRock(context, x, baseY, width, height, highlight, shadow) {
    const rockGradient = context.createLinearGradient(
      x,
      baseY - height,
      x,
      baseY,
    );
    rockGradient.addColorStop(0, highlight);
    rockGradient.addColorStop(1, shadow);

    context.fillStyle = rockGradient;
    context.beginPath();
    context.moveTo(x - width * 0.5, baseY);
    context.bezierCurveTo(
      x - width * 0.53,
      baseY - height * 0.44,
      x - width * 0.31,
      baseY - height * 0.95,
      x - width * 0.08,
      baseY - height * 0.84,
    );
    context.bezierCurveTo(
      x + width * 0.12,
      baseY - height * 1.08,
      x + width * 0.25,
      baseY - height * 0.68,
      x + width * 0.43,
      baseY - height * 0.72,
    );
    context.bezierCurveTo(
      x + width * 0.58,
      baseY - height * 0.45,
      x + width * 0.55,
      baseY - height * 0.19,
      x + width * 0.5,
      baseY,
    );
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(104, 194, 196, 0.14)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x - width * 0.32, baseY - height * 0.43);
    context.quadraticCurveTo(
      x - width * 0.08,
      baseY - height * 0.78,
      x + width * 0.12,
      baseY - height * 0.56,
    );
    context.stroke();
  }

  #drawCoral(context, x, baseY, scale, color, glowColor) {
    const branches = [
      [0, 0, -0.05, -0.3, 0.04, -0.68, 0, -1],
      [-0.01, -0.27, -0.24, -0.35, -0.31, -0.62, -0.35, -0.77],
      [0.02, -0.39, 0.25, -0.48, 0.3, -0.69, 0.31, -0.84],
      [-0.01, -0.59, -0.2, -0.69, -0.2, -0.85, -0.19, -0.96],
      [0, -0.72, 0.18, -0.8, 0.15, -0.96, 0.12, -1.06],
    ];

    context.save();
    context.lineCap = "round";
    context.strokeStyle = color;
    context.shadowColor = glowColor;
    context.shadowBlur = 9 * scale;

    for (let index = 0; index < branches.length; index += 1) {
      const [sx, sy, c1x, c1y, c2x, c2y, ex, ey] = branches[index];
      context.lineWidth = (index === 0 ? 6 : 3.5) * scale;
      context.beginPath();
      context.moveTo(x + sx * scale, baseY + sy * scale);
      context.bezierCurveTo(
        x + c1x * scale,
        baseY + c1y * scale,
        x + c2x * scale,
        baseY + c2y * scale,
        x + ex * scale,
        baseY + ey * scale,
      );
      context.stroke();

      context.fillStyle = glowColor;
      context.beginPath();
      context.arc(x + ex * scale, baseY + ey * scale, 2.2 * scale, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }

  #drawCrystalCluster(context, x, baseY, scale, cyan, violet) {
    const halo = context.createRadialGradient(
      x,
      baseY - 38 * scale,
      2,
      x,
      baseY - 38 * scale,
      78 * scale,
    );
    halo.addColorStop(0, "rgba(96, 224, 245, 0.2)");
    halo.addColorStop(1, "rgba(96, 224, 245, 0)");
    context.fillStyle = halo;
    context.beginPath();
    context.arc(x, baseY - 38 * scale, 78 * scale, 0, Math.PI * 2);
    context.fill();

    this.#drawCrystal(context, x - 14 * scale, baseY, 24 * scale, 62 * scale, cyan);
    this.#drawCrystal(context, x + 12 * scale, baseY, 20 * scale, 48 * scale, violet);
    this.#drawCrystal(context, x + 31 * scale, baseY, 13 * scale, 34 * scale, cyan);
  }

  #drawCrystal(context, x, baseY, width, height, color) {
    const crystalGradient = context.createLinearGradient(
      x - width / 2,
      baseY,
      x + width / 2,
      baseY - height,
    );
    crystalGradient.addColorStop(0, "rgba(75, 184, 218, 0.45)");
    crystalGradient.addColorStop(0.5, color);
    crystalGradient.addColorStop(1, "rgba(207, 240, 255, 0.82)");

    context.fillStyle = crystalGradient;
    context.strokeStyle = "rgba(193, 246, 255, 0.7)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x, baseY - height);
    context.lineTo(x + width * 0.48, baseY - height * 0.67);
    context.lineTo(x + width * 0.34, baseY);
    context.lineTo(x - width * 0.34, baseY);
    context.lineTo(x - width * 0.48, baseY - height * 0.67);
    context.closePath();
    context.fill();
    context.stroke();

    context.fillStyle = "rgba(224, 250, 255, 0.2)";
    context.beginPath();
    context.moveTo(x, baseY - height);
    context.lineTo(x, baseY);
    context.lineTo(x - width * 0.34, baseY);
    context.lineTo(x - width * 0.48, baseY - height * 0.67);
    context.closePath();
    context.fill();
  }

  #drawLightRays(context) {
    const intensity = 0.72 + Math.sin(this.#animationTime * 0.34) * 0.12;
    context.save();
    context.globalAlpha = intensity;

    for (const points of LIGHT_BEAMS) {
      const beamGradient = context.createLinearGradient(0, 0, 0, this.canvas.height);
      beamGradient.addColorStop(0, "rgba(120, 226, 239, 0.14)");
      beamGradient.addColorStop(0.72, "rgba(76, 195, 216, 0.035)");
      beamGradient.addColorStop(1, "rgba(76, 195, 216, 0)");
      context.fillStyle = beamGradient;
      context.beginPath();
      context.moveTo(points[0][0], points[0][1]);
      for (let index = 1; index < points.length; index += 1) {
        context.lineTo(points[index][0], points[index][1]);
      }
      context.closePath();
      context.fill();
    }

    context.restore();
  }

  #drawAquaticPlants(context) {
    for (const plant of AQUATIC_PLANTS) {
      const sway = Math.sin(this.#animationTime * 0.58 + plant.phase);
      const stemLean = sway * 9 * plant.scale;
      const topX = plant.x + stemLean;

      context.save();
      context.lineCap = "round";
      context.strokeStyle = plant.color;
      context.shadowColor = "#4ddac9";
      context.shadowBlur = 7;
      context.lineWidth = 5 * plant.scale;
      context.beginPath();
      context.moveTo(plant.x, plant.baseY);
      context.bezierCurveTo(
        plant.x + stemLean * 0.12,
        plant.baseY - plant.height * 0.38,
        plant.x + stemLean * 1.2,
        plant.baseY - plant.height * 0.72,
        topX,
        plant.baseY - plant.height,
      );
      context.stroke();

      for (let index = 0; index < 5; index += 1) {
        const progress = 0.2 + index * 0.145;
        const direction = index % 2 === 0 ? -1 : 1;
        const anchorX = plant.x + stemLean * progress * progress;
        const anchorY = plant.baseY - plant.height * progress;
        const leafLength = (18 + (index % 3) * 5) * plant.scale;
        const tipX = anchorX + direction * leafLength;
        const tipY = anchorY - leafLength * 0.72;

        context.fillStyle = index % 2 === 0 ? "#176d78" : "#1a7c7b";
        context.beginPath();
        context.moveTo(anchorX, anchorY);
        context.quadraticCurveTo(
          anchorX + direction * leafLength * 0.55,
          anchorY - leafLength * 0.15,
          tipX,
          tipY,
        );
        context.quadraticCurveTo(
          anchorX + direction * leafLength * 0.35,
          anchorY - leafLength * 0.42,
          anchorX,
          anchorY,
        );
        context.fill();

        context.strokeStyle = "rgba(112, 224, 202, 0.45)";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(anchorX, anchorY);
        context.lineTo(tipX, tipY);
        context.stroke();
      }

      context.restore();
    }
  }

  #drawGlowEffects(context) {
    for (const glow of GLOW_POINTS) {
      const pulse = 0.14 + (Math.sin(this.#animationTime * 0.8 + glow.phase) + 1) * 0.035;
      const gradient = context.createRadialGradient(
        glow.x,
        glow.y,
        0,
        glow.x,
        glow.y,
        glow.radius,
      );
      gradient.addColorStop(0, `rgba(${glow.color}, ${pulse})`);
      gradient.addColorStop(1, `rgba(${glow.color}, 0)`);
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(glow.x, glow.y, glow.radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  #drawForegroundLayer(context) {
    const { width, height } = this.canvas;
    context.fillStyle = "rgba(2, 17, 29, 0.55)";
    context.beginPath();
    context.moveTo(0, height);
    context.lineTo(0, 568);
    context.bezierCurveTo(76, 548, 132, 579, 218, 570);
    context.bezierCurveTo(305, 560, 346, 592, 425, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(width, height);
    context.lineTo(width, 565);
    context.bezierCurveTo(913, 547, 850, 583, 780, 572);
    context.bezierCurveTo(710, 560, 667, 588, 612, height);
    context.lineTo(width, height);
    context.closePath();
    context.fill();
  }

  #drawParticles(context) {
    const travelRange = this.canvas.height + 24;

    context.save();
    for (const particle of PARTICLES) {
      const progress =
        ((particle.y - this.#animationTime * particle.speed) % travelRange +
          travelRange) %
        travelRange;
      const x =
        particle.x +
        Math.sin(this.#animationTime * 0.45 + particle.phase) * particle.drift;
      const alpha =
        0.25 + (Math.sin(this.#animationTime * 1.1 + particle.phase) + 1) * 0.16;

      context.globalAlpha = alpha;
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(x, progress, particle.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
}
