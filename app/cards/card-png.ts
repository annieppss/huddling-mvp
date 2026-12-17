import { getCardDisplayFields, getCardNotice } from "@/app/cards/card-display";
import { getCardExportEvidence } from "@/app/cards/card.types";
import type { MedicineCard } from "@/app/cards/card.types";
import {
  box, drawPaper, drawProduct, drawSticker, palette, CONTENT, FONT, PAD, WIDTH,
} from "@/app/cards/paint-card-frame";
import { DEFAULT_STYLE } from "@/app/cards/share-card";
import type { CardSide, CardStyle } from "@/app/cards/share-card";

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

// The direct download remains a single page. The editor renders a matched front and back.
export async function createCardPng(
  card: MedicineCard, style: CardStyle = DEFAULT_STYLE, side: CardSide | "single" = "single",
) {
  if (!getCardExportEvidence(card)) throw new Error("Not ready to export");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  const ctx = context;

  const colors = palette(style);
  const single = side === "single";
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

  function begin(height: number) {
    canvas.width = WIDTH;
    canvas.height = height;
    ctx.textBaseline = "middle";
    drawPaper(ctx, style, side);
  }

  async function product(top: number, height: number) {
    const photo = await createImageBitmap(card.photo);
    try {
      drawProduct(ctx, photo, style, top, height);
    } finally {
      photo.close();
    }
  }

  if (side === "front") {
    const film = style.frame === "polaroid";
    const photoTop = film ? PAD : 126;
    const photoHeight = film ? CONTENT : 638;
    const captionTop = photoTop + photoHeight;
    const sticker = style.sticker !== "none";
    const title = value(name.value, CONTENT - (sticker ? 248 : 0), large ? 80 : 58, 800);
    const message = style.message.trim()
      ? block(style.message.trim(), CONTENT, large ? 56 : 36, 600, 145) : null;
    const captionHeight = Math.max(sticker ? 224 : 168, title.height + 64);
    const messageTop = captionTop + captionHeight;
    // Either side can be saved on its own. Keep the source and both notices on each file.
    const footer = block(notice.join("\n") + "  ·  출처 " + card.source,
      CONTENT - 48, large ? 34 : 28, 600, 150);
    const footerTop = messageTop + (message ? message.height + 40 : 0);
    begin(footerTop + footer.height + 36 + PAD);
    await product(photoTop, photoHeight);
    title.paint(PAD, captionTop + Math.round((captionHeight - title.height) / 2));
    await drawSticker(ctx, style, WIDTH - PAD - 112, captionTop + Math.round(captionHeight / 2));
    if (message) {
      box(ctx, PAD, messageTop - 12, CONTENT, 2, 0, colors.line);
      message.paint(PAD, messageTop + 10);
    }
    box(ctx, PAD, footerTop, CONTENT, footer.height + 36, 20, colors.tint);
    footer.paint(PAD + 24, footerTop + 18);
    return encodePng(canvas);
  }

  const title = value(name.value, CONTENT, large ? 78 : single ? 48 : 56, 800);
  const rows = [purpose, instructions].map(field => ({
    label: block(field.label, CONTENT, large ? 42 : single ? 28 : 32, 700),
    content: value(field.value, CONTENT, large ? 66 : single ? 36 : 44, large ? 700 : 600),
  }));
  const bodyTop = single ? 440 : 138;
  const gap = single ? 24 : 36;
  const detailsTop = bodyTop + title.height + rows.reduce(
    (height, row) => height + gap + row.label.height + row.content.height, 0,
  ) + gap;

  // Stack metadata on the back to give long sources a full-width reading line.
  const column = Math.floor(CONTENT / 3);
  const labelWidth = large ? 204 : 162;
  const meta = details.map(field => {
    const label = block(field.label, single ? column - 8 : labelWidth, large ? 40 : single ? 26 : 32, 600);
    const content = value(field.value, single ? column - 8 : CONTENT - labelWidth, large ? 50 : single ? 31 : 38, 700);
    return { label, content, height: Math.max(label.height, content.height) };
  });
  const metaHeight = single
    ? Math.max(...meta.map(row => row.label.height + 6 + row.content.height)) + 44
    : meta.reduce((total, row) => total + row.height + 16, 32);
  const warningTop = detailsTop + metaHeight + 30;
  const warning = block(notice.join("\n"), CONTENT - 48, large ? 40 : single ? 28 : 31, 600, 150);
  begin(warningTop + warning.height + 48 + PAD);
  if (single) await product(126, 290);

  title.paint(PAD, bodyTop);
  let y = bodyTop + title.height;
  for (const row of rows) {
    y += gap;
    row.label.paint(PAD, y, colors.muted);
    y += row.label.height;
    row.content.paint(PAD, y);
    y += row.content.height;
  }
  for (const top of [detailsTop, detailsTop + metaHeight]) box(ctx, PAD, top, CONTENT, 2, 0, colors.line);
  y = detailsTop + 24;
  meta.forEach((row, i) => {
    if (single) {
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
  return encodePng(canvas);
}
