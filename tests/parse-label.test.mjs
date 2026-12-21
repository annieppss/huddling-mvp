import assert from "node:assert/strict";
import test from "node:test";
import { parseLabel, readExpiry } from "../app/cards/parse-label.ts";

import { labelLanguage, translateKnownPurpose } from "../app/cards/translate-purpose.ts";
import { translateKnownName, validNameTranslation } from "../app/cards/translate-product-name.ts";
import { formatProductTitle, readProductTitle, productKind, PRODUCT_KINDS } from "../app/cards/product-title.ts";

test("private filing labels round-trip independently from original titles and drug classification", () => {
  for (const kind of PRODUCT_KINDS) {
    assert.deepEqual(readProductTitle(formatProductTitle("", undefined, kind)), { name: "", kind });
    assert.deepEqual(readProductTitle(formatProductTitle("제품", "Produit", kind)), { name: "제품", originalName: "Produit", kind });
  }
  assert.equal(productKind({ name: "보습 MD크림" }), "MD 크림");
  assert.equal(productKind({ name: "비타민 정" }), "미분류");
  assert.equal(productKind({ name: "핸드크림", kind: "기타" }), "기타");
  assert.equal(productKind({ name: "연고 A" }), "연고");
  assert.equal(readProductTitle("a\n제품 종류 · 다른 값").name, "a\n제품 종류 · 다른 값");
});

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

test("finds an unlabelled Japanese product and size on any photo, even behind a brand", () => {
  const front = [line("SANA")];
  const back = [
    line("サナ　なめらか本舗リンクルアイクリーム　N　20g", 0, 0, 490, 32, 0.929),
    line("株式会社ノエビア", 40),
    line("お肌に異常が生じていないかよく注意して使用", 80),
  ];
  for (const [index, pages] of [[0, [back]], [1, [front, back]], [2, [front, front, back]]]) {
    assert.deepEqual(parseLabel(pages), {
      name: { value: "サナ なめらか本舗リンクルアイクリーム N 20g", index },
    });
  }
  const lotion = [line("みどり 保湿化粧水 150mL")];
  assert.equal(parseLabel([[], lotion]).name.value, "みどり 保湿化粧水 150mL");
  assert.deepEqual(parseLabel([front, lotion, back]), {});
  assert.equal(parseLabel([back, [line("販売名：テスト")]]).name.value, "テスト");
});

test("marks a vertical category with one nearby logo as partial and never invents directions", () => {
  const kind = line("イジングクアアイクリーム", 410, 640, 78, 340, 0.95);
  const logo = line("SANA", 946, 743, 98, 40, 0.887);
  const front = [kind, line("豆乳発酵液（保湿成分）", 530, 790, 40, 160), logo];
  assert.deepEqual(parseLabel([front]), { name: { value: "SANA アイクリーム", index: 0, partial: true } });
  assert.deepEqual(parseLabel([[kind], [logo]]), {});
  assert.deepEqual(parseLabel([[kind, { ...logo, score: 0.6 }]]), {});
  assert.deepEqual(parseLabel([[kind, { ...logo, text: "LOT" }]]), {});
  assert.deepEqual(parseLabel([[kind, line("SANA", 946, 0, 98, 40, 0.887)]]), {});
  const back = [line("テスト アイクリーム 20g")];
  assert.deepEqual(parseLabel([front, back]), { name: { value: "テスト アイクリーム 20g", index: 1 } });
});

