import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const labels = [
  ["fr", "Nom du produit: Lumi Crème pour les mains", "Bienfaits : Hydratation des mains", "Mode d’emploi : Appliquer sur les mains."],
  ["vi", "Tên sản phẩm: Lumi Kem dưỡng da tay", "Công dụng: Dưỡng ẩm da tay", "Cách dùng: Thoa lên tay."],
  ["th", "ชื่อผลิตภัณฑ์: ครีมทามือ", "ประโยชน์: เพิ่มความชุ่มชื้นให้มือ", "วิธีใช้: ทาบนมือ"],
  ["ja", "商品名：Lumi ハンドクリーム", "用途：手の保湿", "使用方法：手に塗ってください。"],
  ["zh", "产品名称：Lumi 护手霜", "功效：手部保湿", "使用方法：涂抹于双手。"],
  ["en", "Product Name: Lumi Hand Cream", "Purpose: Hand care", "Directions: Apply to hands."],
  ["de", "Produktname: Lumi Handcreme", "Anwendungsbereich: Handpflege", "Anwendung: Auf die Hände auftragen."],
];

const toggle = (page: Page) => page.getByRole("switch", { name: "한국어 자동 번역" });
const usage = (page: Page) => page.locator("textarea[name=instructions]");
async function open(page: Page) {
  await page.goto("/cards/new", { waitUntil: "networkidle" });
  await page.getByText("번역·검색 설정").tap();
}
const upload = (page: Page) => page.locator("#card-photo").setInputFiles("public/igemwoyak-wordmark.png");

async function mockScan(page: Page, lines: string[]) {
  const pages = [lines.map((text, i) => ({
    text, score: 0.98, poly: [[0,i*60],[500,i*60],[500,i*60+30],[0,i*60+30]],
  }))];
  await page.route("**/ocr-runtime/scan.js", route => route.fulfill({
    contentType: "application/javascript",
    body: "self.onmessage = () => self.postMessage(" + JSON.stringify({ pages, codes: [[]] }) + ");",
  }));
  await open(page);
}

test("seven label images → local OCR → Korean and originals", async ({ page }) => {
  test.setTimeout(240_000);
  const from: string[] = [];
  const returned: string[] = [];
  page.on("response", async response => {
    if (response.url().endsWith("/api/translate") && response.request().postDataJSON().field === "instructions") {
      from.push(response.request().postDataJSON().language);
      if (response.ok()) returned.push((await response.json()).text);
    }
  });
  if (!process.env.EXPECT_AZURE) {
    await page.route("**/api/translate", route => route.fulfill({ json: {
      text: route.request().postDataJSON().field === "name" ? "루미 핸드크림" : "손에 바르세요.",
    } }));
  }
  await open(page);
  await toggle(page).check();
  for (const [lang, ...lines] of labels) {
    const image = await page.evaluate(({ lang, lines }) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1800;
      canvas.height = 520;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = "56px " + (lang === "th" ? "Tahoma" : "Arial");
      ctx.fillStyle = "black";
      lines.forEach((line,i) => ctx.fillText(line, 40, 110 + 125*i));
      return canvas.toDataURL();
    }, { lang, lines });
    await page.locator("#card-photo").setInputFiles({
      name: lang + ".png", mimeType: "image/png", buffer: Buffer.from(image.split(",")[1], "base64"),
    });
    await expect(usage(page)).toHaveValue(/[가-힣]/, { timeout: 70_000 });
    await expect(page.locator("[name=name]")).toHaveValue(/[가-힣]/);
    await expect(page.locator("[name=purpose]")).toHaveValue(/손/);
    const compare = page.getByRole("group", { name: "쓰는 법 번역" });
    const original = lines[2].split(/[:：]/)[1].trim();
    await expect(compare).toContainText(original);
    await expect.poll(() => returned.at(-1)).toBe(await usage(page).inputValue());
    await compare.getByRole("button").tap();
    await expect(usage(page)).toHaveValue(original);
    await page.getByRole("button", { name: "앞면 빼기" }).tap();
    await expect(usage(page)).toBeEmpty();
  }
  expect(from).toEqual(labels.map(row => row[0]));
  expect(returned).toHaveLength(7);
  if (process.env.EXPECT_AZURE) console.log("Synthetic labels", from, returned);
});

