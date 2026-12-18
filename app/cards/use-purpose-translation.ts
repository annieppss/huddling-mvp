import { useEffect, useState } from "react";
import type { LabelReadings } from "@/app/cards/parse-label";
import { purposeLanguage, translateKnownPurpose } from "@/app/cards/translate-purpose";

type Pair = { sourceLanguage: string; targetLanguage: "ko" };
type TranslatorAPI = {
  availability: (pair: Pair) => Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create: (options: Pair & { signal: AbortSignal }) => Promise<{
    translate: (text: string) => Promise<string>;
    destroy: () => void;
  }>;
};
type Reading = NonNullable<LabelReadings["purpose"]>;
type Result = { reading: Reading } & (
  | { status: "ready"; text: string }
  | { status: "download"; start: () => void }
  | { status: "unavailable" | "pending" }
);

export function usePurposeTranslation(reading: Reading | undefined, page: string) {
  const [result, setResult] = useState<Result>();
  const [original, setOriginal] = useState<Reading>();
  const text = reading?.value ?? "";
  const known = translateKnownPurpose(text);
  const language = purposeLanguage(text, page);

  useEffect(() => {
    const api = (globalThis as { Translator?: TranslatorAPI }).Translator;
    if (!reading || known || !language || !api) return;

    // Keep both the photos and the detected text on this device. Do not
    // request a new language pack until the user taps the download button.
    const pair: Pair = { sourceLanguage: language, targetLanguage: "ko" };
    const controller = new AbortController();
    const { signal } = controller;
    const publish = (next: Result) => { if (!signal.aborted) setResult(next); };
    const unavailable = () => publish({ reading, status: "unavailable" });
    const translate = async () => {
      if (signal.aborted) return;
      publish({ reading, status: "pending" });
      try {
        const translator = await api.create({ ...pair, signal });
        try {
          if (signal.aborted) return;
          const translated = (await translator.translate(text)).trim();
          if (/[가-힣]/.test(translated)) publish({ reading, status: "ready", text: translated });
          else unavailable();
        } finally {
          translator.destroy();
        }
      } catch {
        unavailable();
      }
    };
    async function check(service: TranslatorAPI, source: Reading) {
      try {
        const availability = await service.availability(pair);
        if (availability === "available") await translate();
        else if (availability === "downloadable" || availability === "downloading") {
          publish({ reading: source, status: "download", start: translate });
        } else unavailable();
      } catch {
        unavailable();
      }
    }
    void check(api, reading);
    return () => controller.abort();
  }, [reading, language, text, known]);

  if (!reading || (!known && !language)) return;
  const current = result?.reading === reading ? result : undefined;
  const korean = known ?? (current?.status === "ready" ? current.text : undefined);
  const showKorean = !!korean && original !== reading;
  return {
    translated: showKorean ? korean : undefined,
    comparison: showKorean ? text : korean,
    toggle: () => setOriginal(showKorean ? reading : undefined),
    download: current?.status === "download" ? current.start : undefined,
    pending: current?.status === "pending",
  };
}
