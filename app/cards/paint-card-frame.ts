import { CHARACTERS, loadImage, STICKER_SHEET } from "@/app/cards/share-card";
import type { CardStyle, StickerPosition } from "@/app/cards/share-card";

type Context = CanvasRenderingContext2D;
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
function photo(ctx: Context, image: ImageBitmap, x: number, y: number, w: number, h: number, radius: number) {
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

// Leave a little padding for the duo's outstretched wings.
const TILE = 228;
export const PHOTO_HEIGHT = 394;
export const photoTop = (style: CardStyle) => style.frame === "pouch" ? 152 : 118;

export async function stickerTile(style: CardStyle) {
  if (style.sticker === "none") return;
  const tile = document.createElement("canvas");
  tile.width = tile.height = TILE;
  const context = tile.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  await drawSticker(context, style, TILE / 2, TILE / 2);
  return tile;
}

export type Artwork = {
  paper: HTMLCanvasElement;
  sticker?: HTMLCanvasElement;
  top: number;
};

// Keep the sticker inside the photo area so it cannot hide instructions or notices.
export function stickerBounds(art: Artwork, position: StickerPosition) {
  const rangeX = CONTENT - TILE;
  const rangeY = PHOTO_HEIGHT - TILE;
  return {
    left: PAD + Math.round(rangeX * position.x / 100),
    top: art.top + Math.round(rangeY * position.y / 100),
    size: TILE, rangeX, rangeY,
  };
}

// The live drag and the encoded PNG both use this composition.
export function paintCard(canvas: HTMLCanvasElement, art: Artwork, position: StickerPosition) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  if (canvas.width !== WIDTH) canvas.width = WIDTH;
  if (canvas.height !== art.paper.height) canvas.height = art.paper.height;
  ctx.clearRect(0, 0, WIDTH, canvas.height);
  ctx.drawImage(art.paper, 0, 0);
  if (!art.sticker) return;
  const { left, top } = stickerBounds(art, position);
  ctx.save();
  ctx.translate(left + (position.flipped ? TILE : 0), top);
  if (position.flipped) ctx.scale(-1, 1);
  ctx.drawImage(art.sticker, 0, 0);
  ctx.restore();
}

async function drawSticker(ctx: Context, style: CardStyle, x: number, y: number) {
  const { sticker } = style;
  if (sticker === "none") return;
  const artwork = await loadImage(STICKER_SHEET);
  const tile = artwork.naturalWidth / 2;
  const height = sticker === "together" ? 148 : 192;
  for (const part of CHARACTERS[sticker]) {
    const side = Math.round(part.size * height / 100);
    ctx.drawImage(artwork, tile * part.cell, 0, tile, artwork.naturalHeight,
      x + Math.round((part.x - 75) * height / 100), y + Math.round((part.y - 50) * height / 100), side, side);
  }
}

// Translucent film, serrated cuts and ribbed heat seals. No printed patient data.
function pouch(ctx: Context, height: number, dark: boolean) {
  const base = dark ? "#202528e8" : "#f9faf6d9";
  const shadow = dark ? "#00000038" : "#57646729";
  const shine = dark ? "#ffffff45" : "#ffffffcb";
  const cut = new Path2D();
  for (let x = 0; x < WIDTH; x += 14) {
    cut.lineTo(x, 9);
    cut.lineTo(x + 7, 2);
  }
  cut.lineTo(WIDTH, 9);
  for (let x = WIDTH; x > 0; x -= 14) {
    cut.lineTo(x, height - 9);
    cut.lineTo(x - 7, height - 2);
  }
  cut.lineTo(0, height - 9);
  cut.closePath();
  ctx.save();
  ctx.clip(cut);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, height);
  const film = ctx.createLinearGradient(0, 0, WIDTH, height);
  const tints = dark ? ["#77858444", "#ffffff04", "#9ca59414"] : ["#b2c0b965", "#ffffff6b", "#fbdec248"];
  tints.forEach((color, i) => film.addColorStop(i / 2, color));
  ctx.fillStyle = film;
  ctx.fillRect(0, 0, WIDTH, height);
  for (const end of [false, true]) {
    ctx.save();
    if (end) {
      ctx.translate(WIDTH, height);
      ctx.rotate(Math.PI);
    }
    // A narrow pressed seam and shifting specular creases on both long edges.
    const seam = ctx.createLinearGradient(0, 0, 34, 0);
    [shadow, shine, shadow, "#ffffff00", shine, "#ffffff00"]
      .forEach((color, i) => seam.addColorStop(i / 5, color));
    ctx.fillStyle = seam;
    ctx.fillRect(0, 0, 34, height);
    for (let y = 42; y < height - 50; y += 116) {
      const offset = Math.round(Math.cos(y) * 12);
      const fold = ctx.createLinearGradient(14, y, 50, y + 10);
      ["#ffffff00", shadow, shine, "#ffffff00"]
        .forEach((color, i) => fold.addColorStop(i / 3, color));
      ctx.fillStyle = fold;
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.quadraticCurveTo(56 + offset, y + 42, 18, y + 132);
      ctx.quadraticCurveTo(32, y + 74, 16, y);
      ctx.fill();
    }
    const seal = ctx.createLinearGradient(0, 0, 0, 48);
    [shine, "#ffffff00", shadow, shine, "#ffffff00"].forEach((color, i) => seal.addColorStop(i / 4, color));
    ctx.fillStyle = seal;
    ctx.fillRect(0, 0, WIDTH, 48);
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 36, WIDTH, 2);
    for (let x = 0; x < WIDTH; x += 6) {
      ctx.fillStyle = shadow;
      ctx.fillRect(x, 6, 1, 26);
      ctx.fillStyle = shine;
      ctx.fillRect(x + 1, 6, 2, 26);
    }
    ctx.restore();
  }
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = dark ? "#b3b9b6" : "#717976";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, 142);
  ctx.lineTo(WIDTH - PAD, 142);
  ctx.stroke();
  ctx.restore();
}

