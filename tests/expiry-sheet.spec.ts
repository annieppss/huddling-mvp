import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

function calendar(page: Page) {
  const sheet = page.locator("dialog.expiry-sheet");
  return {
    sheet,
    field: page.getByRole("button", { name: /^유통기한/ }),
    value: page.locator('input[name="expiryDate"]'),
    unknown: page.getByRole("switch", { name: "유통기한을 몰라요" }),
    grip: sheet.getByTestId("expiry-grip"),
    days: sheet.locator("[data-date]"),
    apply: sheet.getByRole("button", { name: "적용" }),
  };
}

test.beforeEach(async ({ page, baseURL }) => {
  // Exercise the real form in a fresh context without contacting a live backend.
  await page.route("**/*", route => route.request().url().startsWith(baseURL + "/")
    ? route.continue() : route.abort());
  await page.goto("/cards/new");
});

async function openEmpty(page: Page) {
  const { unknown, field, sheet } = calendar(page);
  await expect(unknown).toBeChecked();
  await expect(field).toBeDisabled();
  await unknown.tap();
  await field.tap();
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveCSS("transform", "none");
}

for (const width of [320, 375, 390]) {
  test(`${width}px · date targets, brand and one explicit commit`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const { days, apply, sheet, value, field, unknown, grip } = calendar(page);
    await openEmpty(page);
    await expect(apply).toHaveCount(1);
    await expect(apply).toBeDisabled();
    await expect(sheet).toHaveCSS("background-color", "rgb(255, 255, 255)");
    expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    for (const item of [days.first(), days.last(), grip, apply]) {
      const box = await item.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    await days.first().tap();
    await expect(value).toBeDisabled();
    await expect(apply).toHaveCSS("background-color", "rgb(255, 111, 15)");
    await expect(apply).toHaveCSS("color", "rgb(255, 255, 255)");
    const iso = await days.first().getAttribute("data-date");
    await apply.tap();
    await expect(sheet).toBeHidden();
    await expect(value).toHaveValue(iso!);
    await expect(field).toBeFocused();
    await unknown.tap();
    await expect(value).toBeDisabled();
  });
}

test("mouse · follow, spring back and discard only on dismissal", async ({ page }) => {
  const { grip, days, sheet, field, value } = calendar(page);
  await openEmpty(page);
  await days.nth(4).click();
  const box = (await grip.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + 20;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 32, { steps: 4 });
  await expect.poll(async () => (await grip.boundingBox())!.y).toBeCloseTo(box.y + 32, 0);
  await page.mouse.up();
  await expect(sheet).toHaveCSS("transform", "none");
  await expect(days.nth(4)).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 190, { steps: 8 });
  await page.mouse.up();
  await expect(sheet).toBeHidden();
  await expect(value).toHaveValue("");
  await expect(field).toBeFocused();
});

test("a closing sheet can be grabbed and returned before dismissal", async ({ page }) => {
  // Install before Motion binds its animation frame scheduler.
  await page.clock.install({ time: new Date(2028, 2, 1) });
  await page.reload();
  await openEmpty(page);
  const { sheet, grip, days, value } = calendar(page);
  await days.nth(5).click();
  const { x, y } = (await grip.boundingBox())!;
  // Pause the browser clock so the test can catch the grip in mid-flight.
  await page.clock.pauseAt(new Date(2028, 2, 1, 0, 1));
  await sheet.getByRole("button", { name: "닫기" }).dispatchEvent("click");
  await page.clock.runFor(64);
  const moving = (await grip.boundingBox())!;
  expect(moving.y).toBeGreaterThan(y);
  await page.mouse.move(x + 20, moving.y + 24);
  await page.mouse.down();
  await page.clock.runFor(600);
  await expect(sheet).toBeVisible();
  expect((await grip.boundingBox())!.y).toBeCloseTo(moving.y, 0);
  await page.mouse.move(x + 20, y + 24);
  await page.mouse.up();
  await page.clock.runFor(600);
  await expect(sheet).toHaveCSS("transform", "none");
  await expect(days.nth(5)).toHaveAttribute("aria-pressed", "true");
  await expect(value).toHaveValue("");
});

test("touch · pointer cancellation restores, downward pull dismisses", async ({ page }) => {
  await openEmpty(page);
  const { grip, sheet, days, value } = calendar(page);
  const cdp = await page.context().newCDPSession(page);
  await days.nth(10).tap();
  const box = (await grip.boundingBox())!;
  for (const type of ["touchCancel", "touchEnd"] as const) {
    for (let step = 0; step <= 8; step++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: step === 0 ? "touchStart" : "touchMove",
        touchPoints: [{ x: box.x + 30, y: box.y + 18 + step * 24 }],
      });
    }
    await expect.poll(async () => (await grip.boundingBox())!.y).toBeGreaterThan(box.y + 175);
    await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [] });
    if (type === "touchCancel") {
      await expect(sheet).toHaveCSS("transform", "none");
      await expect(days.nth(10)).toHaveAttribute("aria-pressed", "true");
    }
  }
  await expect(sheet).toBeHidden();
  await expect(value).toHaveValue("");
});

test("reduced motion · keyboard, month selection and three ways to cancel", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { sheet, apply, days, field, value } = calendar(page);
  await openEmpty(page);
  await sheet.getByRole("button", { name: "연도와 월 고르기" }).click();
  await sheet.getByRole("button", { name: "2월", exact: true }).click();
  await days.first().focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await expect(days.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  const iso = await days.nth(1).getAttribute("data-date");
  await apply.click();
  expect(await sheet.isVisible()).toBe(false);
  for (const cancel of [
    () => page.keyboard.press("Escape"),
    () => sheet.getByRole("button", { name: "닫기" }).click(),
    () => page.mouse.click(18, 72),
  ]) {
    await field.click();
    await expect(days.nth(1)).toBeFocused();
    await days.nth(2).click();
    await cancel();
    await expect(sheet).toBeHidden();
    await expect(field).toBeFocused();
    await expect(value).toHaveValue(iso!);
  }
});

test("OCR candidate · cancel preserves the reading and manual correction wins", async ({ page }) => {
  const { field, sheet, days, value, apply } = calendar(page);
  await page.route("**/ocr-runtime/scan.js", route => route.fulfill({
    contentType: "application/javascript",
    body: `self.onmessage = () => self.postMessage({pages:[[
      {text:"EXP 2028-02-29",score:0.99,poly:[[0,0],[260,0],[260,40],[0,40]]}
    ]]});`,
  }));
  await page.locator('input[type="file"]').first().setInputFiles("public/igemwoyak-wordmark.png");
  await expect(value).toHaveValue("2028-02-29");
  await field.click();
  await days.first().click();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(value).toHaveValue("2028-02-29");
  await expect(page.getByText("자동 입력된 내용을 포장과 대조했어요")).toBeVisible();
  await field.click();
  await days.first().click();
  await apply.click();
  await expect(value).toHaveValue("2028-02-01");
});
