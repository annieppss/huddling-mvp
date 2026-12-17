import { CHARACTERS, loadImage, STICKER_SHEET } from "@/app/cards/share-card";
import type { CardSide, CardStyle } from "@/app/cards/share-card";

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
  const colors = style.dark ? dark : light;
  return style.large ? { ...colors, muted: style.dark ? "#ededf2" : "#363940" } : colors;
}

export function box(ctx: Context, x: number, y: number, w: number, h: number, radius: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Product labels must always fit in full.
function photo(ctx: Context, image: Photo, x: number, y: number, w: number, h: number, radius: number) {
  const scale = Math.min(w / image.width, h / image.height);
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

// Render in the caption margin, never over the product label.
export async function drawSticker(ctx: Context, style: CardStyle, x: number, y: number) {
  const { sticker, stickerPhoto } = style;
  if (sticker === "none") return;
  if (sticker === "custom") {
    if (!stickerPhoto) throw new Error("Missing sticker photo");
    const scale = 172 * style.stickerSize / 100 / Math.max(stickerPhoto.width, stickerPhoto.height);
    const w = Math.max(1, Math.round(stickerPhoto.width * scale));
    const h = Math.max(1, Math.round(stickerPhoto.height * scale));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(6 * Math.PI / 180);
    ctx.shadowColor = "#15172138";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    box(ctx, -Math.round(w / 2) - 7, -Math.round(h / 2) - 7, w + 14, h + 14, 12, "#fff");
    ctx.shadowColor = "transparent";
    photo(ctx, stickerPhoto, -Math.round(w / 2), -Math.round(h / 2), w, h, 6);
    ctx.restore();
    return;
  }
  const artwork = await loadImage(STICKER_SHEET);
  const tile = artwork.naturalWidth / 2;
  const height = sticker === "together" ? 158 : 184;
  for (const part of CHARACTERS[sticker]) {
    const side = Math.round(part.size * height / 100);
    ctx.drawImage(artwork, tile * part.cell, 0, tile, artwork.naturalHeight,
      x + Math.round((part.x - 75) * height / 100), y + Math.round((part.y - 50) * height / 100), side, side);
  }
}

export function drawPaper(ctx: Context, style: CardStyle, side: CardSide | "single") {
  const colors = palette(style);
  const h = ctx.canvas.height;
  box(ctx, 0, 0, WIDTH, h, 0, colors.paper);
  if (style.frame === "foil") {
    box(ctx, 0, 0, WIDTH, h, 0, foil(ctx, WIDTH, h));
    box(ctx, 16, 16, WIDTH - 32, h - 32, 28, colors.paper);
  }
  if (style.frame === "polaroid" && side === "front") return;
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
  ctx.save();
  ctx.font = "700 27px " + FONT;
  ctx.textAlign = "right";
  ctx.fillStyle = colors.muted;
  ctx.fillText("이게모약?", WIDTH - PAD, 67);
  ctx.restore();
}

export function drawProduct(ctx: Context, image: Photo, style: CardStyle, top: number, height: number) {
  const colors = palette(style);
  const film = style.frame === "polaroid";
  const collection = style.frame === "foil";
  const pad = collection ? 22 : film ? 0 : 12;
  ctx.save();
  ctx.translate(PAD, top);
  if (collection) {
    box(ctx, 0, 0, CONTENT, height, 20, foil(ctx, CONTENT, height));
    sparkle(ctx, 54, 70, 26, "#fff");
    sparkle(ctx, CONTENT - 68, height - 74, 36, "#fff");
    sparkle(ctx, CONTENT - 46, height - 122, 12, "#fff");
  } else if (film) {
    const paper = ctx.createLinearGradient(0, 0, CONTENT, height);
    paper.addColorStop(0, style.dark ? "#37343a" : "#f2eee7");
    paper.addColorStop(1, style.dark ? "#28272a" : "#e6e1d8");
    box(ctx, 0, 0, CONTENT, height, 0, paper);
  } else {
    box(ctx, 0, 0, CONTENT, height, 18, colors.surface);
  }
  const w = Math.round((CONTENT - 2 * pad) * style.photoSize / 100);
  const h = Math.round((height - 2 * pad) * style.photoSize / 100);
  photo(ctx, image, Math.round((CONTENT - w) / 2), Math.round((height - h) / 2), w, h, film ? 0 : 10);
  ctx.restore();
}
