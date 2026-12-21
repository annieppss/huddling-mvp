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

test("dense cabinet pages, local calendar dates, search, product groups and expiry boundaries", async ({ page }) => {
  test.setTimeout(60_000);
  const [from, until] = await cabinet(page, 23);
  const rows = page.getByRole("list", { name: "저장한 모약기록" }).getByRole("listitem");
  const tap = (name: string) => page.getByRole("button", { name, exact: true }).tap();
  await expect(rows).toHaveCount(10);
  await expect(rows.first()).toContainText("화장품");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "10");
  await expect(page.getByText("1–10 / 23개")).toBeVisible();
  await page.screenshot({ path: "cabinet-mobile.png" });
  await tap("다음 페이지");
  await expect(rows.first()).toContainText("테스트 제품 10");
  await expect(page.getByRole("button", { name: "2페이지" })).toHaveAttribute("aria-current", "page");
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
  await kinds.selectOption("연고");
  await expect(page.getByText("조건에 맞는 기록이 없어요")).toBeVisible();
  await tap("검색어 지우기");
  await expect(rows).toHaveCount(1);
  await kinds.selectOption("바르는 약 전체");
  await expect(rows).toHaveCount(2);
  await kinds.selectOption("복용약 전체");
  await expect(rows).toHaveCount(2);
  await kinds.selectOption("복용약(병원용)");
  await expect(rows).toHaveCount(1);
  await page.setViewportSize({ width: 320, height: 710 });
  await tap("저장일");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await tap("최근 7일");
  await expect(rows).toHaveCount(1);
  await kinds.selectOption("");
  await expect(rows).toHaveCount(7);
  await tap("저장일");
  await page.getByLabel("저장한 날짜").fill(from);
  await tap("날짜 적용");
  await expect(rows).toHaveCount(1);
  await tap("저장일");
  await page.getByLabel(/끝 날짜/).fill(until);
  await tap("날짜 적용");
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

for (const n of [9, 10]) {
  test("cabinet page threshold " + n, async ({ page }) => {
    await cabinet(page, n);
    await expect(page.getByRole("navigation", { name: "약장 페이지" })).toHaveCount(n === 10 ? 1 : 0);
    const cells = page.getByRole("list", { name: "저장한 모약기록" }).locator("li");
    await expect(cells).toHaveCount(n);
    const first = await cells.nth(0).boundingBox();
    const next = await cells.nth(1).boundingBox();
    expect(first?.y === next?.y).toBe(n === 9);
  });
}
