import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { lookup, parseQuery } from "../app/api/products/catalogue.ts";
import { retailCode } from "../app/cards/product-code.mjs";

const code = "3522931033614";
const original = { fetch, mfds: process.env.MFDS_SERVICE_KEY, kakao: process.env.KAKAO_REST_API_KEY };
delete process.env.MFDS_SERVICE_KEY;
delete process.env.KAKAO_REST_API_KEY;
afterEach(() => {
  globalThis.fetch = original.fetch;
  delete process.env.MFDS_SERVICE_KEY;
  delete process.env.KAKAO_REST_API_KEY;
});
test.after(() => {
  if (original.mfds) process.env.MFDS_SERVICE_KEY = original.mfds;
  if (original.kakao) process.env.KAKAO_REST_API_KEY = original.kakao;
});
const search = query => lookup(query, new AbortController().signal);

test("checks retail checksums and drops serial, batch, expiry and arbitrary QR data", () => {
  assert.equal(retailCode("EAN13", code), code);
  assert.equal(retailCode("EAN8", "96385074"), "96385074");
  assert.equal(retailCode("UPCA", "036000291452"), "036000291452");
  assert.equal(retailCode("DataMatrix", "010" + code + "1729010110LOT", "]d2"), code);
  assert.equal(retailCode("Code128", "(01)0" + code + "(21)PRIVATE", "]C1"), code);
  assert.equal(retailCode("Code128", "010" + code + "PRIVATE", "]C0"), undefined);
  assert.equal(retailCode("QRCode", code), undefined);
  assert.equal(retailCode("EAN13", "3522931033615"), undefined);
});

test("only a single validated number or short name can leave the server", () => {
  for (const value of [null, [], {}, { photo: "..." }, { code, name: "X" }, { code: "00000000" },
    { code: Number(code) }, { code: "123456789" }, { name: "010-1234-5678 김테스트" },
    { name: "환자 홍길동" }, { name: "제품명\n복용방법" }, { name: "A".repeat(81) }, { name: "x@y.com" }]) {
    assert.equal(parseQuery(value), undefined);
  }
  assert.deepEqual(parseQuery({ name: "  Crème   Mains & Ongles " }), { name: "Crème Mains & Ongles" });
  assert.deepEqual(parseQuery({ code }), { code });
});

test("without keys a previously unknown cosmetic is retrieved by barcode, never a different product", async () => {
  let product = { code, product_name: "Example serum", brands: "New", quantity: "32 ml", dosage: "untrusted" };
  globalThis.fetch = async url => {
    assert.equal(url.origin, "https://world.openbeautyfacts.org");
    assert.equal(url.pathname, "/api/v2/product/" + code + ".json");
    return Response.json({ status: 1, product });
  };
  const result = await search({ code });
  assert.deepEqual(result.products, [{
    name: "New Example serum", detail: "32 ml · " + code, source: "Open Beauty Facts",
    url: "https://world.openbeautyfacts.org/product/" + code,
  }]);
  product = { ...product, code: "3522930003649" };
  assert.deepEqual((await search({ code })).products, []);
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.deepEqual(await search({ code }), { unavailable: false, products: [], links: [] });
});

test("MFDS checks the complete standard code and ignores dose and use in catalogue data", async () => {
  process.env.MFDS_SERVICE_KEY = "dummy+key";
  const item = { ITEM_SEQ: "123456789", ITEM_NAME: "예시제품", ENTP_NAME: "예시", BAR_CODE: "123," + code, UD_DOC_DATA: "private" };
  globalThis.fetch = async url => {
    if (url.hostname !== "apis.data.go.kr") throw new Error("offline");
    assert.equal(url.searchParams.get("serviceKey"), "dummy+key");
    assert.equal(url.searchParams.get("bar_code"), code);
    return Response.json({ header: { resultCode: "00" }, body: { items: [item, { ...item, BAR_CODE: "9" + code }] } });
  };
  const result = await search({ code });
  assert.equal(result.products.length, 1);
  assert.equal(result.products[0].source, "식약처");
  assert.equal(result.products[0].name, "예시제품");
  assert.equal(result.unavailable, true);
  assert.doesNotMatch(JSON.stringify(result), /private|dummy/);
});

test("Daum is an optional name-only fallback with HTTPS links, never auto-filled search snippets", async () => {
  process.env.KAKAO_REST_API_KEY = "demo";
  let called = 0;
  globalThis.fetch = async (url, options) => {
    if (url.hostname !== "dapi.kakao.com") return Response.json({ products: [], status: 0 });
    called++;
    assert.equal(options.headers.Authorization, "KakaoAK demo");
    assert.equal(url.searchParams.get("query"), "클렌저");
    return Response.json({ documents: [
      { title: "<b>클렌저</b>", url: "https://example.org", contents: "ignored" },
      { title: "unsafe", url: "javascript:alert(1)" },
    ] });
  };
  await search({ code });
  assert.equal(called, 0);
  const result = await search({ name: "클렌저" });
  assert.deepEqual(result.products, []);
  assert.deepEqual(result.links, [{ title: "클렌저", url: "https://example.org/" }]);
  assert.equal(called, 1);
});
