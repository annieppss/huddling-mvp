// The distributed mobile app serves its bundled assets from these origins.
// No cookies or account credentials are accepted by the two lookup APIs.
const deviceOrigins = new Set(["capacitor://localhost", "https://localhost"]);

export function allowedLookupOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  if (deviceOrigins.has(origin)) return true;
  return new URL(origin).host === request.headers.get("host") &&
    request.headers.get("sec-fetch-site") !== "cross-site";
}

export function lookupHeaders(request: Request) {
  const headers = new Headers({ "Cache-Control": "private, no-store", Vary: "Origin" });
  const origin = request.headers.get("origin");
  if (origin && deviceOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return headers;
}

export function lookupPreflight(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !deviceOrigins.has(origin) || request.headers.get("access-control-request-method") !== "POST") {
    return new Response(null, { status: 403 });
  }
  return new Response(null, { status: 204, headers: lookupHeaders(request) });
}
