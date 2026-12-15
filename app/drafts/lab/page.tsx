import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { RecordPreview } from "@/app/drafts/lab/record-preview";
import "@/app/drafts/lab/lab.css";

export const metadata: Metadata = {
  title: "디자인 미리보기 03 | 이게뭐약?",
  robots: { index: false, follow: false },
};

const choices = [
  ["여백", "좌우 20px · 요소 사이 16px"],
  ["카드", "바탕 #F7F8FA · 선 1px #EAEBEE"],
  ["모서리", "카드 16px · 버튼과 입력칸 12px"],
  ["글자", "제목 24px · 행간 125%\n본문 16px · 행간 150%"],
  ["숫자와 단위", "모두 16px"],
  ["주색", "핵심 버튼과 선택된 항목의 바탕"],
  ["보조 버튼", "흰 바탕 · 회색 선 1px · 높이 48px"],
  ["배지", "미확인·모름만 12px · 높이 24px"],
  ["완료 알림", "하단 24px · 높이 48px · 3초"],
];

// The optional local set is never imported into the public bundle.
function localPhotoNames(): string[] {
  if (process.env.NODE_ENV !== "development") return [];
  const file = join(process.cwd(), ".lab-photos", "names.json");
  if (!existsSync(file)) return [];
  const names: unknown = JSON.parse(readFileSync(file, "utf8"));
  return Array.isArray(names) && names.every((name) => typeof name === "string") ? names : [];
}

export default function DesignLabPage() {
  return (
    <main className="mw-lab">
      <RecordPreview localNames={localPhotoNames()} />
      <aside className="mx-5 border-t border-line-subtle py-6 min-[864px]:mx-0 min-[864px]:border-0">
        <h1 className="text-2xl font-extrabold">디자인 미리보기 03</h1>
        <dl className="mt-4 divide-y divide-line-subtle">
          {choices.map(([title, value]) => (
            <div key={title} className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 font-semibold">{title}</dt>
              <dd className="text-right whitespace-pre-line break-keep">
                {title === "주색" && (
                  <div className="mb-1 flex items-center justify-end gap-2">
                    <span className="size-4 rounded-sm bg-brand" />
                    #FF6F0F
                  </div>
                )}
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </aside>
    </main>
  );
}
