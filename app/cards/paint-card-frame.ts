import { loadImage } from "@/app/cards/share-card";
import type { CardStyle } from "@/app/cards/share-card";

type Context = CanvasRenderingContext2D;
type Photo = ImageBitmap | HTMLImageElement;
export const WIDTH = 840;
export const PAD = 44;
export const CONTENT = WIDTH - PAD * 2;
export const FONT = '"SUIT Variable", -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", system-ui, sans-serif';

export const light = {
  paper: "#ffffff", ink: "#212124", muted: "#565b64", line: "#e5e5e8",
  chip: "#eaebee", surface: "#f7f8fa", tint: "#fff5f0",
};
const dark = {
  paper: "#1b1b1f", ink: "#fffdf9", muted: "#cccbd2", line: "#414146",
  chip: "#414146", surface: "#303035", tint: "#412d24",
};

export function palette(style: CardStyle) {
  if (style.frame === "album") {
    return style.dark
      ? { ...dark, muted: "#f1f1f4", line: "#ffffff45", surface: "#14141ace", tint: "#412d24ed" }
      : { ...light, muted: "#313640", line: "#20232c38", surface: "#ffffffc9", tint: "#fff5f0ed" };
  }
  return style.dark ? dark : light;
}

export function box(ctx: Context, x: number, y: number, w: number, h: number, radius: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Only decorative photos use a center crop. The entire product label must remain visible.
function photo(ctx: Context, image: Photo, x: number, y: number, w: number, h: number, radius: number, crop = false) {
  const scale = (crop ? Math.max : Math.min)(w / image.width, h / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(image, x + Math.round((w - width) / 2), y + Math.round((h - height) / 2), width, height);
  ctx.restore();
}

function foil(ctx: Context, w: number, h: number) {
  const gradient = ctx.createLinearGradient(0, 0, w, h);
  const colors = ["#ffab72", "#fff5be", "#ffc6ae", "#d3ceff", "#b1eae8", "#ffecbe", "#ffb37c"];
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

function sparkle(ctx: Context, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(0, 0, size, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

async function drawSticker(ctx: Context, sticker: CardStyle["sticker"]) {
  if (sticker === "none") return;
  ctx.save();
  ctx.translate(WIDTH - PAD - 40, 68);
  ctx.rotate(9 * Math.PI / 180);
  if (sticker === "rami") {
    const rami = await loadImage("/rami-chick.png");
    box(ctx, -41, -41, 82, 82, 41, "#fff");
    photo(ctx, rami, -38, -38, 76, 76, 38);
  } else if (sticker === "heart") {
    ctx.fillStyle = "#ff6758";
    ctx.fill(new Path2D("M0 32 C-70 -14 -21 -50 0 -20 C21 -50 70 -14 0 32"));
  } else {
    sparkle(ctx, -6, 2, 36, "#ffad19");
    sparkle(ctx, 24, -24, 14, "#ff6f0f");
  }
  ctx.restore();
}

export async function drawPaper(ctx: Context, style: CardStyle, photoTop: number, photoHeight: number) {
  const colors = palette(style);
  const height = ctx.canvas.height;
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, WIDTH, height);
  if (style.frame === "album") {
    photo(ctx, style.album[0], 0, 0, WIDTH, height, 0, true);
    // Keep the scenery clear around the product and soften it under the text.
    const end = photoTop + photoHeight + 24;
    const veil = ctx.createLinearGradient(0, 0, 0, end);
    const tone = style.dark ? "#10121a" : "#ffffff";
    veil.addColorStop(0, tone + "df");
    veil.addColorStop((photoTop - 36) / end, tone + "ac");
    veil.addColorStop((photoTop + 52) / end, tone + "12");
    veil.addColorStop((photoTop + photoHeight - 84) / end, tone + "08");
    veil.addColorStop(1, tone + "b5");
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, WIDTH, height);
  } else if (style.frame === "foil") {
    ctx.fillStyle = foil(ctx, WIDTH, height);
    ctx.fillRect(0, 0, WIDTH, height);
    box(ctx, 16, 16, WIDTH - 32, height - 32, 28, colors.paper);
  }
  ctx.save();
  ctx.translate(PAD + 22, 67);
  ctx.rotate(Math.PI / 4);
  box(ctx, -13, -24, 26, 48, 13, "#ff6f0f");
  ctx.fillStyle = colors.paper;
  ctx.fillRect(-14, -2, 28, 4);
  ctx.restore();
  ctx.fillStyle = colors.ink;
  ctx.font = "800 36px " + FONT;
  ctx.fillText("모약기록", PAD + 60, 67);
  if (style.sticker === "none") {
    ctx.font = "700 27px " + FONT;
    ctx.textAlign = "right";
    ctx.fillStyle = colors.muted;
    ctx.fillText("이게모약?", WIDTH - PAD, 67);
    ctx.textAlign = "left";
  } else {
    await drawSticker(ctx, style.sticker);
  }
}

// Four numbered exposures, with the original product in its own unfiltered panel.
export const STRIP_WIDTH = 252;
export const STRIP_HEIGHT = 812;
export function drawStrip(ctx: Context, photos: Photo[], y: number) {
  ctx.save();
  ctx.translate(PAD, y);
  box(ctx, 0, 0, STRIP_WIDTH, STRIP_HEIGHT, 4, "#0b0b0c");
  for (let i = 0; i < 4; i++) {
    const top = 16 + i * 189;
    photo(ctx, photos[i % photos.length], 14, top, 224, 178, 0, true);
    box(ctx, 14, top + 148, 38, 30, 0, "#0b0b0c");
    ctx.font = "bold 19px monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText("0" + (i + 1), 20, top + 164);
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 26px " + FONT;
  ctx.fillText("이게모약?", 16, STRIP_HEIGHT - 26);
  for (let i = 0; i < 4; i++) box(ctx, 174 + i * 17, STRIP_HEIGHT - 31, 10, 11, 2, "#ededec");
  ctx.restore();
}

export function drawProduct(ctx: Context, image: Photo, style: CardStyle, x: number, y: number, width: number, height: number) {
  const colors = palette(style);
  if (style.frame === "foil") {
    ctx.save();
    ctx.translate(x, y);
    box(ctx, 0, 0, width, height, 20, foil(ctx, width, height));
    sparkle(ctx, 54, 70, 26, "#fff");
    sparkle(ctx, width - 68, height - 74, 36, "#fff");
    sparkle(ctx, width - 46, height - 122, 12, "#fff");
    ctx.restore();
    photo(ctx, image, x + 16, y + 16, width - 32, height - 32, 14);
  } else {
    if (style.frame !== "album") box(ctx, x, y, width, height, 18, colors.surface);
    photo(ctx, image, x, y, width, height, 18);
  }
}
