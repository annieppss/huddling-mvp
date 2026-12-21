import { expect, test } from "@playwright/test";

test("landing opens a real local scan and the example designer without visiting the cabinet", async ({ page }) => {
  test.setTimeout(90000);
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await page.goto("/");
  const demo = page.getByRole("link", { name: "예시 체험하기" });
  await expect(demo).toHaveCount(2);
  expect(requests.some(url => url.includes("/ocr-runtime/"))).toBe(false);
  await demo.first().tap();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole("heading", { name: "제품명을 한국어로 옮겼어요" })).toBeVisible({ timeout: 75000 });
  expect(requests.some(url => url.endsWith("/ocr-runtime/scan.js"))).toBe(true);
  const name = page.getByRole("textbox").first();
  const japanese = "サナ なめらか本舗リンクルアイクリーム N 20g";
  await expect(page.getByRole("main").getByText(japanese)).toBeVisible();
  await expect(name).toHaveValue("사나 나메라카혼포 링클 아이크림 N 20g");
  await page.getByRole("button", { name: "원문 사용" }).tap();
  await expect(name).toHaveValue(japanese);
  await expect(page.getByRole("heading", { name: "제품명을 원문으로 보고 있어요" })).toBeVisible();
  await expect(page.getByText("사나 나메라카혼포 링클 아이크림 N 20g")).toBeVisible();
  await page.getByRole("button", { name: "번역 사용" }).tap();
  await name.fill("선물용 아이크림");
  await expect(page.getByRole("button", { name: "공유 카드 꾸미기" })).toHaveCount(0);
  await page.getByRole("button", { name: "예시 약장에 저장해 보기" }).tap();
  await expect(page.getByRole("heading", { name: "예시 약장에 저장했어요" })).toBeVisible();
  await page.getByRole("button", { name: /선물용 아이크림/ }).tap();
  await expect(page.getByRole("main").getByText("원문 · " + japanese)).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: "눈가 보습" })).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: "쓰는 법" })).toBeVisible();
  await page.getByRole("button", { name: "공유 카드 꾸미기" }).tap();
  const editor = page.getByRole("dialog", { name: "공유 카드 꾸미기" });
  await editor.getByRole("button", { name: "스티커", exact: true }).tap();
  await editor.getByRole("button", { name: "다람쥐 람이", exact: true }).tap();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    editor.getByRole("button", { name: /^(파일로|PNG) 내려받기$/ }).tap(),
  ]);
  expect(download.suggestedFilename()).toBe("예시-모약기록.png");
  await editor.getByRole("button", { name: "꾸미기 닫기" }).tap();
  await expect(page.getByRole("heading", { name: "선물용 아이크림" })).toBeVisible();
  expect(requests.some(url => /supabase\.|\/(auth|storage|rest)\/v1\//.test(url))).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem("igemwoyak.cabinet.guide-seen"))).toBeNull();
  await page.getByRole("link", { name: "내 약장 시작하기" }).tap();
  await expect(page.locator("dialog.cabinet-guide[open]")).toBeVisible();
});

test("a skipped scan is labelled and does not retain edits on the next visit", async ({ page }) => {
  await page.route("**/ocr-runtime/scan.js", route => route.fulfill({
    contentType: "application/javascript", body: "self.onmessage = () => {};",
  }));
  await page.goto("/");
  const open = page.getByRole("link", { name: "예시 체험하기" }).last();
  await open.tap();
  await page.getByRole("button", { name: "예시 결과로 바로 보기" }).tap();
  await expect(page.getByRole("heading", { name: /미리 준비한 예시 결과/ })).toBeVisible();
  await page.getByRole("textbox").first().fill("첫 체험에서만 보여요");
  await page.getByRole("button", { name: "예시 약장에 저장해 보기" }).tap();
  await expect(page.getByRole("button", { name: /첫 체험에서만/ })).toBeVisible();
  await page.getByRole("link", { name: "체험 닫기" }).tap();
  await open.tap();
  await page.getByRole("button", { name: "예시 결과로 바로 보기" }).tap();
  await expect(page.getByRole("textbox").first()).toHaveValue(/사나 나메라카혼포/);
});

test("failed OCR offers a retry and a separate, usable sample result", async ({ page }) => {
  await page.route("**/ocr-runtime/scan.js", route => route.abort());
  await page.goto("/demo");
  const retry = page.getByRole("button", { name: "다시 스캔하기" });
  await expect(retry).toBeVisible();
  await retry.tap();
  await expect(retry).toBeVisible();
  await page.getByRole("button", { name: "예시 결과로 바로 보기" }).tap();
  await expect(page.getByRole("heading", { name: /미리 준비한 예시 결과/ })).toBeVisible();
  await page.getByRole("button", { name: "예시 약장에 저장해 보기" }).tap();
  await page.getByRole("button", { name: /아이크림 앞면/ }).tap();
  await page.getByRole("button", { name: "공유 카드 꾸미기" }).tap();
  await expect(page.getByRole("button", { name: /^(파일로|PNG) 내려받기$/ })).toBeEnabled();
});
