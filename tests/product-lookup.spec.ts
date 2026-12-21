import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const file = "public/igemwoyak-wordmark.png";
const code = "3522931033614";
const product = {
  source: "Open Beauty Facts", name: "Example Hand Cream",
  url: "https://world.openbeautyfacts.org/product/" + code, detail: "30 ml · " + code,
};
const drug = {
  source: "식약처", name: "가상제품 10밀리그램", itemSeq: "123456789",
  url: "https://nedrug.mfds.go.kr/pbp/CCBBB01/getItemDetail?itemSeq=123456789",
  detail: "테스트 업체 · 123456789",
};
const guide = {
  status: "found", itemSeq: drug.itemSeq, name: "가상제품10밀리그램",
  purpose: "테스트용 효능 문구", instructions: "사용법 첫 문단\n사용법 다음 문단",
};

test("a newly discovered brand uses on-device Korean translation only for untouched fields", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, "Translator", { configurable: true, value: {
      availability: async () => "available",
      create: async () => ({
        translate: async (text: string) => text === "Apply to hands." ? "손에 펴 발라요." : "보습",
        destroy() {},
      }),
    } });
  });
  const cosmetic = {
    source: "브랜드 공식", name: "Caudalie Example Hand Cream", detail: "꼬달리 · Example",
    url: "https://en.caudalie.com/p/111/example.html", live: true, viaDaum: true,
    guide: { language: "en", purpose: "For dry hands", instructions: "Apply to hands." },
  };
  await page.route("**/api/products", route => route.fulfill({
    json: { products: [cosmetic], links: [], unavailable: false },
  }));
  await scan(page, [[]]);
  const purpose = page.locator("textarea[name=purpose]");
  await purpose.fill("직접 지운 값");
  await purpose.fill("");
  await page.getByText("제품명으로 직접 찾기").tap();
  await page.getByRole("button", { name: "이름으로 검색" }).tap();
  await page.getByRole("button", { name: "이 제품이 맞아요" }).tap();
  await expect(page.locator("textarea[name=instructions]")).toHaveValue("손에 펴 발라요.");
  await expect(page.getByText("Apply to hands.")).toBeVisible();
  await expect(purpose).toBeEmpty();
  await page.getByRole("button", { name: "선택 취소" }).tap();
  await expect(page.locator("textarea[name=instructions]")).toBeEmpty();
});

async function scan(page: Page, codes: string[][], automatic = false, lines: string[] = []) {
  await page.addInitScript(enabled => {
    if (enabled) localStorage.setItem("igemoyak:barcode-search:v1", "yes");
  }, automatic);
  const pages = codes.map(() => ["제품명: 예시크림", ...lines].map((text, index) => ({
    text, score: 0.99, poly: [[0, index * 60], [300, index * 60], [300, index * 60 + 50], [0, index * 60 + 50]],
  })));
  await page.route("**/ocr-runtime/scan.js", route => route.fulfill({
    contentType: "application/javascript",
    body: "self.onmessage = () => self.postMessage(" + JSON.stringify({ pages, codes }) + ")",
  }));
  await page.route("https://**/*", route => route.abort());
  await page.goto("/cards/new", { waitUntil: "networkidle" });
  await page.locator("#card-photo").setInputFiles(codes.map(() => file));
  await expect(page.locator("input[name=name]")).toHaveValue("예시크림");
}

test("automatic name search needs separate consent, ignores edits and checks barcode conflicts", async ({page}) => {
  const sent: unknown[] = [];
  await page.route("**/api/products", route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { products: [{
      source:"브랜드 공식", name:"예시크림", viaDaum:true, live:true, packageCodes:["000"],
      guide:{language:"ko",purpose:"잘못된 용도",instructions:"잘못된 설명"},
    }], links: [], unavailable:false } });
  });
  await scan(page, [[code]]);
  expect(sent).toEqual([]);
  await page.getByText("번역·검색 설정").tap();
  await page.getByRole("switch",{name:"제품 정보 자동 검색"}).check();
  await page.getByText("번역·검색 설정").tap();
  await expect(page.getByText(/같은 제품의 공식 안내를 확인하지/)).toBeVisible();
  await expect(page.locator("[name=instructions]")).toBeEmpty();
  await page.locator("input[name=name]").fill("직접 쓴 이름");
  await expect(page.getByRole("region",{name:"제품 검색"})).toHaveCount(0);
  expect(sent).toEqual([{autoName:"예시크림"}]);
});

