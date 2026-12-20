import { expect, test } from "@playwright/test";

test("name and purpose can be compared independently without losing the product variant", async ({ page, baseURL }) => {
  await page.route("**/*", route => route.request().url().startsWith(baseURL + "/")
    ? route.continue() : route.abort());
  const original = "サナ なめらか本舗リンクルアイクリーム N 20g";
  const translated = "사나 나메라카혼포 링클 아이크림 N 20g";
  const pages = [[original, "用途：手の保湿"].map((text, index) => ({
    text, score: 0.93, poly: [[0, index * 60], [500, index * 60], [500, index * 60 + 30], [0, index * 60 + 30]],
  }))];
  await page.route("**/ocr-runtime/scan.js", route => route.fulfill({
    contentType: "application/javascript",
    body: `self.onmessage = () => self.postMessage(${JSON.stringify({ pages })});`,
  }));
  await page.goto("/cards/new", { waitUntil: "networkidle" });
  await page.locator("#card-photo").setInputFiles("public/igemwoyak-wordmark.png");
  const name = page.locator("input[name=name]");
  const source = page.locator("input[name=originalName]");
  const purpose = page.locator("textarea[name=purpose]");
  const compare = page.getByRole("group", { name: "제품명 번역" });
  const confirmation = page.getByRole("checkbox", { name: /자동 입력된/ });
  await expect(name).toHaveValue(translated);
  await expect(source).toHaveValue(original);
  await expect(compare).toContainText(original);
  await expect(purpose).toHaveValue("손 보습");
  await confirmation.check();
  await compare.getByRole("button", { name: "원문으로 바꾸기" }).tap();
  await expect(confirmation).not.toBeChecked();
  await expect(name).toHaveValue(original);
  await expect(source).toHaveCount(0);
  await expect(compare).toContainText(translated);
  await expect(purpose).toHaveValue("손 보습");
  await compare.getByRole("button", { name: "한국어로 바꾸기" }).tap();
  await expect(name).toHaveValue(translated);
  await page.getByRole("group", { name: "용도 번역" }).getByRole("button").tap();
  await expect(purpose).toHaveValue("手の保湿");
  await expect(name).toHaveValue(translated);
  await name.fill("직접 입력한 이름");
  await page.getByRole("button", { name: "앞면 빼기" }).tap();
  await expect(name).toHaveValue("직접 입력한 이름");
  await expect(source).toHaveCount(0);
  await expect(compare).toHaveCount(0);
});
