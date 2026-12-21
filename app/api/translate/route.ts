import { createTranslator, parseLabelRequest } from "@/app/api/translate/azure-translator";

const translate = createTranslator();

function reply(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const headers = request.headers;
  const origin = headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== headers.get("host") ||
      headers.get("sec-fetch-site") === "cross-site") return reply({}, 403);
  if (headers.get("content-type") !== "application/json") return reply({}, 415);
  if (!request.body || Number(headers.get("content-length")) > 2048) return reply({}, 413);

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
        return reply({}, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    const label = parseLabelRequest(JSON.parse(raw + decoder.decode()));
    if (!label) return reply({}, 400);
    const client = headers.get("x-vercel-forwarded-for")?.split(",")[0] || "local";
    const result = await translate(label, client, request.signal);
    return reply(result, "text" in result ? 200 : result.reason === "quota" || result.reason === "busy" ? 429 : 503);
  } catch {
    return reply({}, 400);
  }
}
