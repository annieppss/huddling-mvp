import { getCardDisplayFields, getCardNotice } from "@/app/cards/card-display";
import { getCardExportEvidence } from "@/app/cards/card.types";
import type { MedicineCard } from "@/app/cards/card.types";
import {
  box, drawPaper, drawProduct, drawStrip, palette, CONTENT, FONT, PAD, STRIP_HEIGHT, STRIP_WIDTH, WIDTH,
} from "@/app/cards/paint-card-frame";
import { DEFAULT_STYLE, needsPhoto } from "@/app/cards/share-card";
import type { CardStyle } from "@/app/cards/share-card";

function wrapLines(context: CanvasRenderingContext2D, text: string, width: number) {
  const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
  const lines: string[] = [];

  for (const paragraph of text.split(/\r\n?|\n/)) {
    let line = "";

    for (const token of paragraph.match(/\S+\s*|\s+/g) ?? []) {
      if (line && context.measureText(line + token).width > width) {
        lines.push(line);
        line = "";
      }
      if (context.measureText(token).width <= width) {
        line += token;
        continue;
      }
      // Long words and emoji must also fit without splitting a grapheme.
      for (const { segment } of segmenter.segment(token)) {
        if (line && context.measureText(line + segment).width > width) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }

    lines.push(line);
  }

  return lines;
}

function encodePng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG encoding failed"));
    }, "image/png");
  });
}


export async function createCardPng(card: MedicineCard, style: CardStyle = DEFAULT_STYLE) {
  if (!getCardExportEvidence(card) || needsPhoto(style)) throw new Error("Not ready to export");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  const ctx = context;

  const colors = palette(style);
  const strip = style.frame === "strip";
  const x = strip ? PAD + STRIP_WIDTH + 28 : PAD;
  const width = WIDTH - PAD - x;
  const photoTop = 126;
  const [name, purpose, instructions, ...details] = getCardDisplayFields(card);
  const notice = [getCardNotice(card.category), "분류는 작성자가 확인한 내용"];
  const large = style.large;
  if (large) notice[0] = notice[0].replace("이며 ", "이며\n");
  try {
    await document.fonts.load("600 34px " + FONT, "모약기록");
  } catch {
    // System fonts are also used on screen when SUIT is unavailable.
  }

  // Measure all text at its final size before allocating the canvas.
  function block(text: string, max: number, size: number, weight = 600, leading = 140) {
    const font = weight + " " + size + "px " + FONT;
    ctx.font = font;
    const lines = wrapLines(ctx, text, max);
    const step = Math.round(size * leading / 100);
    return {
      height: step * lines.length,
      paint(left: number, top: number, color = colors.ink) {
        ctx.font = font;
        ctx.fillStyle = color;
        lines.forEach((line, i) => ctx.fillText(line, left, top + i * step + Math.round(step / 2)));
      },
    };
  }

  function value(text: string, max: number, size: number, weight = 600) {
    const chip = text === "모름" || text === "미확인";
    const words = block(text, max - (chip ? 32 : 0), size, weight, large ? 155 : 140);
    const chipWidth = chip ? Math.ceil(ctx.measureText(text).width) + 32 : 0;
    return {
      height: words.height,
      paint(left: number, top: number) {
        if (chip) box(ctx, left, top, chipWidth, words.height, Math.round(words.height / 2), colors.chip);
        words.paint(left + (chip ? 16 : 0), top);
      },
    };
  }

  const title = value(name.value, width, large ? 60 : 48, 800);
  const rows = [purpose, instructions].map(field => ({
    label: block(field.label, width, large ? 36 : 28),
    content: value(field.value, width, large ? 48 : 36),
  }));
  const bodyHeight = title.height + rows.reduce((h, row) => h + 24 + row.label.height + row.content.height, 0);
  const photoHeight = strip ? Math.max(290, STRIP_HEIGHT - bodyHeight - 24) : style.frame === "album" ? 350 : 290;
  const bodyTop = photoTop + photoHeight + 24;
  const bodyEnd = Math.max(bodyTop + bodyHeight, strip ? photoTop + STRIP_HEIGHT : 0);
  const message = style.message.trim() ? block(style.message.trim(), CONTENT - 96, large ? 44 : 34, 700, 150) : null;
  const messageTop = bodyEnd + 28;
  const detailsTop = messageTop + (message ? message.height + 64 : 0);
  const column = Math.floor(CONTENT / 3);
  const meta = details.map(field => ({
    label: block(field.label, column - 8, large ? 34 : 26),
    content: value(field.value, column - 8, large ? 40 : 31, 700),
  }));
  const metaHeight = Math.max(...meta.map(row => row.label.height + 6 + row.content.height)) + 44;
  const warningTop = detailsTop + metaHeight + 26;
  const warning = block(notice.join("\n"), CONTENT - 48, large ? 36 : 28, 600, 150);

  canvas.width = WIDTH;
  canvas.height = warningTop + warning.height + 48 + PAD;
  ctx.textBaseline = "middle";
  await drawPaper(ctx, style, photoTop, photoHeight);
  if (strip) drawStrip(ctx, style.strip, photoTop);
  const photo = await createImageBitmap(card.photo);
  try {
    drawProduct(ctx, photo, style, x, photoTop, width, photoHeight);
  } finally {
    photo.close();
  }

  title.paint(x, bodyTop);
  let y = bodyTop + title.height;
  for (const row of rows) {
    y += 24;
    row.label.paint(x, y, colors.muted);
    y += row.label.height;
    row.content.paint(x, y);
    y += row.content.height;
  }
  if (message) {
    box(ctx, PAD, messageTop, CONTENT, message.height + 40, 20, colors.surface);
    ctx.font = "bold 64px Georgia, serif";
    ctx.fillStyle = colors.ink;
    ctx.fillText("“", PAD + 20, messageTop + 54);
    message.paint(PAD + 70, messageTop + 20);
  }
  for (const top of [detailsTop, detailsTop + metaHeight]) box(ctx, PAD, top, CONTENT, 2, 0, colors.line);
  meta.forEach((row, i) => {
    const left = PAD + i * column;
    row.label.paint(left, detailsTop + 22, colors.muted);
    row.content.paint(left, detailsTop + 28 + row.label.height);
  });
  box(ctx, PAD, warningTop, CONTENT, warning.height + 48, 20, colors.tint);
  warning.paint(PAD + 24, warningTop + 24);
  return encodePng(canvas);
}
