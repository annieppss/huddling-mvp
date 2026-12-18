import assert from "node:assert/strict";
import test from "node:test";
import { parseLabel, readExpiry } from "../app/cards/parse-label.ts";

import { purposeLanguage, translateKnownPurpose } from "../app/cards/translate-purpose.ts";

function line(text, y = 0, x = 0, width = 240, height = 36, score = 0.99) {
  return { text, score, poly: [[x, y], [x + width, y], [x + width, y + height], [x, y + height]] };
}

test("merges explicit readings from three photos without changing the source language", () => {
  assert.deepEqual(parseLabel([
    [line("제품명 : 모약 크림")],
    [line("효능 · 효과 : 손 보습용"), line("사용법: 설명서 확인", 60)],
    [line("제조일: 2026.01.01"), line("사용기한: 2028년 2월 29일", 60)],
  ]), {
    name: { value: "모약 크림", index: 0 },
    purpose: { value: "손 보습용", index: 1 },
    instructions: { value: "설명서 확인", index: 1 },
    expiryDate: { value: "2028-02-29", index: 2 },
  });
});

test("separates adjacent labels on a sloped package", () => {
  const result = parseLabel([[
    line("効能·効果", 10, 10, 120), line("保湿", 14, 132),
    line("用法·用量", 48, 10, 120), line("説明書をご確認ください。", 51, 145),
    line("使用期限：2027年12月23日", 106),
  ]]);
  assert.equal(result.purpose.value, "保湿");
  assert.equal(result.instructions.value, "説明書をご確認ください。");
  assert.equal(result.expiryDate.value, "2027-12-23");
});

test("rejects ambiguous dates, MFG/EXP pairs and incomplete dates", () => {
  for (const text of ["03/2502/28", "2028-01", "02/28", "2026.02.29", "11/10/2028", "2027-01-11 2029-01-11"]) {
    assert.equal(readExpiry(text), undefined);
  }
  assert.equal(readExpiry("2028.02.29"), "2028-02-29");
  assert.equal(readExpiry("20290213"), "2029-02-13");
  assert.equal(readExpiry("24/02/2028"), "2028-02-24");
  for (const text of ["MFG / EXP 03/25 02/28", "2027.12.31", "MFG 2027.12.31", "LOT 20271231"]) {
    assert.equal(parseLabel([[line(text)]]).expiryDate, undefined);
  }
});

test("accepts English fields and discards conflicting data across sides", () => {
  const front = [line("Product Name: Sample Cream"), line("Purpose: Hand care", 60), line("Directions: Read the label.", 120), line("EXP 2029-12-31", 180)];
  assert.equal(parseLabel([front]).instructions.value, "Read the label.");
  const result = parseLabel([front, [line("EXP 2030/12/31"), line("Product name: Another Product", 60)]]);
  assert.equal(result.expiryDate, undefined);
  assert.equal(result.name, undefined);
  assert.equal(result.purpose.value, "Hand care");
});

test("does not turn an address, ingredients or uncertain print into a product", () => {
  for (const text of ["東京都○○区1-3-28お問合せ先012-123-456", "LOT 123456", "02/2029", "Ingredients: water", "제조일자 2026년 12월 15일", "http://example.com"]) {
    assert.equal(parseLabel([[line(text)]]).name, undefined);
  }
  assert.deepEqual(parseLabel([[line("사용법: 확인 필요", 0, 0, 200, 50, 0.64)]]), {});
  assert.deepEqual(parseLabel([[line("Adapalene"),line("CREAM", 70, 0, 220, 60),line("Indications, Dosage and Administration, Contra-Indications", 160)]]), {});
});

test("translates complete labelled purposes while preserving Japanese, Vietnamese, Chinese and English OCR", () => {
  for (const [label, original, translation, lang] of [
    ["効能・効果", "吹き出物、ニキビ", "뾰루지, 여드름", "ja"],
    ["効能·効果", "吹き出物、二キビ", "뾰루지, 여드름", "ja"],
    ["用途", "手の保湿", "손 보습", "ja"],
    ["Công dụng", "Dưỡng ẩm da tay", "손 보습", "vi"],
    ["Chỉ định", "Trị mụn trứng cá", "여드름 치료", "vi"],
    ["【适应症】", "用于治疗痤疮", "여드름 치료", "zh"],
    ["【適應症】", "手部保濕", "손 보습", "zh-Hant"],
    ["功效", "手部保湿", "손 보습", "zh"],
    ["Uses", "Hand care", "손 관리", "en"],
    ["Indications for use", "For the treatment of acne.", "여드름 치료", "en"],
  ]) {
    const text = label + ": " + original;
    const reading = parseLabel([[line(text)]]);
    assert.equal(reading.purpose?.value, original, label);
    assert.equal(purposeLanguage(original, text), lang);
    assert.equal(translateKnownPurpose(original), translation);
  }
});

test("doesn't translate fragments, infer purpose from a brand, or turn warnings into indications", () => {
  for (const text of ["not for acne", "ニキビ以外", "acne, avoid contact with eyes", "Không trị mụn", "止痛、其他", "skin care 15%", "사용자 작성"]) {
    assert.equal(translateKnownPurpose(text), undefined);
  }
  for (const text of ["Tác dụng phụ: Đau đầu", "Chống chỉ định: Đau đầu", "禁忌：头痛", "Cảnh báo: Ho", "Product Name: Hand care", "Differin", "Ingredients: Adapalene"]) {
    assert.equal(parseLabel([[line(text)]]).purpose, undefined, text);
  }
  assert.equal(purposeLanguage("보습", "보습"), undefined);
  assert.equal(parseLabel([[line("用途"), line("手部保湿", 51, 0, 310, 48)]]).name, undefined);
  assert.equal(parseLabel([[line("Uses: Acne")], [line("Purpose: Pain relief")]]).purpose, undefined);
});

test("Vietnamese labels keep the original directions and reject dates of manufacture", () => {
  const result = parseLabel([[line("Tên sản phẩm: Kem A"), line("Cách dùng: Đọc hướng dẫn.", 60), line("HSD: 31/12/2028", 120)]]);
  assert.equal(result.name.value, "Kem A");
  assert.equal(result.instructions.value, "Đọc hướng dẫn.");
  assert.equal(result.expiryDate.value, "2028-12-31");
  assert.equal(parseLabel([[line("NSX: 2025.12.31")]]).expiryDate, undefined);
});

test("removed photos contribute no readings and retained photos keep the correct source", () => {
  const front = [line("Product name: Demo A")];
  const back = [line("用途：手の保湿"), line("Directions: See label", 60)];
  const extra = [line("EXP 2028-12-31")];
  assert.equal(parseLabel([front, back, extra]).purpose.index, 1);
  assert.deepEqual(parseLabel([front, extra]), {
    name: { value: "Demo A", index: 0 },
    expiryDate: { value: "2028-12-31", index: 1 },
  });
  assert.equal(parseLabel([back, extra]).purpose.index, 0);
  assert.equal(parseLabel([front, back]).expiryDate, undefined);
  assert.deepEqual(parseLabel([]), {});
});
