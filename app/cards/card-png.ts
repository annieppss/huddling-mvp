import { getCardDisplayFields, getCardNotice } from "@/app/cards/card-display";
import type { MedicineCard } from "@/app/cards/card.store";

const WIDTH = 840;
const PADDING = 44;
const CONTENT_WIDTH = WIDTH - PADDING * 2;
const PHOTO_TOP = 104;
const PHOTO_HEIGHT = 290;
const FIELD_LINE_HEIGHT = 36;
const NOTICE_LINE_HEIGHT = 34;
const FIELD_GAP = 22;
const LABEL_HEIGHT = 32;
const FONT_FAMILY = "system-ui, sans-serif";
const FIELD_FONT = `28px ${FONT_FAMILY}`;
const NOTICE_FONT = `25px ${FONT_FAMILY}`;
const TEXT_COLOR = "#17212f";
const MUTED_COLOR = "#445368";

function wrapLines(context: CanvasRenderingContext2D, text: string, width: number) {
  const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
  const lines: string[] = [];

  for (const paragraph of text.split(/\r\n?|\n/)) {
    let line = "";

    for (const { segment } of segmenter.segment(paragraph)) {
      if (line && context.measureText(line + segment).width > width) {
        lines.push(line);
        line = "";
      }
      line += segment;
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

export async function createCardPng(card: MedicineCard) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");

  context.font = FIELD_FONT;
  const fields = getCardDisplayFields(card).map(({ label, value }) => ({
    label,
    lines: wrapLines(context, value, CONTENT_WIDTH),
  }));

  context.font = NOTICE_FONT;
  const notices = [getCardNotice(card.category), "분류는 작성자가 확인한 내용"].flatMap(
    (notice) => wrapLines(context, notice, CONTENT_WIDTH - 40),
  );
  const noticeHeight = notices.length * NOTICE_LINE_HEIGHT + 40;
  const fieldsTop = PHOTO_TOP + PHOTO_HEIGHT + 30;
  const fieldsHeight = fields.reduce(
    (height, field) => height + LABEL_HEIGHT + field.lines.length * FIELD_LINE_HEIGHT + FIELD_GAP,
    0,
  );
  const noticeTop = fieldsTop + fieldsHeight;

  canvas.width = WIDTH;
  canvas.height = noticeTop + noticeHeight + PADDING;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textBaseline = "top";
  context.fillStyle = TEXT_COLOR;
  context.font = `bold 40px ${FONT_FAMILY}`;
  context.fillText("약 설명 카드", PADDING, 36);

  const photo = await createImageBitmap(card.photo);
  try {
    const scale = Math.min(CONTENT_WIDTH / photo.width, PHOTO_HEIGHT / photo.height);
    const photoWidth = photo.width * scale;
    const photoHeight = photo.height * scale;
    context.fillStyle = "#f4f6f8";
    context.fillRect(PADDING, PHOTO_TOP, CONTENT_WIDTH, PHOTO_HEIGHT);
    context.drawImage(photo, (WIDTH - photoWidth) / 2, PHOTO_TOP + (PHOTO_HEIGHT - photoHeight) / 2, photoWidth, photoHeight);
  } finally {
    photo.close();
  }

  let y = fieldsTop;
  for (const { label, lines } of fields) {
    context.fillStyle = MUTED_COLOR;
    context.font = `bold 23px ${FONT_FAMILY}`;
    context.fillText(label, PADDING, y);
    y += LABEL_HEIGHT;
    context.fillStyle = TEXT_COLOR;
    context.font = FIELD_FONT;
    for (const line of lines) {
      context.fillText(line, PADDING, y);
      y += FIELD_LINE_HEIGHT;
    }
    y += FIELD_GAP;
  }

  context.fillStyle = "#edf1f5";
  context.fillRect(PADDING, noticeTop, CONTENT_WIDTH, noticeHeight);
  context.fillStyle = TEXT_COLOR;
  context.font = NOTICE_FONT;
  notices.forEach((line, index) => {
    context.fillText(line, PADDING + 20, noticeTop + 20 + index * NOTICE_LINE_HEIGHT);
  });

  return encodePng(canvas);
}
