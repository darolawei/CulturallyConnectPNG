import type { ProvinceStory, StoryLandscape } from "@/data/province-stories";

const WIDTH = 840;
const HEIGHT = 430;
const lands: Record<StoryLandscape, [string, string, string, string]> = {
  highlands: ["#e6aa79", "#f7dba7", "#718665", "#304d3d"],
  river: ["#c6b38a", "#f2d9ae", "#638676", "#315b51"],
  coast: ["#72a8ae", "#f5d8a2", "#64949a", "#42635b"],
  islands: ["#71698b", "#edb690", "#849894", "#345a60"],
  town: ["#8c9b99", "#f1cd9a", "#999269", "#52654e"],
};

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function shape(ctx: CanvasRenderingContext2D, color: string, ...points: number[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.closePath();
  ctx.fill();
}

function line(ctx: CanvasRenderingContext2D, color: string, width: number, ...points: number[]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.stroke();
}

function scenery(ctx: CanvasRenderingContext2D, landscape: StoryLandscape, time: number) {
  const [blue, cream, mid, dark] = lands[landscape];
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, blue);
  sky.addColorStop(0.64, cream);
  sky.addColorStop(1, "#e0a880");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  oval(ctx, 655, 90, 56, 56, "#ffecc2");
  oval(ctx, 655, 90, 72, 72, "#ffecc242");
  for (let i = 0; i < 3; i++) {
    const x = 100 + i * 235 + Math.sin(time * 0.45 + i) * 20;
    oval(ctx, x, 105 + i * 16, 63, 9, "#fff3d065");
    oval(ctx, x + 45, 98 + i * 16, 48, 8, "#fff3d058");
  }

  if (landscape === "highlands") {
    shape(ctx, "#9b8c76", 0, 239, 105, 142, 185, 193, 295, 103, 405, 206, 569, 123, 718, 203, 840, 160, 840, 300, 0, 300);
    shape(ctx, mid, 0, 227, 88, 192, 249, 263, 422, 189, 584, 243, 735, 187, 840, 224, 840, 354, 0, 354);
    oval(ctx, 210, 365, 365, 124, dark);
    oval(ctx, 760, 399, 340, 159, "#497358");
  } else if (landscape === "town") {
    oval(ctx, 240, 320, 300, 110, mid);
    oval(ctx, 695, 310, 320, 111, mid);
    for (const [x, y, size] of [[40, 247, 71], [135, 263, 63], [640, 250, 90], [755, 266, 57]] as const) {
      ctx.fillStyle = "#ac785c";
      ctx.fillRect(x, y, size, 66);
      shape(ctx, "#694645", x - 10, y + 4, x + size - 1, y - 34, x + size + 14, y + 4);
      ctx.fillStyle = "#f4d5a0";
      ctx.fillRect(x + 13, y + 21, 22, 23);
    }
    oval(ctx, 420, 407, 520, 110, dark);
    oval(ctx, 497, 465, 460, 102, "#b5936b");
  } else {
    oval(ctx, 138, 289, 186, landscape === "river" ? 105 : 77, mid);
    oval(ctx, 729, 283, 207, 104, mid);
    ctx.fillStyle = landscape === "river" ? "#6b9a91" : "#52909a";
    ctx.fillRect(0, 268, WIDTH, 162);
    for (let i = 0; i < 13; i++) {
      const x = (i * 109) % 811 + Math.sin(time + i) * 13;
      const y = 277 + (i % 6) * 17;
      line(ctx, "#e5dfb981", 2, x, y, x + 35 + i * 2, y);
    }
    oval(ctx, 420, 501, 600, 177, dark);
    oval(ctx, 492, 494, 465, 151, landscape === "river" ? "#b39c75" : "#d1aa78");
  }

  for (const x of [36, 95, 750, 806]) {
    const y = 417 - Math.abs(421 - x) * 0.055;
    const sway = Math.sin(time * 1.6 + x) * 7;
    line(ctx, "#264939", 3, x, y + 20, x + sway, y - 21);
    oval(ctx, x + sway - 8, y - 11, 10, 4, "#557c52");
    oval(ctx, x + sway + 8, y - 24, 10, 4, "#83a368");
  }
}

