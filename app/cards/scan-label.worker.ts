import { PaddleOCR } from "@paddleocr/paddleocr-js";
import type { OcrResultItem } from "@paddleocr/paddleocr-js";
import cv from "@techstark/opencv-js";
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import { retailCode } from "./product-code.mjs";

prepareZXingModule({ overrides: { locateFile: () => "/ocr-runtime/zxing_reader.wasm" } });

async function readCodes(image: ImageData) {
  const symbols = await readBarcodes(image, {
    formats: ["EAN13", "EAN8", "UPCA", "DataMatrix", "Code128"],
    tryRotate: true, tryHarder: true, maxNumberOfSymbols: 5,
  });
  return symbols.flatMap(({ format, text, symbologyIdentifier }) => {
    const code = retailCode(format, text, symbologyIdentifier);
    return code ? [code] : [];
  });
}

const det = "PP-OCRv6_small_det";
async function loadScanner(rec: string) {
  return PaddleOCR.create({
    textDetectionModelName: det,
    textDetectionModelAsset: { url: "/ocr-models/" + det + ".tar" },
    textRecognitionModelName: rec,
    textRecognitionModelAsset: { url: "/ocr-models/" + rec + ".tar" },
    textRecognitionBatchSize: 2,
    textDetLimitType: "max",
    textDetLimitSideLen: 1216,
    textDetBoxThresh: 0.45,
    textRecScoreThresh: 0.5,
    ortOptions: { backend: "wasm", numThreads: 1, wasmPaths: self.location.origin + "/ocr-runtime/" },
  });
}

type Model = Awaited<ReturnType<typeof loadScanner>>;

// Decode one photo at a time. Keep camera resolution out of the WASM heap.
async function recognize(model: Model, file: Blob, codes?: string[][]) {
  const bitmap = await createImageBitmap(file);
  const factor = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * factor));
  const height = Math.max(1, Math.round(bitmap.height * factor));
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  try {
    if (!context) throw new Error("Missing 2D canvas");
    context.drawImage(bitmap, 0, 0, width, height);
  } finally {
    bitmap.close();
  }
  const image = context.getImageData(0, 0, width, height);
  // Reuse the first OCR pass. A missing barcode decoder must not disable OCR.
  if (codes) codes.push(await readCodes(image).catch(() => []));
  const mat = cv.matFromImageData(image);
  try {
    const [result] = await model.predict(mat);
    return result.items;
  } finally {
    mat.delete();
  }
}

// The multilingual model includes Japanese and Latin scripts, but not
// Hangul. On uncertain pages compare a separate Korean reading.
function needsKorean(lines: OcrResultItem[]) {
  if (lines.some(line => line.score > 0.87 && /[ぁ-んァ-ン]{2}|产品名称|產品名稱|适应症|適應症|功能主治|有效期至|c[oô]ng\s+d[uụ]?ng|ch[iỉ]?\s+[dđ][iị]?nh/iu.test(line.text))) return false;
  const words = lines.filter(line => line.score > 0.9 && /[A-Za-z]{3}/.test(line.text));
  return words.length < 2 || words.length < lines.length * 0.55;
}

self.onmessage = async ({ data }: MessageEvent<Blob[]>) => {
  try {
    const pages: OcrResultItem[][] = [];
    const codes: string[][] = [];
    const first = await loadScanner("PP-OCRv6_small_rec");
    try {
      for (const [index, file] of data.entries()) {
        self.postMessage({ progress: index });
        pages.push(await recognize(first, file, codes));
      }
    } finally {
      await first.dispose();
    }
    if (pages.some(needsKorean)) {
      self.postMessage({ korean: true });
      const korean = await loadScanner("korean_PP-OCRv5_mobile_rec");
      try {
        for (const [index, page] of pages.entries()) {
          if (!needsKorean(page)) continue;
          const lines = await recognize(korean, data[index]);
          if (lines.some(line => line.score >= 0.83 && /[가-힣]{2}/.test(line.text))) pages[index] = lines;
        }
      } finally {
        await korean.dispose();
      }
    }
    self.postMessage({ pages, codes });
  } catch {
    self.postMessage({ failed: true });
  }
};