test("a late guide fills only untouched fields, removing a photo clears automatic suggestions", async ({page}) => {
  let release = () => {};
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/products", async route => {
    await wait;
    await route.fulfill({ json: { products: [{
      source:"브랜드 공식", name:"예시크림", viaDaum:true, live:true, url:"https://example.org",
      guide:{language:"ko",purpose:"용도",instructions:"공식 설명"},
    }], links: [], unavailable:false } });
  });
  await scan(page, [[]]);
  await page.getByText("번역·검색 설정").tap();
  await page.getByRole("switch",{name:"제품 정보 자동 검색"}).check();
  await page.getByText("번역·검색 설정").tap();
  await page.locator("[name=purpose]").fill("내가 적은 용도");
  release();
  await expect(page.locator("[name=instructions]")).toHaveValue("공식 설명");
  await expect(page.locator("[name=purpose]")).toHaveValue("내가 적은 용도");
  await page.getByRole("button",{name:"앞면 빼기"}).tap();
  await expect(page.locator("[name=instructions]")).toBeEmpty();
  await expect(page.locator("[name=purpose]")).toHaveValue("내가 적은 용도");
});

test("a single opt-in sends one deduplicated code and applying or undoing changes only the name", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/products", route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { products: [product], links: [], unavailable: false } });
  });
  await scan(page, [[code], [code]]);
  const toggle = page.getByRole("switch", { name: "바코드 자동 검색" });
  await expect(toggle).not.toBeChecked();
  await page.locator("textarea[name=purpose]").fill("내가 적은 용도");
  const checked = page.getByRole("checkbox", { name: /자동 입력된/ });
  await checked.check();
  expect(sent).toEqual([]);
  await toggle.check();
  const name = page.locator("input[name=name]");
  const accept = page.getByRole("button", { name: "이 제품이 맞아요" });
  await expect(accept).toBeVisible();
  await expect(name).toHaveValue("예시크림");
  await accept.tap();
  await expect(checked).not.toBeChecked();
  await expect(name).toHaveValue("Example 핸드크림");
  await expect(page.locator("input[name=originalName]")).toHaveValue(product.name);
  await expect(page.locator("textarea[name=purpose]")).toHaveValue("내가 적은 용도");
  await expect(page.locator("select[name=category]")).toHaveValue("모름");
  await page.getByRole("button", { name: "선택 취소" }).tap();
  await expect(name).toHaveValue("예시크림");
  await accept.tap();
  await page.getByRole("button", { name: "뒷면 빼기" }).tap();
  await expect(name).toHaveValue("예시크림");
  await expect(toggle).toBeChecked();
  await expect(accept).toBeVisible();
  expect(sent).toEqual([{ code }, { code }]);
});

test("a new scan stays local when codes conflict and name lookup requires an explicit action", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/products", route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { products: [], links: [], unavailable: false } });
  });
  await scan(page, [[code, "3522930003649"]], true);
  await expect(page.getByText(/여러 바코드/)).toBeVisible();
  await page.getByRole("button", { name: "제품명으로 검색" }).tap();
  const query = page.getByRole("textbox", { name: "제품명으로 검색" });
  await expect(query).toHaveValue("예시크림");
  await query.fill("테스트 브랜드");
  expect(sent).toEqual([]);
  await query.press("Enter");
  await expect(page.getByText(/일치하는 제품을 찾지/)).toBeVisible();
  await expect(page.locator("input[name=name]")).toHaveValue("예시크림");
  expect(sent).toEqual([{ name: "테스트 브랜드" }]);
});

