import { getCardDisplayFields, getCardNotice } from "@/app/cards/card-display";
import type { MedicineCard } from "@/app/cards/card.store";

const WIDTH = 840;
const PADDING = 44;
const CONTENT_WIDTH = WIDTH - PADDING * 2;
const PHOTO_TOP = 104;
const PHOTO_HEIGHT = 290;
const FIELD_FONT_SIZE = 28;
const NOTICE_FONT_SIZE = 25;
const LABEL_FONT_SIZE = 23;
const FIELD_LINE_HEIGHT = Math.round((FIELD_FONT_SIZE * 130) / 100);
const NOTICE_LINE_HEIGHT = Math.round((NOTICE_FONT_SIZE * 140) / 100);
const LABEL_HEIGHT = Math.round((LABEL_FONT_SIZE * 140) / 100);
const FIELD_GAP = 22;
const FONT_FAMILY = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard Variable", system-ui, sans-serif';
const FIELD_FONT = `${FIELD_FONT_SIZE}px ${FONT_FAMILY}`;
const LABEL_FONT = `bold ${LABEL_FONT_SIZE}px ${FONT_FAMILY}`;
const NOTICE_FONT = `600 ${NOTICE_FONT_SIZE}px ${FONT_FAMILY}`;
const BACKGROUND_COLOR = "#ffffff";
const TEXT_COLOR = "#212124";
const MUTED_COLOR = "#646a73";
const BRAND_COLOR = "#c94d00";
const BRAND_INK_COLOR = "#c24400";
const TINT_COLOR = "#fff5f0";
const LINE_COLOR = "#eaebee";
const CHIP_COLOR = "#eaebee";
const PHOTO_BACKGROUND_COLOR = "#f7f8fa";
const CHIP_VALUES = ["미확인", "모름"];

async function loadFonts(text: string) {
  try {
    await Promise.all([
      document.fonts.load(FIELD_FONT, text),
      document.fonts.load(LABEL_FONT, text),
      document.fonts.load(NOTICE_FONT, text),
    ]);
  } catch {
    // 글꼴을 못 불러오면 시스템 글꼴로 그려요.
  }
}

function fillRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  stroke?: string,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = 2;
    context.stroke();
  }
}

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

  const displayFields = getCardDisplayFields(card);
  const noticeTexts = [getCardNotice(card.category), "분류는 작성자가 확인한 내용"];
  await loadFonts(
    [
      "뭐약기록",
      ...displayFields.flatMap(({ label, value }) => [label, value]),
      ...noticeTexts,
    ].join(""),
  );

  context.font = FIELD_FONT;
  const fields = displayFields.map(({ label, value }) => ({
    label,
    lines: wrapLines(context, value, CONTENT_WIDTH),
    isChip: CHIP_VALUES.includes(value),
  }));

  context.font = NOTICE_FONT;
  const notices = noticeTexts.flatMap((notice) =>
    wrapLines(context, notice, CONTENT_WIDTH - 40),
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

  context.fillStyle = BACKGROUND_COLOR;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textBaseline = "top";
  context.fillStyle = BRAND_INK_COLOR;
  context.font = `bold 40px ${FONT_FAMILY}`;
  context.fillText("뭐약기록", PADDING, 30);
  context.fillStyle = BRAND_COLOR;
  context.fillRect(PADDING, 84, CONTENT_WIDTH, 3);

  const photo = await createImageBitmap(card.photo);
  try {
    const scale = Math.min(CONTENT_WIDTH / photo.width, PHOTO_HEIGHT / photo.height);
    const photoWidth = Math.max(1, Math.round(photo.width * scale));
    const photoHeight = Math.max(1, Math.round(photo.height * scale));
    const photoLeft = Math.round((WIDTH - photoWidth) / 2);
    const photoTop = PHOTO_TOP + Math.round((PHOTO_HEIGHT - photoHeight) / 2);
    fillRoundRect(context, PADDING, PHOTO_TOP, CONTENT_WIDTH, PHOTO_HEIGHT, 16, PHOTO_BACKGROUND_COLOR, LINE_COLOR);
    context.save();
    context.beginPath();
    context.roundRect(PADDING, PHOTO_TOP, CONTENT_WIDTH, PHOTO_HEIGHT, 16);
    context.clip();
    context.drawImage(photo, photoLeft, photoTop, photoWidth, photoHeight);
    context.restore();
  } finally {
    photo.close();
  }

  let y = fieldsTop;
  for (const { label, lines, isChip } of fields) {
    context.fillStyle = MUTED_COLOR;
    context.font = LABEL_FONT;
    context.fillText(label, PADDING, y);
    y += LABEL_HEIGHT;
    context.font = FIELD_FONT;
    if (isChip) {
      const chipWidth = Math.ceil(context.measureText(lines[0]).width) + 32;
      fillRoundRect(context, PADDING, y, chipWidth, FIELD_LINE_HEIGHT, FIELD_LINE_HEIGHT / 2, CHIP_COLOR);
      context.fillStyle = MUTED_COLOR;
      context.fillText(lines[0], PADDING + 16, y);
      y += FIELD_LINE_HEIGHT;
    } else {
      context.fillStyle = TEXT_COLOR;
      for (const line of lines) {
        context.fillText(line, PADDING, y);
        y += FIELD_LINE_HEIGHT;
      }
    }
    y += FIELD_GAP;
  }

  fillRoundRect(context, PADDING, noticeTop, CONTENT_WIDTH, noticeHeight, 16, TINT_COLOR, BRAND_COLOR);
  context.fillStyle = TEXT_COLOR;
  context.font = NOTICE_FONT;
  notices.forEach((line, index) => {
    context.fillText(line, PADDING + 20, noticeTop + 20 + index * NOTICE_LINE_HEIGHT);
  });

  return encodePng(canvas);
}
