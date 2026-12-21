import { test, expect, type Page } from "@playwright/test";

async function cabinet(page: Page, count: number) {
  await page.route("https://**/*", route => route.abort());
  await page.goto("/cards/new", { waitUntil: "networkidle" });
  const dates = await page.evaluate(async n => {
    const photo = await (await fetch("/landing/sana-front.webp")).blob();
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("huddling-mvp-medicine-cards", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("cards", { keyPath: "id" });
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    function date(offset: number) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      d.setHours(0, 15, 0, 0);
      const iso = new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      return { time: +d, iso };
    }
    const tx = db.transaction("cards", "readwrite");
    for (let i = 0; i < n; i++) {
      tx.objectStore("cards").add({
        id: crypto.randomUUID(), photo, createdAt: date(-i).time,
        name: i === 0 ? "사나 나메라카혼포 링클 아이크림 N 20g" : "테스트 제품 " + i,
        originalName: i === 13 ? "Produit Très Spécial" : undefined,
        purpose: i === 0 ? "눈가 보습과 탄력 관리" : "보습 관리", instructions: "테스트",
        source: "미확인", category: "모름",
        kind: [undefined, "연고", "MD 크림", "복용약(병원용)", "복용약(약국용)"][i],
        expiryDate: i < 4 ? date([-1, 0, 30, 31][i]).iso : "",
      });
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
    return [date(-5).iso, date(-3).iso];
  }, count);
  await page.goto("/cards", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /내 약장/ })).toBeVisible();
  return dates;
}

async function chooseSavedDate(page: Page, field: string, iso: string) {
  await page.getByRole("button", { name: field }).tap();
  const calendar = page.locator("dialog.expiry-sheet[open]");
  await expect(calendar).toHaveCSS("transform", "none");
  const month = (await calendar.locator("[data-date]").first().getAttribute("data-date"))!.slice(0, 7);
  // Test fixtures are within five days of today, sometimes across a month boundary.
  if (month !== iso.slice(0, 7)) {
    await calendar.getByRole("button", { name: month > iso.slice(0, 7) ? "이전 달" : "다음 달" }).tap();
  }
  const day = calendar.locator(`[data-date="${iso}"]`);
  await day.tap();
  await expect(day).toHaveAttribute("aria-pressed", "true");
  await expect(day).toHaveCSS("background-color", "rgb(255, 111, 15)");
  await expect(day).toHaveCSS("outline-style", "none");
  await calendar.getByRole("button", { name: "적용" }).tap();
  await expect(calendar).toBeHidden();
  await expect(page.getByRole("button", { name: field })).toContainText(iso);
}

test("dense cabinet pages, local calendar dates, search, product groups and expiry boundaries", async ({ page }) => {
  test.setTimeout(60_000);
  const [from, until] = await cabinet(page, 23);
  const rows = page.getByRole("list", { name: "저장한 모약기록" }).getByRole("listitem");
  const tap = (name: string) => page.getByRole("button", { name, exact: true }).tap();
  await expect(rows).toHaveCount(10);
  await expect(rows.first()).toContainText("화장품");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "10");
  await expect(page.getByText("1–10 / 23개")).toBeVisible();
  await expect(page.getByRole("button", { name: "갤러리형" })).toHaveAttribute("aria-pressed", "true");
  await tap("목록형");
  await expect(rows.first().locator("strong")).toHaveCSS("-webkit-line-clamp", "2");
  await tap("다음 페이지");
  await expect(rows.first()).toContainText("테스트 제품 10");
  await expect(page.getByRole("button", { name: "2페이지" })).toHaveAttribute("aria-current", "page");
  await tap("갤러리형");
  await expect(rows.first()).toContainText("테스트 제품 10");
  await tap("3페이지");
  await expect(rows).toHaveCount(3);
  await expect(page.getByText("21–23 / 23개")).toBeVisible();
  await expect(page.getByRole("button", { name: "다음 페이지" })).toBeDisabled();
  await tap("최신순");
  await expect(rows.first()).toContainText("테스트 제품 22");
  await page.getByRole("searchbox", { name: "내 약장 검색" }).fill("PRODUITtrès");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("테스트 제품 13");
  const kinds = page.getByLabel("제품 종류 필터");
  const open = () => page.getByRole("button", { name: /^필터(?: \d개 적용됨)?$/ }).tap();
  const apply = () => page.getByRole("dialog").getByRole("button", { name: /개 보기$/ }).tap();
  await open();
  await kinds.selectOption("연고");
  await apply();
  await expect(page.getByText("조건에 맞는 기록이 없어요")).toBeVisible();
  await tap("검색어 지우기");
  await expect(rows).toHaveCount(1);
  for (const [kind, n] of [["바르는 약 전체", 2], ["복용약 전체", 2], ["복용약(병원용)", 1]] as const) {
    await open();
    await kinds.selectOption(kind);
    await apply();
    await expect(rows).toHaveCount(n);
  }
  await page.setViewportSize({ width: 320, height: 710 });
  await open();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await tap("최근 7일");
  await apply();
  await expect(rows).toHaveCount(1);
  await tap("복용약(병원용) 필터 해제");
  await expect(rows).toHaveCount(7);
  await open();
  await tap("날짜 직접 선택");
  await chooseSavedDate(page, "저장한 날짜", from);
  await apply();
  await expect(rows).toHaveCount(1);
  await open();
  await chooseSavedDate(page, "끝 날짜 (선택)", until);
  await apply();
  await expect(rows).toHaveCount(3);
  await open();
  await tap("초기화");
  await tap("필터 닫기");
  await expect(rows).toHaveCount(3);
  await tap("전체 보기");
  await expect(rows).toHaveCount(10);
  await tap("유통기한 알림 3개");
  const alerts = page.getByRole("dialog");
  await expect(alerts.getByRole("link")).toHaveCount(3);
  for (const label of ["1일 지남", "오늘까지", "30일 남음"]) await expect(alerts.getByText(label)).toBeVisible();
  await alerts.getByRole("link", { name: /오늘까지/ }).tap();
  await expect(page.getByRole("heading", { name: "테스트 제품 1" })).toBeVisible();
  await tap("수정하기");
  await page.locator("select[name=kind]").selectOption("기타");
  await tap("변경 저장");
  await expect(page.locator("dd").filter({ hasText: "기타" })).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("dd").filter({ hasText: "기타" })).toBeVisible();
});

