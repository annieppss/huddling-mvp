import { getCardDisplayFields, getCardNotice } from "@/app/cards/card-display";
import { getCardExportEvidence } from "@/app/cards/card.types";
import type { MedicineCard } from "@/app/cards/card.types";
import {
  box, drawPaper, drawProduct, paintCard, palette, photoTop, stickerTile, CONTENT, FONT, PAD, PHOTO_HEIGHT, WIDTH,
} from "@/app/cards/paint-card-frame";
import { DEFAULT_STYLE } from "@/app/cards/share-card";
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

export async function createCardPng(card: MedicineCard, style: CardStyle = DEFAULT_STYLE, example = false) {
  if (!getCardExportEvidence(card)) throw new Error("Not ready to export");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  const ctx = context;

  const colors = palette(style);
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

  const top = photoTop(style);
  const bodyTop = top + PHOTO_HEIGHT + 26;
  const title = value(name.value, CONTENT, large ? 80 : 52, 800);
  const gap = large ? 32 : 24;
  const rows = [purpose, instructions].map(field => ({
    label: block(field.label, CONTENT, large ? 44 : 30, 700),
    content: value(field.value, CONTENT, large ? 72 : 40, large ? 700 : 600),
  }));
  const message = style.message.trim()
    ? block(style.message.trim(), CONTENT - 48, large ? 58 : 36, 700) : null;
  const bodyEnd = bodyTop + title.height + rows.reduce(
    (total, row) => total + gap + row.label.height + row.content.height, 0,
  );
  const detailsTop = bodyEnd + gap + (message ? message.height + gap + 40 : 0);

  // Let the same fields reflow when the type is too large for three columns.
  const column = Math.floor(CONTENT / 3);
  const labelWidth = 204;
  const meta = details.map(field => {
    const label = block(field.label, large ? labelWidth : column - 8, large ? 42 : 28, 600);
    const content = value(field.value, large ? CONTENT - labelWidth : column - 8, large ? 52 : 32, 700);
    return { label, content, height: Math.max(label.height, content.height) };
  });
  const metaHeight = large
    ? meta.reduce((total, row) => total + row.height + 16, 32)
    : Math.max(...meta.map(row => row.label.height + 6 + row.content.height)) + 44;
  const warningTop = detailsTop + metaHeight + 26;
  const warning = block(notice.join("\n"), CONTENT - 48, large ? 42 : 30, 600, 150);
  canvas.width = WIDTH;
  canvas.height = warningTop + warning.height + 48 + (style.frame === "pouch" ? 76 : PAD);
  ctx.textBaseline = "middle";
  drawPaper(ctx, style, example);
  const product = await createImageBitmap(card.photo);
  try {
    drawProduct(ctx, product, style, top, PHOTO_HEIGHT);
  } finally {
    product.close();
  }

  title.paint(PAD, bodyTop);
  let y = bodyTop + title.height;
  for (const row of rows) {
    y += gap;
    row.label.paint(PAD, y, colors.muted);
    y += row.label.height;
    row.content.paint(PAD, y);
    y += row.content.height;
  }
  if (message) {
    box(ctx, PAD, bodyEnd + gap, CONTENT, message.height + 40, 18, colors.surface);
    message.paint(PAD + 24, bodyEnd + gap + 20);
  }
  for (const top of [detailsTop, detailsTop + metaHeight]) box(ctx, PAD, top, CONTENT, 2, 0, colors.line);
  y = detailsTop + 24;
  meta.forEach((row, i) => {
    if (!large) {
      const left = PAD + i * column;
      row.label.paint(left, detailsTop + 22, colors.muted);
      row.content.paint(left, detailsTop + 28 + row.label.height);
    } else {
      row.label.paint(PAD, y + Math.round((row.height - row.label.height) / 2), colors.muted);
      row.content.paint(PAD + labelWidth, y + Math.round((row.height - row.content.height) / 2));
      y += row.height + 16;
    }
  });
  box(ctx, PAD, warningTop, CONTENT, warning.height + 48, 20, colors.tint);
  warning.paint(PAD + 24, warningTop + 24);
  const art = { paper: canvas, sticker: await stickerTile(style), top };
  const output = art.sticker ? document.createElement("canvas") : canvas;
  if (art.sticker) paintCard(output, art, style.position);
  return { png: await encodePng(output), art };
}
