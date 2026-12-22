import { allowedLookupOrigin, lookupHeaders, lookupPreflight } from "@/app/api/app-origin";
import { createTranslator, parseLabelRequest } from "@/app/api/translate/azure-translator";

const translate = createTranslator();

function reply(request: Request, body: object, status: number) {
  return Response.json(body, { status, headers: lookupHeaders(request) });
}

export async function POST(request: Request) {
  const headers = request.headers;
  if (!allowedLookupOrigin(request)) return reply(request, {}, 403);
  if (headers.get("content-type") !== "application/json") return reply(request, {}, 415);
  if (!request.body || Number(headers.get("content-length")) > 2048) return reply(request, {}, 413);

  // Enforce the same bound for streamed requests with no Content-Length.
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let raw = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 2048) {
        await reader.cancel();
        return reply(request, {}, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    const label = parseLabelRequest(JSON.parse(raw + decoder.decode()));
    if (!label) return reply(request, {}, 400);
    const client = headers.get("x-vercel-forwarded-for")?.split(",")[0] || "local";
    const result = await translate(label, client, request.signal);
    return reply(request, result, "text" in result ? 200 : result.reason === "quota" || result.reason === "busy" ? 429 : 503);
  } catch {
    return reply(request, {}, 400);
  }
}

export function OPTIONS(request: Request) {
  return lookupPreflight(request);
}