test("manual clearing during a lookup wins over late results", async ({ page }) => {
  let release: () => void = () => {};
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/products", async route => {
    await wait;
    await route.fulfill({ json: { products: [product], links: [], unavailable: false } });
  });
  const request = page.waitForRequest("**/api/products");
  await scan(page, [[code]], true);
  await request;
  const name = page.locator("input[name=name]");
  await name.fill("");
  release();
  await expect(page.getByRole("region", { name: "제품 검색" })).toHaveCount(0);
  await expect(name).toHaveValue("");
});

test("removing the only photo while searching discards the response", async ({ page }) => {
  let release: () => void = () => {};
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/products", async route => {
    await wait;
    await route.fulfill({ json: { products: [product], links: [], unavailable: false } });
  });
  const request = page.waitForRequest("**/api/products");
  await scan(page, [[code]], true);
  await request;
  await page.getByRole("button", { name: "앞면 빼기" }).tap();
  release();
  await expect(page.getByRole("region", { name: "제품 검색" })).toHaveCount(0);
  await expect(page.locator("input[name=name]")).toHaveValue("");
});

test("the search route rejects photos, invalid codes and unrelated origins before fetching anything", async ({ request, baseURL }) => {
  for (const [data, origin, status] of [
    [{ code }, "https://example.com", 403],
    [{ code, photo: "private" }, baseURL!, 400],
    [{ name: "제품명\n환자 정보" }, baseURL!, 400],
    [{ itemSeq: "12" }, baseURL!, 400],
    [{ itemSeq: drug.itemSeq, photo: "private" }, baseURL!, 400],
    [{ itemSeq: drug.itemSeq }, "https://example.com", 403],
    [{ code: "00000000" }, baseURL!, 400],
    [{ name: "a".repeat(550) }, baseURL!, 413],
  ] as const) {
    const response = await request.post("/api/products", { headers: { origin }, data });
    expect(response.status()).toBe(status);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
});

test("only the confirmed drug receives its own editable guide and saving requires review", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/products", route => {
    const body = route.request().postDataJSON();
    sent.push(body);
    const other = { ...drug, name: "가상제품 20밀리그램", itemSeq: "111222333", url: drug.url.replace("123456789", "111222333") };
    return route.fulfill({ json: body.itemSeq ? guide : { products: [other, drug], links: [], unavailable: false } });
  });
  await scan(page, [[]]);
  await page.getByText("제품명으로 직접 찾기").tap();
  await page.getByRole("button", { name: "이름으로 검색" }).tap();
  const confirm = page.getByRole("checkbox", { name: /자동 입력된/ });
  const purpose = page.locator("textarea[name=purpose]");
  const instructions = page.locator("textarea[name=instructions]");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(instructions).toBeEmpty();
  await confirm.check();
  expect(sent).toEqual([{ name: "예시크림" }]);
  await page.getByRole("article").filter({ hasText: drug.name }).getByRole("button").tap();
  await expect(purpose).toHaveValue(guide.purpose);
  await expect(instructions).toHaveValue(guide.instructions);
  expect(sent).toEqual([{ name: "예시크림" }, { itemSeq: drug.itemSeq }]);
  await expect(page.getByText("식약처 e약은요 · 자동 입력")).toHaveCount(2);
  await expect(page.getByRole("group", { name: "용도 번역" })).toHaveCount(0);
  await expect(page.locator("select[name=category]")).toHaveValue("모름");
  await expect(page.getByRole("switch", { name: "유통기한을 몰라요" })).toBeChecked();
  await expect(confirm).not.toBeChecked();
  await expect(confirm).toHaveJSProperty("required", true);
  const save = page.getByRole("button", { name: "내 약장에 저장" });
  await expect(save).toBeInViewport({ ratio: 1 });
  await save.tap();
  await expect(confirm).toBeFocused();
  await expect(confirm).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(/대조한 뒤 체크/)).toBeVisible();
  await confirm.check();
  await expect(page.getByText(/대조한 뒤 체크/)).toBeHidden();
  await instructions.fill("직접 고친 쓰는 법");
  await expect(confirm).not.toBeChecked();
  await page.getByRole("button", { name: "선택 취소" }).tap();
  await expect(purpose).toBeEmpty();
  await expect(instructions).toHaveValue("직접 고친 쓰는 법");
  await expect(page.locator("input[name=name]")).toHaveValue("예시크림");
});