function figure(ctx: CanvasRenderingContext2D, x: number, base: number, scale: number, direction: number,
  story: ProvinceStory, second: boolean, time: number, reaching: boolean) {
  const [primary, trim, ornament] = story.colors;
  const skin = second ? "#87523f" : "#A7684C";
  const shade = second ? "#663d32" : "#824b39";
  const fabric = second ? trim : primary;
  const edging = second ? primary : trim;
  const swing = Math.sin(time * 4) * 4;
  ctx.save();
  ctx.translate(x, base + Math.sin(time * 3) * 2);
  ctx.scale(direction * scale, scale);
  oval(ctx, 0, 3, 38, 7, "#29231e52");
  line(ctx, shade, 12, -13, -64, -15 - swing, -31, -16, -7);
  line(ctx, skin, 12, 13, -64, 16 + swing, -31, 18, -7);
  oval(ctx, -12, -4, 15, 5.5, shade);
  oval(ctx, 23, -4, 15, 5.5, skin);
  line(ctx, shade, 11, -26, -134, -42, -105, -34, -81);
  line(ctx, skin, 11, 25, -134, 42, -115 + swing, reaching ? 72 : 45, reaching ? -92 + swing : -95);
  oval(ctx, reaching ? 72 : 46, reaching ? -92 + swing : -95, 6, 7, skin);

  const wide = story.garment === "blouse" ? 37 : 29;
  shape(ctx, fabric, -wide, -137, -13, -151, 14, -151, wide, -137, 23, -96, -22, -96);
  shape(ctx, story.garment === "layered" ? ornament : fabric, -24, -103, 24, -103, 33, -47, -34, -47);
  shape(ctx, edging, -24, -103, 24, -103, 24, -94, -24, -94);
  if (story.garment === "woven" || story.garment === "layered") {
    for (let i = -28; i <= 28; i += 7) line(ctx, i % 2 ? edging : fabric, 2, i * 0.75, -91, i, -47);
  } else {
    line(ctx, edging, 4, -29, -58, 30, -58);
    if (story.garment === "blouse") {
      for (const dx of [-15, 0, 15]) {
        oval(ctx, dx, -124, 3, 5, edging);
        oval(ctx, dx + 4, -116, 2, 2, ornament);
      }
    } else {
      line(ctx, edging, 6, -13, -141, 21, -102);
    }
  }

  ctx.fillStyle = skin;
  ctx.fillRect(-8, -159, 16, 16);
  oval(ctx, -4, -185, 25, 29, "#332624");
  oval(ctx, 2, -176, 20, 25, skin);
  oval(ctx, 20, -178, 5, 8, shade);
  oval(ctx, 9, -179, 2, 2, "#392821");
  line(ctx, "#623d34", 1.4, 7, -164, 15, -166);
  if (story.adornment === "fan" || story.adornment === "leaves") {
    for (let i = -2; i < 3; i++) {
      ctx.save();
      ctx.translate(-5, -197);
      ctx.rotate(i * 0.34);
      oval(ctx, 0, -19 - (2 - Math.abs(i)) * 5, 5, 23, i % 2 ? edging : ornament);
      ctx.restore();
    }
    line(ctx, edging, 5, -23, -194, 15, -198);
  } else if (story.adornment === "flowers") {
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;
      oval(ctx, -15 + Math.cos(angle) * 7, -198 + Math.sin(angle) * 7, 4, 4, ornament);
    }
    oval(ctx, -15, -198, 3, 3, trim);
  } else if (story.adornment === "beads") {
    for (let i = -3; i <= 3; i++) oval(ctx, i * 4, -136 - i * i * 0.5, 2.6, 2.6, ornament);
  } else {
    line(ctx, ornament, 5, -22, -192, 15, -195);
  }
  ctx.restore();
}

function keepsake(ctx: CanvasRenderingContext2D, prop: ProvinceStory["prop"], x: number, y: number, time: number) {
  ctx.save();
  ctx.translate(x, y);
  switch (prop) {
    case "canoe":
      oval(ctx, 0, 8, 97, 7, "#2f594e80");
      shape(ctx, "#764534", -94, -21, -63, -12, 66, -12, 94, -23, 71, 3, -70, 3);
      line(ctx, "#d39855", 3, -68, -4, 72, -4);
      line(ctx, "#c78f52", 4, -39, -10, 25, -45);
      break;
    case "drum":
      shape(ctx, "#8c573c", -17, -45, 17, -45, 10, -20, 20, -1, -19, -1, -10, -20);
      oval(ctx, 0, -45, 18, 5, "#f2c78a");
      line(ctx, "#e6a75b", 2, -13, -40, 12, -6);
      line(ctx, "#e6a75b", 2, 13, -40, -12, -6);
      break;
    case "basket":
      shape(ctx, "#b47b46", -28, -32, 28, -32, 21, 0, -21, 0);
      for (let i = -18; i < 20; i += 7) line(ctx, "#e1af68", 2, i, -30, i - 4, -2);
      line(ctx, "#e1af68", 3, -26, -22, 27, -22);
      break;
    case "cloth":
      shape(ctx, "#bb6549", -31, -33, 33, -29, 24, 0, -38, -4);
      line(ctx, "#efd5a7", 4, -29, -23, 29, -17);
      line(ctx, "#efd5a7", 3, -32, -11, 25, -6);
      break;
    case "vessel":
      oval(ctx, 0, -13, 24, 17, "#ae674d");
      oval(ctx, 0, -29, 14, 5, "#5a382d");
      line(ctx, "#e5b477", 2, -17, -17, -6, -13, 4, -18, 15, -14);
      break;
    case "seedling":
      oval(ctx, 0, 0, 30, 6, "#7b6248");
      line(ctx, "#497950", 4, 0, 0, Math.sin(time * 2) * 3, -38);
      oval(ctx, -10, -25, 13, 5, "#709254");
      oval(ctx, 10, -36, 12, 4, "#91b068");
      break;
    case "book":
      shape(ctx, "#eee2bb", -32, -27, 0, -19, 30, -28, 29, -7, 0, 0, -33, -8);
      line(ctx, "#a67c5d", 2, 0, -19, 0, 0);
      line(ctx, "#bd9b76", 2, -24, -21, -7, -16);
      line(ctx, "#bd9b76", 2, 9, -17, 24, -21);
      break;
  }
  ctx.restore();
}

export function paintProvinceStory(ctx: CanvasRenderingContext2D, story: ProvinceStory, beat: number, time: number) {
  scenery(ctx, story.landscape, time);
  const approach = Math.min(12, time * 4);
  const space = beat === 0 ? 0 : 28 + approach;
  figure(ctx, 302 + space, 362, 0.96, 1, story, false, time, beat === 1);
  figure(ctx, 538 - space, 365, 0.87, -1, story, true, time + 0.6, beat === 1);
  keepsake(ctx, story.prop, 420, beat === 1 ? 302 + Math.sin(time * 2) * 4 : 358, time);
}
