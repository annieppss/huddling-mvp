import { expect, test } from "@playwright/test";

test("the icon closes either step and the footer keeps the step controls centered", async ({ page, baseURL }) => {
  await page.route("**/*", route => route.request().url().startsWith(baseURL + "/")
    ? route.continue() : route.abort());
  await page.goto("/cards");
  const guide = page.locator("dialog.cabinet-guide[open]");
  const close = guide.getByRole("button", { name: "안내 닫기" });

  async function checkLayout() {
    await expect(close).toBeVisible();
    await expect(close).toHaveText("");
    await expect(guide.locator("footer")).not.toContainText("닫기");
    for (const [width, height] of [[390, 675], [320, 568], [667, 375]]) {
      await page.setViewportSize({ width, height });
      const icon = await close.boundingBox();
      const dots = await guide.getByRole("group").boundingBox();
      expect(icon?.width).toBeGreaterThanOrEqual(44);
      expect(icon?.height).toBeGreaterThanOrEqual(44);
      expect(icon?.y).toBeLessThan(40);
      expect(icon!.x + icon!.width).toBe(Math.min(width / 2 + 268, width - 20));
      expect(dots!.x + dots!.width / 2).toBeCloseTo(width / 2, 0);
    }
    await page.setViewportSize({ width: 390, height: 675 });
  }

  await checkLayout();
  await close.tap();
  await expect(guide).toBeHidden();
  await page.getByRole("button", { name: "마이페이지" }).tap();
  await page.getByRole("button", { name: "사용법 다시 보기" }).tap();
  await guide.getByRole("button", { name: "다음" }).tap();
  await expect(guide).toHaveAttribute("data-step", "2");
  await checkLayout();
  await close.tap();
  await expect(guide).toBeHidden();
  await expect(page.locator("#card-photo")).toBeVisible();
});