test("the official guide only fills missing fields and leaves printed information intact", async ({ page }) => {
  await page.route("**/api/products", route => route.fulfill({
    json: route.request().postDataJSON().itemSeq ? guide : { products: [drug], links: [] },
  }));
  await scan(page, [[code]], true, ["효능·효과: 건조한 손 보습", "사용기한: 2028-05-01"]);
  const purpose = page.locator("textarea[name=purpose]");
  await expect(purpose).toHaveValue("건조한 손 보습");
  await page.getByRole("button", { name: "이 제품이 맞아요" }).tap();
  await expect(page.locator("textarea[name=instructions]")).toHaveValue(guide.instructions);
  await expect(purpose).toHaveValue("건조한 손 보습");
  await expect(page.locator("input[name=expiryDate]")).toHaveValue("2028-05-01");
  await expect(page.getByText("식약처 e약은요 · 자동 입력")).toHaveCount(1);
});

test("late guides respect intentional edits and clearing, and a new name removes suggestions", async ({ page }) => {
  let release: () => void = () => {};
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/products", async route => {
    if (!route.request().postDataJSON().itemSeq) return route.fulfill({ json: { products: [drug], links: [] } });
    await wait;
    return route.fulfill({ json: guide });
  });
  await scan(page, [[code]], true);
  await page.getByRole("button", { name: "이 제품이 맞아요" }).tap();
  await expect(page.getByText(/식약처에서 용도와/)).toBeVisible();
  const purpose = page.locator("textarea[name=purpose]");
  const instructions = page.locator("textarea[name=instructions]");
  await purpose.fill("직접 입력");
  await purpose.clear();
  release();
  await expect(instructions).toHaveValue(guide.instructions);
  await expect(purpose).toBeEmpty();
  await page.locator("input[name=name]").fill("다른 제품");
  await expect(instructions).toBeEmpty();
  await expect(page.getByText(/식약처 e약은요/)).toHaveCount(0);
});

test("an unavailable guide can be retried and a different strength or code never fills the record", async ({ page }) => {
  const guides = [{ status: "unavailable" }, { ...guide, name: "가상제품 20밀리그램" }, { ...guide, itemSeq: "999999999" }, guide];
  await page.route("**/api/products", route => route.fulfill({
    json: route.request().postDataJSON().itemSeq ? guides.shift() : { products: [drug], links: [] },
  }));
  await scan(page, [[code]], true);
  const accept = page.getByRole("button", { name: "이 제품이 맞아요" });
  await accept.tap();
  await page.getByRole("button", { name: "다시 불러오기" }).tap();
  for (let i = 0; i < 2; i++) {
    await expect(page.getByText(/일치하는 식약처 안내/)).toBeVisible();
    await expect(page.locator("input[name=name]")).toHaveValue(drug.name);
    await expect(page.locator("textarea[name=purpose]")).toBeEmpty();
    await expect(page.locator("textarea[name=instructions]")).toBeEmpty();
    await page.getByRole("button", { name: "선택 취소" }).tap();
    await accept.tap();
  }
  await expect(page.locator("textarea[name=purpose]")).toHaveValue(guide.purpose);
  await page.getByRole("button", { name: "앞면 빼기" }).tap();
  await expect(page.locator("textarea[name=purpose]")).toBeEmpty();
  await expect(page.locator("textarea[name=instructions]")).toBeEmpty();
});
