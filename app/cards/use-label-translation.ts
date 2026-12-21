import { useEffect, useState } from "react";
import type { LabelReadings } from "@/app/cards/parse-label";
import { labelLanguage, translateKnownPurpose } from "@/app/cards/translate-purpose";
import { translateKnownName, validNameTranslation } from "@/app/cards/translate-product-name";
import { cloudTranslation } from "@/app/cards/cloud-translation";
import { validKoreanText } from "@/app/cards/translation-policy.mjs";

type Pair = { sourceLanguage: string; targetLanguage: "ko" };
type TranslatorAPI = {
  availability: (pair: Pair) => Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create: (options: Pair & { signal: AbortSignal }) => Promise<{
    translate: (text: string) => Promise<string>;
    destroy: () => void;
  }>;
};
type Reading = NonNullable<LabelReadings["purpose"]>;
type Result = { reading: Reading; cloud: boolean; fallback?: "quota" | "configuration" } & (
  | { status: "ready"; text: string }
  | { status: "download"; start: () => void }
  | { status: "unavailable" | "pending" }
);

export function useLabelTranslation(field: "name" | "purpose" | "instructions" | "guide", reading: Reading | undefined, page: string, cloud: boolean) {
  const [result, setResult] = useState<Result>();
  const [original, setOriginal] = useState<Reading>();
  const text = reading?.value ?? "";
  const known = field === "name" ? translateKnownName(text) : field === "purpose" ? translateKnownPurpose(text) : undefined;
  const language = field === "guide" ? page : labelLanguage(text, page);
  // A glossary hit may only cover one word in a longer foreign name.
  const partial = !!known && field === "name" && /[\p{Script=Han}ぁ-ヿ\p{Script=Thai}]|\p{Script=Latin}{3}/u.test(known);
  const needsTranslation = !!language && (!known || (cloud && partial));

  useEffect(() => {
    const api = (globalThis as { Translator?: TranslatorAPI }).Translator;
    if (!reading || !needsTranslation || !language) return;

    const pair: Pair = { sourceLanguage: language, targetLanguage: "ko" };
    const controller = new AbortController();
    const { signal } = controller;
    let fallback: Result["fallback"];
    let deadline: number | undefined;
    const publish = (next: Result) => {
      if (signal.aborted) return;
      if (next.status !== "pending") window.clearTimeout(deadline);
      setResult({ ...next, fallback });
    };
    const unavailable = () => publish({ reading, cloud, status: "unavailable" });
    const limitWait = (ms: number) => {
      window.clearTimeout(deadline);
      deadline = window.setTimeout(() => {
        unavailable();
        controller.abort();
      }, ms);
    };
    const translate = async () => {
      if (signal.aborted || !api) return;
      limitWait(60_000);
      publish({ reading, cloud, status: "pending" });
      try {
        const translator = await api.create({ ...pair, signal });
        try {
          if (signal.aborted) return;
          const translated = (await translator.translate(text)).trim();
          const valid = field === "name" ? validNameTranslation(text, translated) : validKoreanText(text, translated);
          if (valid) publish({ reading, cloud, status: "ready", text: translated });
          else unavailable();
        } finally {
          translator.destroy();
        }
      } catch {
        unavailable();
      }
    };
    async function check(source: Reading, lang: string) {
      if (cloud) {
        const result = await cloudTranslation(field, lang, text, signal);
        if (signal.aborted) return;
        if (result?.text) return publish({ reading: source, cloud, status: "ready", text: result.text });
        fallback = result?.fallback;
      }
      if (known || !api) return unavailable();
      try {
        limitWait(5000);
        const availability = await api.availability(pair);
        if (availability === "available") await translate();
        else if (availability === "downloadable" || availability === "downloading") {
          publish({ reading: source, cloud, status: "download", start: translate });
        } else unavailable();
      } catch {
        unavailable();
      }
    }
    const timer = window.setTimeout(() => void check(reading, language), cloud ? 180 : 0);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
      controller.abort();
    };
  }, [field, reading, language, text, known, needsTranslation, cloud]);

  if (!reading || (!known && !language)) return;
  const current = result?.reading === reading && result.cloud === cloud ? result : undefined;
  const korean = current?.status === "ready" ? current.text : known;
  const showKorean = !!korean && original !== reading;
  return {
    language,
    translated: showKorean ? korean : undefined,
    comparison: showKorean ? text : korean,
    toggle: () => setOriginal(showKorean ? reading : undefined),
    download: current?.status === "download" ? current.start : undefined,
    pending: needsTranslation && (!current || current.status === "pending"),
    fallback: current?.fallback,
  };
}
