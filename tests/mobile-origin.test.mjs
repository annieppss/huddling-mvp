import assert from "node:assert/strict";
import { test } from "node:test";
import { allowedLookupOrigin, lookupHeaders, lookupPreflight } from "../app/api/app-origin.ts";

const url = "https://huddling-mvp-igemwoyak.vercel.app/api/translate";
const host = new URL(url).host;
const request = (origin, method = "POST") => new Request(url, {
  method,
  headers: {
    host,
    origin,
    "sec-fetch-site": "cross-site",
    "access-control-request-method": "POST",
  },
});

test("bundled iOS and Android origins receive only the lookup CORS permission", () => {
  for (const origin of ["capacitor://localhost", "https://localhost"]) {
    const req = request(origin);
    assert.equal(allowedLookupOrigin(req), true);
    assert.equal(lookupHeaders(req).get("access-control-allow-origin"), origin);
    assert.equal(lookupHeaders(req).get("access-control-allow-credentials"), null);
    assert.equal(lookupPreflight(request(origin, "OPTIONS")).status, 204);
  }
});

test("foreign pages and similar-looking domains cannot use the lookup APIs", () => {
  for (const origin of ["https://malicious.example", "https://localhost.example", "https://localhost:5173", "null"]) {
    const req = request(origin);
    assert.equal(allowedLookupOrigin(req), false);
    assert.equal(lookupHeaders(req).get("access-control-allow-origin"), null);
    assert.equal(lookupPreflight(request(origin, "OPTIONS")).status, 403);
  }
});

test("the existing first-party web client still works without cross-origin permissions", () => {
  const req = new Request(url, { headers: { host, origin: "https://" + host, "sec-fetch-site": "same-origin" } });
  assert.equal(allowedLookupOrigin(req), true);
  assert.equal(lookupHeaders(req).get("access-control-allow-origin"), null);
  assert.equal(allowedLookupOrigin(new Request(url)), false);
});
