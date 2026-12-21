import { canTranslate, validKoreanText } from "../../cards/translation-policy.mjs";

type Label = { field: string; language: string; text: string };
type Result = { text: string } | { reason: "quota" | "busy" | "configuration" | "unavailable" };

export function parseLabelRequest(input: unknown): Label | undefined {
  if (!input || typeof input !== "object" || Object.keys(input).length !== 3 ||
      !("field" in input) || !("language" in input) || !("text" in input)) return;
  const { field, language, text } = input;
  if (typeof field !== "string" || typeof language !== "string" || typeof text !== "string" ||
      !canTranslate(field, language, text)) return;
  return { field, language, text };
}

// Shared per warm instance. Keep only counters and cooldowns, never label text.
// Azure F0 enforces the actual monthly quota across all instances.
export function createTranslator() {
  let pauseUntil = 0;
  let reason: "quota" | "busy" = "busy";
  let nextMinute = 0;
  let characters = 0;
  let requests = 0;
  const clients = new Map<string, number>();

  return async function translate(label: Label, client: string, signal: AbortSignal): Promise<Result> {
    const key = process.env.AZURE_TRANSLATOR_KEY?.trim();
    const region = process.env.AZURE_TRANSLATOR_REGION?.trim().toLowerCase();
    if (!key || !region) return { reason: "configuration" };
    if (signal.aborted) return { reason: "unavailable" };
    const now = Date.now();
    if (now < pauseUntil) return { reason };
    if (now >= nextMinute) {
      nextMinute = now + 60_000;
      clients.clear();
      requests = characters = 0;
    }
    const count = clients.get(client) ?? 0;
    if (count >= 30 || requests >= 100 || characters + label.text.length > 15_000) return { reason: "busy" };
    clients.set(client, count + 1);
    requests++;
    characters += label.text.length;
    const url = new URL("https://api.cognitive.microsofttranslator.com/translate");
    url.search = new URLSearchParams({
      "api-version": "3.0", from: label.language === "zh" ? "zh-Hans" : label.language, to: "ko",
    }).toString();
    try {
      const response = await fetch(url, {
        method: "POST", cache: "no-store", redirect: "error",
        signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
        headers: {
          "Content-Type": "application/json",
          "Ocp-Apim-Subscription-Key": key,
          "Ocp-Apim-Subscription-Region": region,
        },
        body: JSON.stringify([{ Text: label.text }]),
      });
      if (response.status === 401) return { reason: "configuration" };
      if (response.status === 403 && (await response.json())?.error?.code === 403001) {
        pauseUntil = Date.now() + 15 * 60_000;
        reason = "quota";
        return { reason };
      }
      if (response.status === 429) {
        if (pauseUntil <= now) {
          pauseUntil = Date.now() + 60_000;
          reason = "busy";
        }
        return { reason };
      }
      if (!response.ok) return { reason: "unavailable" };
      const result = (await response.json())?.[0]?.translations?.[0];
      if (result?.to === "ko" && typeof result.text === "string" && validKoreanText(label.text, result.text)) {
        return { text: result.text.trim() };
      }
    } catch {
      // Timeouts, malformed results and connection failures all use local translation.
    }
    return { reason: "unavailable" };
  };
}