test("saved date fields fit the sheet and share the orange calendar", async ({ page }) => {
  test.setTimeout(45_000);
  const [from, until] = await cabinet(page, 8);
  const tap = (name: string) => page.getByRole("button", { name, exact: true }).tap();
  await tap("필터");
  await tap("날짜 직접 선택");
  const start = page.getByRole("button", { name: "저장한 날짜" });
  const end = page.getByRole("button", { name: "끝 날짜 (선택)" });
  const sheet = page.getByRole("dialog", { name: "필터" });
  await expect(sheet.locator('input[type="date"]')).toHaveCount(0);
  await chooseSavedDate(page, "저장한 날짜", from);
  await chooseSavedDate(page, "끝 날짜 (선택)", until);
  for (const width of [402, 390, 375, 320]) {
    await page.setViewportSize({ width, height: 675 });
    const type = (await page.getByLabel("제품 종류 필터").boundingBox())!;
    const a = (await start.boundingBox())!;
    const b = (await end.boundingBox())!;
    expect(a.x).toBeCloseTo(type.x);
    expect(b.x + b.width).toBeCloseTo(type.x + type.width);
    expect(a.y).toBe(b.y);
    expect(a.height).toBe(type.height);
    expect(b.height).toBe(type.height);
    for (const item of [sheet, start, end]) {
      expect(await item.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
  }
  await end.tap();
  const calendar = page.locator("dialog.expiry-sheet[open]");
  await expect(calendar.locator(`[data-date="${until}"]`)).toHaveCSS("background-color", "rgb(255, 111, 15)");
  if (until.slice(0, 7) !== from.slice(0, 7)) await tap("이전 달");
  const lower = calendar.locator(`[data-date="${from}"]`);
  await expect(lower).toBeEnabled();
  if (!from.endsWith("-01")) await expect(lower.locator("xpath=preceding-sibling::button[1]")).toBeDisabled();
  await lower.tap();
  await page.keyboard.press("Escape");
  await expect(calendar).toBeHidden();
  await expect(end).toContainText(until);
  await tap("끝 날짜 지우기");
  await expect(end).toContainText("날짜 선택");
  await expect(start).toContainText(from);
  await tap("1개 보기");
  await expect(page.getByRole("listitem")).toHaveCount(1);
});

test("expiry dot opens a popover under the bell without moving the cabinet", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 610 });
  await cabinet(page, 5);
  const bell = page.getByRole("button", { name: "유통기한 알림 3개" });
  const popup = page.getByRole("dialog", { name: "유통기한 알림" });
  const search = page.getByRole("searchbox");
  const before = await search.boundingBox();
  await expect(bell).toHaveText("");
  const dot = bell.locator(".bg-brand");
  await expect(dot).toHaveCSS("width", "6px");
  await expect(dot).toHaveCSS("height", "6px");
  await expect(dot).toHaveCSS("background-color", "rgb(255, 111, 15)");
  await expect(dot).toHaveCSS("box-shadow", "none");
  await bell.tap();
  await expect(bell).toHaveAttribute("aria-expanded", "true");
  await expect(popup).toBeVisible();
  await expect(dot).toHaveCSS("box-shadow", "none");
  await expect(dot).toHaveCSS("border-width", "0px");
  const anchor = (await bell.boundingBox())!;
  const box = (await popup.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(anchor.y + anchor.height);
  expect(box.y - anchor.y - anchor.height).toBeLessThan(20);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(await search.boundingBox()).toEqual(before);
  await bell.tap();
  await expect(popup).toBeHidden();
  await bell.tap();
  await page.touchscreen.tap(12, 100);
  await expect(popup).toBeHidden();
  await bell.tap();
  await page.touchscreen.tap(75, 490);
  await expect(popup).toBeHidden();
  await expect(page).toHaveURL(/\/cards$/);
  await bell.press("Enter");
  await expect(popup).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await expect(bell).toBeFocused();
  await bell.tap();
  await popup.getByRole("button", { name: "닫기" }).tap();
  await expect(bell).toHaveAttribute("aria-expanded", "false");
});

for (const n of [9, 10]) {
  test("cabinet page threshold " + n, async ({ page }) => {
    await cabinet(page, n);
    await expect(page.getByRole("navigation", { name: "약장 페이지" })).toHaveCount(n === 10 ? 1 : 0);
    const cells = page.getByRole("list", { name: "저장한 모약기록" }).locator("li");
    await expect(cells).toHaveCount(n);
    const first = await cells.nth(0).boundingBox();
    const next = await cells.nth(1).boundingBox();
    expect(first?.y).toBe(next?.y);
    await page.getByRole("button", { name: "목록형" }).tap();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: "목록형" })).toHaveAttribute("aria-pressed", "true");
    expect((await cells.nth(1).boundingBox())!.y).toBeGreaterThan((await cells.first().boundingBox())!.y);
    await page.getByRole("button", { name: "갤러리형" }).tap();
    expect((await cells.first().boundingBox())!.y).toBe((await cells.nth(1).boundingBox())!.y);
  });
}
