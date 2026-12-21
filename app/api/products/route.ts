import { lookup, lookupDrugGuide, lookupOfficial, parseQuery } from "./catalogue";

// Per-instance backstop for the upstream public API. Store timestamps only.
// https://openfoodfacts.github.io/openfoodfacts-server/api/#rate-limits
const requests = { code: [] as number[], name: [] as number[], guide: [] as number[] };
function withinBudget(kind: keyof typeof requests) {
  const now = Date.now();
  const recent = requests[kind].filter(time => now - time < 60_000);
  if (recent.length >= (kind === "code" ? 15 : 10)) return false;
  requests[kind] = [...recent, now];
  return true;
}

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const headers = request.headers;
  const origin = headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== headers.get("host") ||
    headers.get("sec-fetch-site") === "cross-site") return reply({}, 403);
  if (headers.get("content-type") !== "application/json") return reply({}, 415);
  if (Number(headers.get("content-length")) > 512) return reply({}, 413);
  const query = parseQuery(await request.json().catch(() => null));
  if (!query) return reply({}, 400);
  if ("itemSeq" in query) {
    if (!withinBudget("guide")) return reply({}, 429);
    return reply(await lookupDrugGuide(query.itemSeq, request.signal));
  }
  if (!withinBudget("code" in query ? "code" : "name")) return reply({}, 429);
  if ("autoName" in query) return reply(await lookupOfficial(query.autoName, request.signal));
  return reply(await lookup(query, request.signal));
}