test("a stalled optional reader preserves the first scan", async ({page}) => {
  await page.clock.install();
  await page.route("**/ocr-runtime/worker.min.js", route => route.fulfill({
    contentType: "application/javascript", body: "self.onmessage = () => {};",
  }));
  await mockScan(page, ["Name: Lumi Lotion"]);
  await upload(page);
  await expect(page.getByText("태국어를 확인하고 있어요")).toBeVisible();
  await page.clock.fastForward(26_000);
  await expect(page.locator("[name=name]")).toHaveValue(/Lumi/);
});

test("only consenting fields are sent and repeated readings reuse the tab cache", async ({ page }) => {
  const sent: {field:string; language:string; text:string}[] = [];
  const replacements: Record<string,string> = { name:"루미", purpose:"건조한 손을 보호해요", instructions:"조금씩 바르세요" };
  await page.route("**/api/translate", route => {
    const input = route.request().postDataJSON();
    sent.push(input);
    return route.fulfill({json:{text:replacements[input.field]}});
  });
  await mockScan(page, ["Produktname: Lumi", "Wirkung: Schützt trockene Hände", "Anwendung: Sparsam auftragen.", "Contact: user@example.org", "EXP: 2028-12-25"]);
  await expect(toggle(page)).not.toBeChecked();
  await upload(page);
  await expect(page.locator("[name=expiryDate]")).toHaveValue("2028-12-25");
  expect(sent).toEqual([]);
  await toggle(page).check();
  await expect(usage(page)).toHaveValue(replacements.instructions);
  await expect(page.locator("[name=purpose]")).toHaveValue(replacements.purpose);
  await expect(page.locator("[name=name]")).toHaveValue(replacements.name);
  await expect(page.locator("[name=originalName]")).toHaveValue("Lumi");
  expect(sent.sort((a,b) => a.field.localeCompare(b.field))).toEqual([
    {field:"instructions", language:"de", text:"Sparsam auftragen."},
    {field:"name", language:"de", text:"Lumi"},
    {field:"purpose", language:"de", text:"Schützt trockene Hände"},
  ]);
  await page.getByRole("button", { name: "앞면 빼기" }).tap();
  await upload(page);
  await expect(usage(page)).toHaveValue(replacements.instructions);
  expect(sent).toHaveLength(3);
  await page.reload({waitUntil:"networkidle"});
  await page.getByText("번역·검색 설정").tap();
  await expect(toggle(page)).toBeChecked();
  await toggle(page).uncheck();
  await page.reload({waitUntil:"networkidle"});
  await page.getByText("번역·검색 설정").tap();
  await expect(toggle(page)).not.toBeChecked();
});

test("exhausted F0 uses dictionary, available device translation or original without retries", async ({ page }) => {
  let requests = 0;
  await page.addInitScript(() => Object.defineProperty(window, "Translator", { value: {
    availability: async () => "available",
    create: async () => ({translate: async (source:string) => source === "Apply to hands." ? "손에 바르세요." : "오류 2", destroy: () => {}}),
  }}));
  await page.route("**/api/translate", route => {
    requests++;
    return route.fulfill({status:429,json:{reason:"quota"}});
  });
  await mockScan(page, ["Product Name: SANA Eye Cream", "Purpose: Protects dry skin", "Directions: Apply to hands."]);
  await toggle(page).check();
  await upload(page);
  await expect(page.getByText(/이번 달 무료 번역량/)).toBeVisible();
  await expect(usage(page)).toHaveValue("손에 바르세요.");
  await expect(page.locator("[name=name]")).toHaveValue("사나 아이크림");
  await expect(page.locator("[name=purpose]")).toHaveValue("Protects dry skin");
  const first = requests;
  expect(first).toBeGreaterThan(0);
  await page.getByRole("button",{name:"앞면 빼기"}).tap();
  await upload(page);
  await expect(usage(page)).toHaveValue("손에 바르세요.");
  expect(requests).toBe(first);
});

