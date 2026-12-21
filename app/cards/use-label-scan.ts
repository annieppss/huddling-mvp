import { useEffect, useState } from "react";
import type { OcrResultItem } from "@paddleocr/paddleocr-js";
import type { PhotoSource } from "@/app/cards/card.types";
import { readCardPhoto } from "@/app/cards/card.store";
import { needsThai, needsVietnamese, readLanguagePack } from "@/app/cards/scan-language-pack";
import { parseLabel } from "@/app/cards/parse-label";
import type { LabelReadings } from "@/app/cards/parse-label";

type Progress = { progress?: number; korean?: boolean; pack?: "tha" | "vie"; failed?: boolean; pages?: OcrResultItem[][]; codes?: string[][] };
type ScanResult = { photos: PhotoSource[]; run: number; readings?: LabelReadings } & Progress;
const cache = new WeakMap<Blob, { items: OcrResultItem[]; codes: string[] }>();

export function useLabelScan(photos: PhotoSource[], automatic: boolean) {
  const [request, setRequest] = useState<{ photos: PhotoSource[]; run: number; stopped?: boolean }>();
  const [result, setResult] = useState<ScanResult>();
  const match = request?.photos === photos;
  const run = match ? request.run : 0;
  const enabled = photos.length > 0 && (match ? !request.stopped : automatic);
  const current = enabled && result?.photos === photos && result.run === run ? result : undefined;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let worker: Worker | undefined;
    let active = true;
    let timeout: number | undefined;

    function close() {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
      worker?.terminate();
    }

    function finish(data: Progress) {
      if (!active) return;
      setResult({ ...data, photos, run, readings: data.pages && parseLabel(data.pages) });
      close();
    }

    async function start() {
      timeout = window.setTimeout(() => finish({ failed: true }), 120_000);
      try {
        const blobs = await Promise.all(photos.map(photo => readCardPhoto(photo, false)));
        if (!active) return;
        const indexes = blobs.map((_, index) => index).filter(index => run > 0 || !cache.has(blobs[index]));
        const complete = () => finish({
          pages: blobs.map(blob => cache.get(blob)?.items ?? []),
          codes: blobs.map(blob => cache.get(blob)?.codes ?? []),
        });
        if (!indexes.length) return complete();
        worker = new Worker("/ocr-runtime/scan.js", { type: "module" });
        worker.onerror = worker.onmessageerror = () => finish({ failed: true });
        worker.onmessage = async ({ data }: MessageEvent<Progress>) => {
          if (!active) return;
          if (data.failed) return finish(data);
          if (data.pages) {
            if (data.pages.length !== indexes.length) return finish({ failed: true });
            worker?.terminate();
            const pages = data.pages;
            const finishWithReadings = () => {
              if (!active) return;
              pages.forEach((items, i) => cache.set(blobs[indexes[i]], { items, codes: data.codes?.[i] ?? [] }));
              complete();
            };
            // A stalled optional model must not discard the primary OCR or barcodes.
            window.clearTimeout(timeout);
            timeout = window.setTimeout(finishWithReadings, 25_000);
            for (const pack of ["vie", "tha"] as const) {
              if (!pages.some(pack === "vie" ? needsVietnamese : needsThai)) continue;
              setResult({ photos, run, pack });
              try {
                await readLanguagePack(pack, pages, indexes.map(i => blobs[i]), controller.signal);
              } catch {
                // Keep the first reading if the optional language pack is unavailable.
              }
              if (!active) return;
            }
            return finishWithReadings();
          }
          setResult({ photos, run, korean: data.korean, progress: indexes[data.progress ?? 0] });
        };
        worker.postMessage(indexes.map(index => blobs[index]));
      } catch {
        finish({ failed: true });
      }
    }

    const debounce = window.setTimeout(start, 350);
    return () => {
      window.clearTimeout(debounce);
      close();
    };
  }, [photos, run, enabled]);

  return {
    ...current,
    busy: enabled && !current?.failed && !current?.pages,
    count: photos.length,
    start: () => setRequest({ photos, run: run + 1 }),
    stop: () => setRequest({ photos, run: run + 1, stopped: true }),
  };
}

export type LabelScan = ReturnType<typeof useLabelScan>;
