export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to initialize the 2D canvas context.");
    }
  }

  clear() {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  render() {
    this.clear();
    this.drawBackground();
  }

  drawBackground() {
    const { width, height } = this.canvas;
    const context = this.context;

    context.save();

    const waterGradient = context.createLinearGradient(0, 0, 0, height);
    waterGradient.addColorStop(0, "#041a32");
    waterGradient.addColorStop(0.52, "#073b52");
    waterGradient.addColorStop(1, "#031b30");
    context.fillStyle = waterGradient;
    context.fillRect(0, 0, width, height);

    const lightBeams = [
      [[90, 0], [190, 0], [420, 510], [330, 510]],
      [[420, 0], [500, 0], [610, 500], [540, 500]],
      [[800, 0], [900, 0], [720, 510], [640, 510]],
    ];

    for (const points of lightBeams) {
      const beamGradient = context.createLinearGradient(0, 0, 0, height);
      beamGradient.addColorStop(0, "rgba(102, 222, 231, 0.12)");
      beamGradient.addColorStop(0.75, "rgba(76, 195, 216, 0.035)");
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

    context.beginPath();
    context.moveTo(0, 540);
    context.bezierCurveTo(180, 500, 290, 565, 470, 535);
    context.bezierCurveTo(670, 500, 810, 565, width, 520);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    const seabedGradient = context.createLinearGradient(0, 510, 0, height);
    seabedGradient.addColorStop(0, "#073b46");
    seabedGradient.addColorStop(1, "#031522");
    context.fillStyle = seabedGradient;
    context.fill();

    const glows = [
      { x: 145, y: 330, radius: 34, color: "77, 255, 219" },
      { x: 320, y: 455, radius: 24, color: "76, 215, 255" },
      { x: 525, y: 290, radius: 30, color: "130, 255, 226" },
      { x: 735, y: 420, radius: 38, color: "70, 220, 255" },
      { x: 875, y: 285, radius: 26, color: "131, 255, 219" },
    ];

    for (const glow of glows) {
      const glowGradient = context.createRadialGradient(
        glow.x,
        glow.y,
        0,
        glow.x,
        glow.y,
        glow.radius,
      );
      glowGradient.addColorStop(0, `rgba(${glow.color}, 0.24)`);
      glowGradient.addColorStop(1, `rgba(${glow.color}, 0)`);
      context.fillStyle = glowGradient;
      context.beginPath();
      context.arc(glow.x, glow.y, glow.radius, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = `rgba(${glow.color}, 0.72)`;
      context.beginPath();
      context.arc(glow.x, glow.y, 2.5, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }
}
