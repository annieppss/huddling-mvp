import { allowedLookupOrigin, lookupHeaders, lookupPreflight } from "@/app/api/app-origin";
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

function reply(request: Request, body: unknown, status = 200) {
  return Response.json(body, { status, headers: lookupHeaders(request) });
}

export async function POST(request: Request) {
  const headers = request.headers;
  if (!allowedLookupOrigin(request)) return reply(request, {}, 403);
  if (headers.get("content-type") !== "application/json") return reply(request, {}, 415);
  if (Number(headers.get("content-length")) > 512) return reply(request, {}, 413);
  const query = parseQuery(await request.json().catch(() => null));
  if (!query) return reply(request, {}, 400);
  if ("itemSeq" in query) {
    if (!withinBudget("guide")) return reply(request, {}, 429);
    return reply(request, await lookupDrugGuide(query.itemSeq, request.signal));
  }
  if (!withinBudget("code" in query ? "code" : "name")) return reply(request, {}, 429);
  if ("autoName" in query) return reply(request, await lookupOfficial(query.autoName, request.signal));
  return reply(request, await lookup(query, request.signal));
}

export function OPTIONS(request: Request) {
  return lookupPreflight(request);
}
