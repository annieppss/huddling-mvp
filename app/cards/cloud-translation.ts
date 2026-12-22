import { productApi } from "@/app/cards/app-platform";
import { useSyncExternalStore } from "react";
import { canTranslate, validKoreanText } from "@/app/cards/translation-policy.mjs";
import { validNameTranslation } from "@/app/cards/translate-product-name";

const preference = "igemoyak:azure-translation:v1";
const changed = "igemoyak:azure-changed";
const translations = new Map<string, string>();
let sessionPreference: boolean | undefined;
let pauseUntil = 0;

function enabled() {
  try { return sessionPreference ?? localStorage.getItem(preference) === "yes"; }
  catch { return sessionPreference ?? false; }
}

function subscribe(refresh: () => void) {
  window.addEventListener(changed, refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener(changed, refresh);
    window.removeEventListener("storage", refresh);
  };
}

export function useCloudTranslation() {
  return useSyncExternalStore(subscribe, enabled, () => false);
}

export function toggleCloudTranslation(on: boolean) {
  if (!on) translations.clear();
  try {
    localStorage.setItem(preference, on ? "yes" : "no");
    sessionPreference = undefined;
  } catch {
    sessionPreference = on;
  }
  window.dispatchEvent(new Event(changed));
}

export async function cloudTranslation(field: string, language: string, text: string, signal: AbortSignal) {
  if (!enabled() || signal.aborted || !canTranslate(field, language, text)) return;
  const body = JSON.stringify({ field, language, text });
  const cached = translations.get(body);
  if (cached) return { text: cached };
  if (pauseUntil > Date.now()) return { fallback: "quota" as const };
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort, { once: true });
  const timer = window.setTimeout(abort, 6500);
  try {
    const response = await productApi("/api/translate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "omit", signal: request.signal, body,
    });
    const data = await response.json();
    if (signal.aborted) return;
    if (response.status === 429 && data?.reason === "quota") {
      pauseUntil = Date.now() + 15 * 60_000;
      return { fallback: "quota" as const };
    }
    if (response.status === 503 && data?.reason === "configuration") return { fallback: "configuration" as const };
    const result = data?.text;
    if (!response.ok || typeof result !== "string" || !validKoreanText(text, result)
      || (field === "name" && !validNameTranslation(text, result))) return;
    // Bounded, tab-only reuse. Never put the original or result in browser storage.
    if (translations.size >= 60) translations.clear();
    translations.set(body, result);
    return { text: result };
  } catch {
    return;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}
