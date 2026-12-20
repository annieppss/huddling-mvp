import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("the landing example opens the full designer without creating a cabinet record", async ({ page }) => {
  await page.goto("/cards");
  const guide = page.locator("dialog.cabinet-guide");
  await guide.getByRole("button", { name: /예시 모약기록 보기/ }).tap();

  const example = page.getByRole("dialog", { name: "예시 모약기록" });
  await expect(example.getByRole("heading", { name: /사나 나메라카혼포 링클 아이크림 N 20g/ })).toBeVisible();
  await expect(example).toContainText("サナ なめらか本舗リンクルアイクリーム N 20g");
  await expect(example.getByRole("img")).toHaveAttribute("src", "/landing/sana-front.webp");
  await example.getByRole("button", { name: "뒷면" }).tap();
  await expect(example.getByRole("img")).toHaveAttribute("src", "/landing/sana-label.webp");
  const open = example.getByRole("button", { name: "공유 카드 꾸미기" });
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(open).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 390, height: 844 });
  await open.tap();

  const editor = page.getByRole("dialog", { name: "공유 카드 꾸미기" });
  const option = (name: string) => editor.getByRole("button", { name, exact: true });
  await expect(option("컬렉션")).toHaveAttribute("aria-pressed", "true");
  await option("약봉지").tap();
  await option("글자 크기").tap();
  await option("큰 글씨").tap();
  await option("스티커").tap();
  await expect(option("둘이 함께")).toHaveAttribute("aria-pressed", "true");
  await option("람이").tap();
  await option("전할 말").tap();
  await editor.getByRole("textbox").fill("엄마 생각나서 골랐어요!");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    editor.getByRole("button", { name: /^(파일로|PNG) 내려받기$/ }).tap(),
  ]);
  expect(download.suggestedFilename()).toBe("예시-모약기록.png");
  const data = await readFile(await download.path());
  expect(data.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");

  await option("꾸미기 닫기").tap();
  await expect(example.getByRole("button", { name: "뒷면" })).toHaveAttribute("aria-pressed", "true");
  await example.getByRole("button", { name: "뒤로 가기" }).tap();
  await page.reload();
  await expect(page.getByText("내 약장이 비어 있어요")).toBeVisible();
  await page.getByRole("button", { name: "마이페이지" }).tap();
  await page.getByRole("button", { name: "예시 모약기록 보기", exact: true }).tap();
  await open.tap();
  await option("전할 말").tap();
  await expect(editor.getByRole("textbox")).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(example).toBeVisible();
  await example.getByRole("link", { name: "내 기록 시작하기" }).tap();
  await expect(page.locator('input[name="name"]')).toHaveValue("");
});

test("practice edits stay local and follow the category and evidence rules", async ({ page }) => {
  await page.goto("/cards");
  await page.getByRole("button", { name: "다음", exact: true }).tap();
  await page.getByRole("button", { name: "예시 사진으로 체험하기" }).tap();
  const name = page.locator('input[name="name"]');
  await expect(name).toHaveValue(/사나 나메라카혼포/);
  await name.fill("체험 기록");
  const preview = page.getByRole("button", { name: "기록 미리보기" });
  const design = page.getByRole("button", { name: "공유 카드 꾸미기" });
  await page.locator('select[name="category"]').selectOption("처방약");
  await preview.tap();
  await design.tap();
  await expect(page.getByText("처방약 모약기록은 PNG로 내려받을 수 없어요.")).toBeVisible();
  await expect(page.locator("dialog.card-designer")).toHaveCount(0);
  await page.getByRole("button", { name: "닫기", exact: true }).tap();
  await page.getByRole("dialog").getByRole("button", { name: "뒤로 가기" }).tap();
  await page.locator('select[name="category"]').selectOption("의약품 아님");
  await preview.tap();
  await design.tap();
  await page.getByRole("combobox", { name: "분류 근거" }).selectOption("제품 포장의 표시");
  await expect(page.getByRole("button", { name: /^(파일로|PNG) 내려받기$/ })).toBeEnabled();
  await page.getByRole("button", { name: "꾸미기 닫기" }).tap();
  await page.getByRole("link", { name: "체험 끝내기" }).tap();
  await expect(page.getByText("내 약장이 비어 있어요")).toBeVisible();
});