export function drawPaper(ctx: Context, style: CardStyle, example = false) {
  const colors = palette(style);
  const h = ctx.canvas.height;
  const packet = style.frame === "pouch";
  if (packet) pouch(ctx, h, style.dark);
  else box(ctx, 0, 0, WIDTH, h, 0, colors.paper);
  if (style.frame === "foil") {
    box(ctx, 0, 0, WIDTH, h, 0, foil(ctx, WIDTH, h));
    box(ctx, 16, 16, WIDTH - 32, h - 32, 28, colors.paper);
  }
  ctx.save();
  if (packet) ctx.translate(0, 24);
  ctx.save();
  ctx.translate(PAD + 22, 67);
  ctx.rotate(Math.PI / 4);
  box(ctx, -13, -24, 26, 48, 13, packet ? colors.ink : "#ff6f0f");
  ctx.fillStyle = colors.paper;
  ctx.fillRect(-14, -2, 28, 4);
  ctx.restore();
  ctx.fillStyle = colors.ink;
  ctx.font = "800 36px " + FONT;
  ctx.fillText(example ? "예시 모약기록" : "모약기록", PAD + 60, 67);
  ctx.font = "700 27px " + FONT;
  ctx.textAlign = "right";
  ctx.fillStyle = colors.muted;
  ctx.fillText("이게모약?", WIDTH - PAD, 67);
  ctx.restore();
}

export function drawProduct(ctx: Context, image: ImageBitmap, style: CardStyle, top: number, height: number) {
  const colors = palette(style);
  const film = style.frame === "pouch";
  const collection = style.frame === "foil";
  const pad = collection ? 22 : film ? 0 : 12;
  ctx.save();
  ctx.translate(PAD, top);
  if (collection) {
    box(ctx, 0, 0, CONTENT, height, 20, foil(ctx, CONTENT, height));
    sparkle(ctx, 54, 70, 26, "#fff");
    sparkle(ctx, CONTENT - 68, height - 74, 36, "#fff");
    sparkle(ctx, CONTENT - 46, height - 122, 12, "#fff");
  } else if (!film) {
    box(ctx, 0, 0, CONTENT, height, 18, colors.surface);
  }
  const w = Math.round((CONTENT - 2 * pad) * style.photoSize / 100);
  const h = Math.round((height - 2 * pad) * style.photoSize / 100);
  photo(ctx, image, Math.round((CONTENT - w) / 2), Math.round((height - h) / 2), w, h, film ? 0 : 10);
  if (film) {
    const sheen = ctx.createLinearGradient(0, 0, CONTENT, height);
    ["#ffffff00", "#ffffff2a", "#ffffff00", "#ffffff00", "#ffffff10", "#ffffff00"]
      .forEach((color, i) => sheen.addColorStop(i / 5, color));
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, CONTENT, height);
  }
  ctx.restore();
}
