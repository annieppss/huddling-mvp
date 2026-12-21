import { expect, test } from "@playwright/test";

// Private photos are supplied only when running the optional second case.
const hand = [process.env.HAND_FRONT, process.env.HAND_BACK];
const cases = [
  {
    product: "SANA", files: ["public/landing/sana-front.webp", "public/landing/sana-label.webp"],
    query: "사나 나메라카혼포 링클 아이크림 N 20g", original: /リンクルアイクリーム N 20g/,
    before: "", after: "눈가 보습과 탄력 관리", usage: /스킨케어 마지막.*눈가/,
    source: "https://noevirgroup.jp/sana/g/g48579/",
  },
  {
    product: "Caudalie", files: hand.filter((path): path is string => !!path),
    query: "꼬달리 비노테라피스트 리페어링 핸드크림", original: /CAUDALÍE Vinotherapist Hand & Nail Repairing Cream/,
    before: "건조한 손의 영양 공급, 회복 및 보호", after: "건조한 손의 영양 공급, 회복 및 보호",
    usage: /손톱과 큐티클/, source: "https://en.caudalie.com/p/361/hand-nail-repairing-cream-361.html",
  },
];

for (const item of cases) {
  test(item.product + " photos → automatic lookup fills the guide without tapping a result", async ({ page }) => {
    test.skip(item.files.length !== 2, "Set HAND_FRONT and HAND_BACK for the private photo test");
    test.skip(!process.env.EXPECT_DAUM, "Requires an official search integration environment");
    test.setTimeout(150_000);
    const queries: unknown[] = [];
    page.on("request", request => {
      if (request.url().endsWith("/api/products")) queries.push(request.postDataJSON());
    });
    await page.goto("/cards/new", {waitUntil:"networkidle"});
    await page.getByText("번역·검색 설정").tap();
    const toggle = page.getByRole("switch", {name:"제품 정보 자동 검색"});
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await page.reload({waitUntil:"networkidle"});
    await expect(page.getByText(/자동 검색 켜짐/)).toBeVisible();
    await page.getByText("번역·검색 설정").tap();
    await expect(toggle).toBeChecked();
    await page.getByText("번역·검색 설정").tap();
    const response = page.waitForResponse("**/api/products", {timeout:110_000});
    await page.locator("#card-photo").setInputFiles(item.files);
    expect((await (await response).json()).products[0]).toMatchObject({source:"브랜드 공식", live:true, viaDaum:true});
    const instructions = page.locator("[name=instructions]");
    await expect(instructions).toHaveValue(item.usage);
    await expect(page.locator("[name=name]")).toHaveValue(new RegExp(item.query));
    await expect(page.locator("[name=originalName]")).toHaveValue(item.original);
    await expect(page.locator("[name=purpose]")).toHaveValue(item.after);
    await expect(page.getByRole("link", {name:/브랜드 공식 안내 보기/})).toHaveAttribute("href", item.source);
    await expect(page.getByRole("checkbox", {name:/자동 입력된/})).not.toBeChecked();
    await expect(page.locator("select[name=category]")).toHaveValue("모름");
    await page.getByRole("button", {name:"적용 취소"}).tap();
    await expect(instructions).toBeEmpty();
    await expect(page.locator("[name=purpose]")).toHaveValue(item.before);
    expect(queries).toEqual([{autoName:item.query}]);
  });

  test(item.product + " photos → OCR → confirmed Korean guide", async ({ page }) => {
    test.skip(item.files.length !== 2, "Set HAND_FRONT and HAND_BACK for the private photo test");
    test.setTimeout(150_000);
    const requests: unknown[] = [];
    const thaiModels: string[] = [];
    page.on("request", request => {
      if (request.url().endsWith("/tha.traineddata")) thaiModels.push(request.url());
      if (request.url().endsWith("/api/products")) requests.push(request.postDataJSON());
    });
    await page.goto("/cards/new", { waitUntil: "networkidle" });
    await page.locator("#card-photo").setInputFiles(item.files);
    const original = page.locator("input[name=originalName]");
    const purpose = page.locator("textarea[name=purpose]");
    const instructions = page.locator("textarea[name=instructions]");
    const confirm = page.getByRole("button", { name: "이 제품이 맞아요" }).first();
    await expect(original).toHaveValue(item.original, { timeout: 100_000 });
    if (item.product === "Caudalie") expect(thaiModels).toEqual([]);
    await expect(purpose).toHaveValue(item.before);
    if (item.product === "Caudalie") {
      await expect(page.getByText(/읽은 바코드 · 3522931033614/)).toBeVisible();
      await page.getByRole("button", { name: "제품명으로 검색" }).tap();
    } else {
      await page.getByText("제품명으로 직접 찾기").tap();
    }
    await expect(page.getByRole("textbox", { name: "제품명으로 검색" })).toHaveValue(item.query);
    expect(requests).toEqual([]);
    const result = page.waitForResponse("**/api/products");
    await page.getByRole("button", { name: "이름으로 검색" }).tap();
    const response = await result;
    expect(response.ok()).toBeTruthy();
    if (process.env.EXPECT_DAUM) {
      expect((await response.json()).products[0]).toMatchObject({ viaDaum: true, live: true });
    }
    await expect(confirm).toBeVisible();
    await expect(instructions).toBeEmpty();
    await confirm.tap();
    await expect(page.getByRole("link", { name: /브랜드 공식 안내 보기/ })).toHaveAttribute("href", item.source);
    await expect(original).toHaveValue(item.original);
    await expect(purpose).toHaveValue(item.after);
    await expect(instructions).toHaveValue(item.usage);
    await expect(page.locator("select[name=category]")).toHaveValue("모름");
    await expect(page.locator("input[name=expiryDate]")).toHaveValue("");
    await expect(page.getByRole("checkbox", { name: /자동 입력된/ })).not.toBeChecked();
    expect(requests).toEqual([{ name: item.query }]);
    await page.getByRole("button", { name: "선택 취소" }).tap();
    await expect(instructions).toBeEmpty();
    await expect(purpose).toHaveValue(item.before);
    await purpose.fill("내가 적은 용도");
    await confirm.tap();
    await expect(purpose).toHaveValue("내가 적은 용도");
    await expect(instructions).toHaveValue(item.usage);
    await page.locator("input[name=name]").fill("다른 제품");
    await expect(instructions).toBeEmpty();
  });
}
