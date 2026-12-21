import type { OcrResultItem } from "@paddleocr/paddleocr-js";

// Paddle can omit Vietnamese tone-marked vowels (e.g. "Công dng").
// Treat these fragments as a language hint only, never as a replacement.
export function needsVietnamese(page: OcrResultItem[]) {
  return page.some(({ text }) =>
    /[đơưăạ-ỹ]|c[oô]ng\s+d[uụ]?ng|ch[iỉ]?\s+[dđ][iị]?nh|t[eê]n\s+s[aả]?n\s+ph[aẩ]?m|t[aá]c\s+d[uụ]?ng|\bhsd\b/iu.test(text)
  );
}

// Paddle's default alphabet has no Thai. Try the local Thai reader on
// ambiguous pages, but never replace a good reading with unconfirmed text.
export function needsThai(page: OcrResultItem[]) {
  if (page.some(({ text }) => /\p{Script=Thai}/u.test(text))) return true;
  return !page.some(({ text, score }) => score >= 0.88 &&
    /[가-힣ぁ-ヿ一-龥]{3}|(?:product name|purpose|directions|nom du|mode d['’]|bienfaits?|anwendung|produktname|hand\s*cream|hand\s*(?:&|and)\s*nail|mains\s*(?:&|et)\s*ongles|repairing\s*cream|dry\s*hands|mains\s*sèches|ingr[eé]dients|công dụng|tên sản phẩm|cách dùng)/iu.test(text));
}

async function canvasFor(file: Blob) {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1.25, 1280 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    image.close();
  }
}

export async function readLanguagePack(language: "tha" | "vie", pages: OcrResultItem[][], photos: Blob[], signal: AbortSignal) {
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  if (signal.aborted) return;
  const worker = await createWorker(language, OEM.LSTM_ONLY, {
    workerPath: "/ocr-runtime/worker.min.js",
    workerBlobURL: false,
    corePath: "/ocr-runtime/vie-core.wasm.js",
    langPath: "/ocr-models",
    gzip: false,
    cacheMethod: "none",
  });
  // The optional model may have finished loading after the scan deadline.
  if (signal.aborted) return worker.terminate();
  const stop = () => { void worker.terminate(); };
  signal.addEventListener("abort", stop, { once: true });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    for (const [index, page] of pages.entries()) {
      if (!(language === "tha" ? needsThai(page) : needsVietnamese(page))) continue;
      const image = await canvasFor(photos[index]);
      if (signal.aborted) return;
      const { data } = await worker.recognize(image, {}, { blocks: true });
      if (signal.aborted) return;
      const items: OcrResultItem[] = [];
      for (const block of data.blocks ?? []) {
        for (const paragraph of block.paragraphs) {
          for (const line of paragraph.lines) {
            const { x0, x1, y0, y1 } = line.bbox;
            items.push({
              poly: [[x0,y0], [x1,y0], [x1,y1], [x0,y1]],
              text: line.text.normalize("NFC").trim(),
              score: line.confidence / 100,
            });
          }
        }
      }
      // Only prefer a second reading if it recovered actual label text.
      const heading = language === "tha"
        ? /ชื่อผลิตภัณฑ์|ชื่อสินค้า|ชื่อยา|สรรพคุณ|ประโยชน์|คุณสมบัติ|ข้อบ่งใช้|วิธี(?:การ)?ใช้|วิธีรับประทาน/u
        : /công\s+dụng|chỉ\s+định|tác\s+dụng|tên\s+(?:sản\s+phẩm|thuốc)|cách\s+dùng|hạn\s+sử\s+dụng/iu;
      if (items.some(({ text, score }) => score >= 0.9 && heading.test(text))) {
        pages[index] = items;
      }
    }
  } finally {
    signal.removeEventListener("abort", stop);
    if (!signal.aborted) stop();
  }
}
