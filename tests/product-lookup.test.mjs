import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { lookup, lookupDrugGuide, parseQuery } from "../app/api/products/catalogue.ts";
import { retailCode } from "../app/cards/product-code.mjs";

const code = "3522931033614";
const original = { fetch, mfds: process.env.MFDS_SERVICE_KEY, kakao: process.env.KAKAO_REST_API_KEY,
  easy: process.env.MFDS_EASY_DRUG_SERVICE_KEY };
delete process.env.MFDS_EASY_DRUG_SERVICE_KEY;
delete process.env.MFDS_SERVICE_KEY;
delete process.env.KAKAO_REST_API_KEY;
afterEach(() => {
  globalThis.fetch = original.fetch;
  delete process.env.MFDS_EASY_DRUG_SERVICE_KEY;
  delete process.env.MFDS_SERVICE_KEY;
  delete process.env.KAKAO_REST_API_KEY;
});
test.after(() => {
  if (original.easy) process.env.MFDS_EASY_DRUG_SERVICE_KEY = original.easy;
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
  assert.deepEqual(parseQuery({ itemSeq: "123456789" }), { itemSeq: "123456789" });
  for (const itemSeq of ["", "1234", 123456789, "1234567890", "12345ABCD", "123456789&key"]) {
    assert.equal(parseQuery({ itemSeq }), undefined);
  }
  assert.equal(parseQuery({ itemSeq: "123456789", name: "제품명" }), undefined);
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
  assert.equal(result.products[0].itemSeq, item.ITEM_SEQ);
  assert.equal(result.unavailable, true);
  assert.doesNotMatch(JSON.stringify(result), /private|dummy/);
});

const itemSeq = "123456789";
const guide = () => lookupDrugGuide(itemSeq, new AbortController().signal);
const row = {
  itemSeq, itemName: "가상제품", efcyQesitm: "<p>예시 효능</p>",
  useMethodQesitm: "<p>사용법 첫 문단<br/>줄바꿈</p><p>다음 문단 &amp; 조건</p>",
  atpnQesitm: "별도 안내", depositMethodQesitm: "별도 보관법",
};
const reply = (items, totalCount = 1) => Response.json({ header: { resultCode: "00" }, body: { items, totalCount } });

test("MFDS retries a timeout once for the same product and never repeats an aborted request", async () => {
  process.env.MFDS_SERVICE_KEY = "test";
  const attempts = [];
  globalThis.fetch = async url => {
    if (url.hostname !== "apis.data.go.kr") return Response.json({ status: 0 });
    attempts.push(url.href);
    if (attempts.length % 2 === 1) throw new DOMException("slow", "TimeoutError");
    if (url.searchParams.has("itemSeq")) return reply([row]);
    return reply([{ ITEM_NAME: row.itemName, ITEM_SEQ: itemSeq, BAR_CODE: code }]);
  };
  assert.equal((await search({ code })).products[0].itemSeq, itemSeq);
  assert.equal((await guide()).status, "found");
  assert.equal(attempts.length, 4);
  assert.equal(attempts[0], attempts[1]);
  assert.equal(attempts[2], attempts[3]);

  let count = 0;
  const controller = new AbortController();
  globalThis.fetch = async () => {
    count++;
    if (count === 3) controller.abort();
    throw new DOMException("slow", "TimeoutError");
  };
  assert.equal((await guide()).status, "unavailable");
  assert.equal(count, 2);
  assert.equal((await lookupDrugGuide(itemSeq, controller.signal)).status, "unavailable");
  assert.equal(count, 3);
});

test("the official consumer guide only receives the MFDS item code and returns intact, editable fields", async () => {
  process.env.MFDS_SERVICE_KEY = "test+key/=";
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return reply([row]);
  };
  assert.deepEqual(await guide(), {
    status: "found", itemSeq, name: row.itemName, purpose: "예시 효능",
    instructions: "사용법 첫 문단\n줄바꿈\n다음 문단 & 조건",
  });
  assert.equal(request.url.origin + request.url.pathname, "https://apis.data.go.kr/1471000/DrbEasyDrugInfoService/getDrbEasyDrugList");
  assert.deepEqual(Object.fromEntries(request.url.searchParams), {
    ServiceKey: "test+key/=", itemSeq, type: "json", numOfRows: "2", pageNo: "1",
  });
  assert.equal(request.options.cache, "no-store");
  process.env.MFDS_EASY_DRUG_SERVICE_KEY = "separate";
  globalThis.fetch = async url => {
    request = { url };
    return reply({ item: { ...row, useMethodQesitm: null } });
  };
  assert.deepEqual(await guide(), { status: "found", itemSeq, name: row.itemName, purpose: "예시 효능", instructions: undefined });
  assert.equal(request.url.searchParams.get("ServiceKey"), "separate");
});

test("missing, mismatched or ambiguous product data cannot supply medical text", async () => {
  process.env.MFDS_SERVICE_KEY = "test";
  for (const [items, count] of [
    [[], 0], [[row, row], 2], [[row], 2], [[{ ...row, itemSeq: "987654321" }], 1],
    [[{ ...row, itemName: "" }], 1], [[{ ...row, useMethodQesitm: " ", efcyQesitm: null }], 1],
    [[{ ...row, efcyQesitm: "<img src='a'>효능", useMethodQesitm: "표<table>내용</table>" }], 1],
    [[{ ...row, efcyQesitm: "효".repeat(10001), useMethodQesitm: null }], 1],
  ]) {
    globalThis.fetch = async () => reply(items, count);
    assert.deepEqual(await guide(), { status: "missing" });
  }
});

test("an absent key, auth failures and upstream errors never expose keys or supply guessed fields", async () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error("secret"); };
  assert.deepEqual(await guide(), { status: "unavailable" });
  assert.equal(requests, 0);
  process.env.MFDS_SERVICE_KEY = "secret";
  assert.deepEqual(await guide(), { status: "unavailable" });
  assert.equal(requests, 1);
  globalThis.fetch = async () => Response.json({ header: { resultCode: "30" }, body: { items: [row] } });
  assert.deepEqual(await guide(), { status: "unavailable" });
  globalThis.fetch = async () => new Response("<error>secret</error>");
  assert.deepEqual(await guide(), { status: "unavailable" });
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
