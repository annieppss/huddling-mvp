import { test } from "node:test";
import assert from "node:assert/strict";
import { createTranslator, parseLabelRequest } from "../app/api/translate/azure-translator.ts";
import { labelLanguage } from "../app/cards/translate-purpose.ts";
import { parseLabel } from "../app/cards/parse-label.ts";
import { validKoreanText } from "../app/cards/translation-policy.mjs";

const samples = [
  ["fr", "Nom du produit: Crème pour les mains", "Bienfaits : Hydratation des mains", "Mode d’emploi : Appliquer sur les mains."],
  ["vi", "Tên sản phẩm: Kem dưỡng da tay", "Công dụng: Dưỡng ẩm da tay", "Cách dùng: Thoa lên tay."],
  ["th", "ชื่อผลิตภัณฑ์: ครีมทามือ", "ประโยชน์: เพิ่มความชุ่มชื้นให้มือ", "วิธีใช้: ทาบนมือ"],
  ["ja", "商品名：ハンドクリーム", "用途：手の保湿", "使用方法：手に塗ってください。"],
  ["zh", "产品名称：护手霜", "功效：手部保湿", "使用方法：涂抹于双手。"],
  ["zh-Hant", "產品名稱：護手霜", "功效：手部保濕", "使用方法：塗抹於雙手。"],
  ["en", "Product Name: Lumi Hand Cream", "Purpose: Hand care", "Directions: Apply to hands."],
  ["de", "Produktname: Lumi Handcreme", "Anwendungsbereich: Handpflege", "Anwendung: Auf die Hände auftragen."],
];

function parse(lines) {
  return parseLabel([lines.map((text, i) => ({
    text, score: 0.99, poly: [[0, i*60], [450, i*60], [450, i*60+30], [0, i*60+30]],
  }))]);
}

test("recognize all three labels in seven languages, including both Chinese scripts", () => {
  for (const [language, ...lines] of samples) {
    const result = parse(lines);
    ["name", "purpose", "instructions"].forEach((field, i) => {
      const text = lines[i].split(/[:：]/)[1].trim();
      assert.equal(result[field]?.value, text, lines[i]);
      assert.equal(labelLanguage(text, lines.join("\n")), language, text);
    });
  }
  for (const line of ["Contre-indications : Prudence", "Nebenwirkungen: Rötung", "คำเตือน: อย่าใช้"]) {
    assert.deepEqual(parse([line]), {});
  }
});

const example = { field: "instructions", language: "en", text: "Apply to hands." };
test("reject other destinations, raw pages, private data, and altered amounts", () => {
  for (const extra of [
    { field: "expiryDate" }, { language: "ko" }, { language: "es" }, { to: "fr" },
    { text: "Patient: Jane" }, { text: "contact@invalid.test" }, { text: "예시" },
    { text: "Apply\nother" }, { text: "010-9999-1234" }, { text: "0123456789" },
    { text: "<b>test</b>" }, { text: "A".repeat(351) }, { photo: "data:..." },
  ]) assert.equal(parseLabelRequest({ ...example, ...extra }), undefined);
  assert.equal(validKoreanText("Apply 2 ml", "2mg 바르기"), false);
  assert.equal(validKoreanText("Apply 2 ml", "2 ml 바르기"), true);
  assert.equal(validKoreanText("1.25% cream", "12.5% 크림"), false);
  assert.equal(validKoreanText("Apply", "두피에 2회"), false);
});

const signal = new AbortController().signal;
function setup(t, handler) {
  process.env.AZURE_TRANSLATOR_KEY = "test-only";
  process.env.AZURE_TRANSLATOR_REGION = "koreacentral";
  t.mock.method(globalThis, "fetch", handler);
  return createTranslator();
}

test("only the field goes to the regional Azure translator, with a fixed Korean target", async t => {
  const translate = setup(t, async () => Response.json([{ translations: [{ to: "ko", text: "손에 바르세요." }] }]));
  for (const [language,,, line] of samples) {
    const text = line.split(/[:：]/)[1].trim();
    const request = parseLabelRequest({ ...example, text, language });
    assert.deepEqual(await translate(request, "client", signal), { text: "손에 바르세요." });
    const [url, options] = fetch.mock.calls.at(-1).arguments;
    assert.equal(url.origin, "https://api.cognitive.microsofttranslator.com");
    assert.equal(url.searchParams.get("from"), language === "zh" ? "zh-Hans" : language);
    assert.equal(url.searchParams.get("to"), "ko");
    assert.equal(options.headers["Ocp-Apim-Subscription-Region"], "koreacentral");
    assert.equal(options.headers["Ocp-Apim-Subscription-Key"], "test-only");
    assert.deepEqual(JSON.parse(options.body), [{ Text: text }]);
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
  }
});

test("F0 exhaustion and throttling stop upstream retries across visitors", async t => {
  let status = 403;
  const translate = setup(t, async () => Response.json({ error: { code: 403001 } }, { status }));
  for (const name of ["one", "two"]) assert.deepEqual(await translate(example, name, signal), { reason: "quota" });
  assert.equal(fetch.mock.callCount(), 1);
  status = 429;
  const throttled = createTranslator();
  for (const name of ["one", "two"]) assert.deepEqual(await throttled(example, name, signal), { reason: "busy" });
  assert.equal(fetch.mock.callCount(), 2);
});

test("failed or invalid translations return no text or credentials", async t => {
  const translate = setup(t, async () => { throw new Error("test-only"); });
  const fail = async () => assert.deepEqual(await translate(example, "visitor", signal), { reason: "unavailable" });
  await fail();
  fetch.mock.mockImplementation(async () => Response.json([{ translations: [{ to: "ko", text: "3회" }] }]));
  await fail();
  assert.equal(fetch.mock.callCount(), 2);
});

test("missing region, missing secret and authentication failure all fall back without exposing details", async t => {
  const translate = setup(t, async () => Response.json({ error: "test-only" }, { status: 401 }));
  const check = async () => assert.deepEqual(await translate(example, "visitor", signal), { reason: "configuration" });
  await check();
  delete process.env.AZURE_TRANSLATOR_REGION;
  await check();
  process.env.AZURE_TRANSLATOR_REGION = "koreacentral";
  delete process.env.AZURE_TRANSLATOR_KEY;
  await check();
  assert.equal(fetch.mock.callCount(), 1);
});

test("a burst from one visitor is capped independently", async t => {
  const translate = setup(t, async () => Response.json([{ translations: [{ to: "ko", text: "손에 바르세요." }] }]));
  for (let i = 0; i < 30; i++) await translate(example, "visitor", signal);
  assert.deepEqual(await translate(example, "visitor", signal), { reason: "busy" });
  assert.ok((await translate(example, "another", signal)).text);
  assert.equal(fetch.mock.callCount(), 31);
});