test("does not promote unrelated text, detached field values or doubtful package titles", () => {
  for (const text of ["お肌に使うクリーム 20g", "株式会社テストクリーム 20g", "成分 乳液 120ml", "アイクリーム", "内容量 20g", "お客様相談室0120-081-937"]) {
    assert.deepEqual(parseLabel([[], [line(text)]]), {});
  }
  const title = "テスト アイクリーム N 20g";
  assert.deepEqual(parseLabel([[], [line(title, 0, 0, 390, 30, 0.86)]]), {});
  assert.deepEqual(parseLabel([[line("用途"), line(title, 40)]]), { purpose: { value: title, index: 0 } });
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

test("translates product names from Japanese, English, Chinese and Vietnamese without inventing uses", () => {
  for (const [label, original, translation] of [
    ["販売名", "サナ なめらか本舗リンクルアイクリーム N 20g", "사나 나메라카혼포 링클 아이크림 N 20g"],
    ["製品名", "ＳＡＮＡ　アイクリーム", "사나 아이크림"],
    ["Product name", "Differin Cream 0.1% 30 g", "디페린 크림 0.1% 30 g"],
    ["Product name", "PAIR ACNE CREAM W", "페어 아크네 크림 W"],
    ["Product name", "Angel HAND CREAM 50mL", "Angel 핸드크림 50mL"],
    ["产品名称", "保湿霜 40g", "보습 크림 40g"],
    ["產品名稱", "護手霜", "핸드크림"],
    ["Tên sản phẩm", "Kem dưỡng da tay 30ml", "핸드크림 30ml"],
    ["Tên sản phẩm", "Kem dưỡng mắt", "아이크림"],
  ]) {
    const result = parseLabel([[line(label + ": " + original)]]);
    assert.deepEqual(result, { name: { value: original, index: 0 } });
    assert.equal(translateKnownName(result.name.value), translation);
  }
  for (const name of ["모약 크림 10g", "Angel", "Cremex", "Sanalite", ""]) {
    assert.equal(translateKnownName(name), undefined);
  }
});

test("rejects changes to product strengths, variants or amounts from a device translator", () => {
  const source = "Sample N 0.1% 30g";
  assert.equal(validNameTranslation(source, "샘플 N 0.1% 30 g"), true);
  for (const value of ["샘플 0.1% 30g", "샘플 N 1% 30g", "샘플 N 0.1% 30mg", "샘플 N 0.1% 30g\n추가", source]) {
    assert.equal(validNameTranslation(source, value), false);
  }
});

test("round-trips bilingual product titles without changing legacy names or exporting the original", () => {
  const card = { name: "사나 아이크림", originalName: "SANA アイクリーム" };
  assert.deepEqual(readProductTitle(formatProductTitle(card.name, card.originalName)), card);
  for (const name of ["", "임의 · 이름", "이름 (원문)", "기존\n여러 줄"]) {
    assert.deepEqual(readProductTitle(formatProductTitle(name)), { name });
  }
  assert.equal(formatProductTitle("", card.originalName), "");
  assert.equal(formatProductTitle(card.name, card.name), card.name);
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
    assert.equal(labelLanguage(original, text), lang);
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
  assert.equal(labelLanguage("보습", "보습"), undefined);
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

test("reads a bilingual hand cream across sloped lines instead of selecting the largest logo", () => {
  // Lettering and coordinates from the two OCR readings, without the photographs.
  const front = [
    line("CAUDALÍE", 218, 348, 481, 125),
    line("Vinotherapist™M", 738, 413, 313, 54),
    line("Crème Réparatrice", 822, 425, 337, 46),
    line("Mains & Ongles", 866, 429, 280, 42),
    line("Nourrit, répare & protège.", 912, 432, 377, 37),
    { text: "Hand & Nail", score: 0.998, poly: [[441,983],[664,953],[669,997],[446,1028]] },
    { text: "Repairing Cream", score: 0.999, poly: [[446,1026],[745,984],[751,1030],[453,1072]] },
    line("Nourishes, repairs & protects.", 1070, 449, 420, 40),
    line("80mL-1 FI. Oz.", 1293, 503, 256, 50, 0.828),
  ];
  const back = [
    line("Nourrit, répare et protège", 360), line("les mains sèches.", 387),
    line("Nourishes, repairs & protects", 415), line("dry hands.", 435),
    line("Ingredients: Aqua", 700), line("12M", 1100),
  ];
  const name = "CAUDALÍE Vinotherapist Hand & Nail Repairing Cream";
  const purpose = "Nourishes, repairs & protects dry hands.";
  assert.equal(labelLanguage(name, name), "en");
  assert.deepEqual(parseLabel([front]), { name: { value: name, index: 0 } });
  for (const pages of [[front, back], [back, front]]) {
    const result = parseLabel(pages);
    assert.deepEqual(result, {
      name: { value: name, index: pages.indexOf(front) },
      purpose: { value: purpose, index: pages.indexOf(back) },
    });
    assert.equal(translateKnownName(result.name.value), "꼬달리 비노테라피스트 리페어링 핸드크림 (네일 겸용)");
    assert.equal(translateKnownPurpose(result.purpose.value), "건조한 손의 영양 공급, 회복 및 보호");
  }
});

test("recognizes equivalent French and English hand cream labels on other brands", () => {
  for (const [parts, expected] of [
    [["Hand and Nail", "Repairing Cream"], "리페어링 핸드크림 (네일 겸용)"],
    [["Hand & Nail Cream"], "핸드크림 (네일 겸용)"],
    [["HAND&NAIL", "REPAIRING CREAM"], "리페어링 핸드크림 (네일 겸용)"],
    [["Crème Réparatrice", "Mains & Ongles"], "리페어링 핸드크림 (네일 겸용)"],
    [["Creme Reparatrice Mains et Ongles"], "리페어링 핸드크림 (네일 겸용)"],
    [["Hand Cream"], "핸드크림"],
    [["Hand & Nail", "Repairing Cream 30mL"], "리페어링 핸드크림 (네일 겸용) 30mL"],
  ]) {
    const result = parseLabel([[line("ACME", 0, 0, 300, 80), ...parts.map((s,i) => line(s, 140 + 40*i))]]);
    assert.equal(result.name.value, "ACME " + parts.join(" "));
    assert.equal(translateKnownName(result.name.value), "ACME " + expected);
    assert.equal(result.purpose, undefined);
  }
  assert.equal(translateKnownName("Caudalie Hand & Nail Repairing Cream 30mL"), "꼬달리 리페어링 핸드크림 (네일 겸용) 30mL");
  const french = parseLabel([[line("Nourrit, répare et protège"), line("les mains sèches.", 40)]]);
  assert.equal(labelLanguage(french.purpose.value, ""), "fr");
  assert.equal(translateKnownPurpose(french.purpose.value), "건조한 손의 영양 공급, 회복 및 보호");
});

test("does not merge unrelated print, override explicit fields or infer drug information", () => {
  assert.deepEqual(parseLabel([[line("Hand Cream"), line("80mL", 40), line("12M", 80)]]),
    { name: { value: "Hand Cream", index: 0 } });
  const part = line("Hand & Nail");
  const cream = line("Repairing Cream", 40);
  for (const pages of [
    [[part], [cream]], [[part, line("Repairing Cream", 400)]],
    [[part, line("Repairing Cream", 40, 560)]], [[part, { ...cream, score: 0.6 }]],
    [[line("Not for Hand & Nail"), cream]], [[part, line("Serum", 40)]],
    [[line("Uses: Hand & Nail"), cream]], [[line("Ingredients: Hand & Nail Repairing Cream")]],
  ]) assert.doesNotMatch(parseLabel(pages).name?.value ?? "", /hand.*cream/i);
  for (const text of ["dry hands.", "Nourishes, repairs & protects.", "Not for dry hands.", "Crème", "PDRN", "MD Cream"]) {
    assert.equal(parseLabel([[line(text)]]).purpose, undefined);
  }
  const explicit = [line("Product Name: My Cream"), line("Uses: Hand care", 50)];
  const description = [part, cream, line("Nourishes, repairs & protects dry hands.", 100)];
  assert.deepEqual(parseLabel([description, explicit]), parseLabel([[], explicit]));
  assert.deepEqual(parseLabel([description, explicit, [line("Product Name: Other Cream"), line("Uses: Other", 50)]]), {});
});