test("unconfigured cloud keeps the original on devices without translation and does not claim quota exhaustion", async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(window, "Translator", { value: undefined }));
  await page.route("**/api/translate", route => route.fulfill({status:503,json:{reason:"configuration"}}));
  await mockScan(page, ["Product Name: SANA Eye Cream", "Directions: Apply to hands."]);
  await toggle(page).check();
  await upload(page);
  await expect(page.getByText(/Azure에 연결할 수 없어요/)).toBeVisible();
  await expect(page.getByText(/이번 달 무료 번역량/)).toHaveCount(0);
  await expect(usage(page)).toHaveValue("Apply to hands.");
  await expect(page.locator("[name=name]")).toHaveValue("사나 아이크림");
});

test("late results never replace edits or reappear after a photo is removed", async ({page}) => {
  let release = () => {};
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/translate", async route => {
    await wait;
    await route.fulfill({json:{text:"손에 바르세요."}});
  });
  await mockScan(page, ["Purpose: Softens skin", "Directions: Apply to hands."]);
  await toggle(page).check();
  const request = page.waitForRequest("**/api/translate");
  await upload(page);
  await request;
  await usage(page).fill("직접 쓴 내용");
  await page.getByRole("button",{name:"앞면 빼기"}).tap();
  release();
  await expect(usage(page)).toHaveValue("직접 쓴 내용");
  await expect(page.locator("[name=purpose]")).toBeEmpty();
});

test("only a selected brand guide can fill missing fields and it retains both originals", async ({ page }) => {
  await page.route("**/api/products", route => route.fulfill({json:{
    products:[{source:"브랜드 공식",name:"Lumi",detail:"Lumi",url:"https://example.org/product",
      guide:{language:"fr",purpose:"Protège les mains.",instructions:"Appliquer sur les mains."}}],
    links:[],unavailable:false,
  }}));
  await page.route("**/api/translate", route => route.fulfill({json:{
    text:route.request().postDataJSON().text === "Protège les mains." ? "손을 보호해요." : "손에 바르세요.",
  }}));
  await mockScan(page, ["제품명: 루미"]);
  await toggle(page).check();
  await upload(page);
  await page.getByText("제품명으로 직접 찾기").tap();
  await page.getByRole("button",{name:"이름으로 검색"}).tap();
  await expect(usage(page)).toBeEmpty();
  await page.getByRole("button",{name:"이 제품이 맞아요"}).tap();
  await expect(usage(page)).toHaveValue("손에 바르세요.");
  await expect(page.locator("[name=purpose]")).toHaveValue("손을 보호해요.");
  await expect(page.getByText("Protège les mains.")).toBeVisible();
  await expect(page.getByText("Appliquer sur les mains.")).toBeVisible();
  await page.getByRole("button",{name:"선택 취소"}).tap();
  await expect(usage(page)).toBeEmpty();
});

test("translation endpoint rejects other origins, photos and unsupported languages", async ({request,baseURL}) => {
  const label = {field:"purpose", language:"fr", text:"Pour les mains"};
  for (const [data, origin, status] of [
    [label, "https://example.org", 403], [{...label, photo:"x"}, baseURL!, 400],
    [{...label, language:"ko"}, baseURL!, 400], [{...label, text:"aa".repeat(1200)}, baseURL!, 413],
  ] as const) {
    const response = await request.post("/api/translate", {headers:{origin},data});
    expect(response.status()).toBe(status);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
});
