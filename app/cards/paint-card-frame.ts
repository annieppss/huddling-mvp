import { loadImage, STICKER_CROPS, usesBackground } from "@/app/cards/share-card";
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
  if (usesBackground(style.frame)) {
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

async function drawSticker(ctx: Context, sticker: CardStyle["sticker"]) {
  if (sticker === "none") return;
  const image = await loadImage("/rami-chick.png");
  const { x, y, size } = STICKER_CROPS[sticker];
  ctx.save();
  ctx.translate(WIDTH - PAD - 41, 63);
  box(ctx, -41, -41, 82, 82, 41, "#fff");
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.clip();
  const ratio = image.naturalWidth / size;
  ctx.drawImage(image, -x * ratio, -y * ratio, 96 * ratio, 96 * ratio, -38, -38, 76, 76);
  ctx.restore();
}

function drawBackground(ctx: Context, image: HTMLImageElement, style: CardStyle, top: number, bottom: number) {
  const { position, zoom, effect } = style.background;
  const height = ctx.canvas.height;
  // Overscan keeps transparent blur edges outside the card.
  const bleed = 24;
  const w = WIDTH + bleed * 2;
  const h = height + bleed * 2;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * zoom / 100;
  const sw = w / scale;
  const sh = h / scale;
  const left = (image.naturalWidth - sw) / 2;
  const y = (image.naturalHeight - sh) * position / 100;
  ctx.save();
  if (effect !== "dim" && typeof ctx.filter !== "string") {
    // Older mobile canvases can soften the scenery by downsampling first.
    const small = document.createElement("canvas");
    small.width = Math.ceil(w / 16);
    small.height = Math.ceil(h / 16);
    const buffer = small.getContext("2d");
    if (!buffer) throw new Error("Canvas is unavailable");
    buffer.imageSmoothingQuality = "high";
    buffer.drawImage(image, left, y, sw, sh, 0, 0, small.width, small.height);
    ctx.drawImage(small, -bleed, -bleed, w, h);
  } else {
    if (effect !== "dim") ctx.filter = "blur(6px)";
    ctx.drawImage(image, left, y, sw, sh, -bleed, -bleed, w, h);
  }
  ctx.restore();

  // Keep a minimum backing under text even in blur-only mode.
  const tone = style.dark ? "#10131b" : "#ffffff";
  const shade = effect !== "blur";
  const veil = ctx.createLinearGradient(0, 0, 0, height);
  veil.addColorStop(0, tone + (shade ? "e6" : "bc"));
  veil.addColorStop((top - 40) / height, tone + (shade ? "d4" : "b0"));
  veil.addColorStop((top + 52) / height, tone + (shade ? "59" : "14"));
  veil.addColorStop((bottom - 84) / height, tone + (shade ? "47" : "08"));
  veil.addColorStop(bottom / height, tone + (shade ? "e0" : "ae"));
  veil.addColorStop(1, tone + (shade ? "ed" : "bf"));
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, WIDTH, height);
}

function drawFilm(ctx: Context, style: CardStyle) {
  const { paper, ink } = palette(style);
  const height = ctx.canvas.height;
  ctx.save();
  ctx.lineWidth = 16;
  ctx.strokeStyle = paper;
  ctx.strokeRect(8, 8, WIDTH - 16, height - 16);
  const mid = height - 52;
  for (let i = 0; i < 9; i++) {
    const offset = PAD + i * 29;
    box(ctx, offset, mid - 8, 16, 16, 3, ink);
    box(ctx, WIDTH - offset - 16, mid - 8, 16, 16, 3, ink);
  }
  ctx.font = "800 28px " + FONT;
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.fillText("이게모약?", WIDTH / 2, mid);
  ctx.restore();
}

export async function drawPaper(ctx: Context, style: CardStyle, photoTop: number, photoHeight: number) {
  const colors = palette(style);
  const height = ctx.canvas.height;
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, WIDTH, height);
  if (usesBackground(style.frame) && style.photo) {
    drawBackground(ctx, style.photo, style, photoTop, photoTop + photoHeight);
    if (style.frame === "strip") drawFilm(ctx, style);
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
  } else if (style.frame === "strip") {
    // Keep the four registration marks clear of the actual product.
    photo(ctx, image, x + 12, y + 12, width - 24, height - 24, 0);
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.line;
    ctx.strokeRect(x, y, width, height);
    for (const dx of [0, width - 46]) {
      for (const dy of [0, height - 46]) {
        const left = x + dx;
        const top = y + dy;
        box(ctx, left, top + (dy ? 41 : 0), 46, 5, 0, colors.ink);
        box(ctx, left + (dx ? 41 : 0), top, 5, 46, 0, colors.ink);
      }
    }
    ctx.restore();
  } else {
    if (style.frame !== "album") box(ctx, x, y, width, height, 18, colors.surface);
    photo(ctx, image, x, y, width, height, 18);
  }
}
