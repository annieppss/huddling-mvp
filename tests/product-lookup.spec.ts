import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const file = "public/igemwoyak-wordmark.png";
const code = "3522931033614";
const product = {
  source: "Open Beauty Facts", name: "Example Hand Cream",
  url: "https://world.openbeautyfacts.org/product/" + code, detail: "30 ml · " + code,
};

async function scan(page: Page, codes: string[][], automatic = false) {
  await page.addInitScript(enabled => {
    if (enabled) localStorage.setItem("igemoyak:barcode-search:v1", "yes");
  }, automatic);
  const pages = codes.map(() => [{
    text: "제품명: 예시크림", score: 0.99, poly: [[0, 0], [300, 0], [300, 50], [0, 50]],
  }]);
  await page.route("**/ocr-runtime/scan.js", route => route.fulfill({
    contentType: "application/javascript",
    body: "self.onmessage = () => self.postMessage(" + JSON.stringify({ pages, codes }) + ")",
  }));
  await page.route("https://**/*", route => route.abort());
  await page.goto("/cards/new", { waitUntil: "networkidle" });
  await page.locator("#card-photo").setInputFiles(codes.map(() => file));
  await expect(page.locator("input[name=name]")).toHaveValue("예시크림");
}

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
    [{ code: "00000000" }, baseURL!, 400],
    [{ name: "a".repeat(550) }, baseURL!, 413],
  ] as const) {
    const response = await request.post("/api/products", { headers: { origin }, data });
    expect(response.status()).toBe(status);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
});
