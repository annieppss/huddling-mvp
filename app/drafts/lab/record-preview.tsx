"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { MedicineCardFields } from "@/app/cards/card.types";
import { getCardNotice } from "@/app/cards/card-display";
import { RecordIcon } from "@/app/cards/record-icon";
import { RecordEditor } from "@/app/drafts/lab/record-editor";
import cream from "@/app/drafts/lab/cream.svg";
import ointment from "@/app/drafts/lab/ointment.png";

export type Sample = MedicineCardFields & { photo: "cream" | "ointment" | number };
const emptySample: Sample = {
  photo: "cream", name: "", purpose: "", instructions: "", category: "모름",
  source: "미확인", expiryDate: "",
};
const examples: Sample[] = [
  { ...emptySample, name: "여행용 보습 크림", purpose: "건조한 피부 보습", category: "의약품 아님", source: "제품 설명서" },
  { ...emptySample, photo: "ointment", name: "처방 연고", category: "처방약" },
];
const toastDuration = 3000;
const photoViews = [
  ["original", "원래 크기"],
  ["larger", "20% 확대"],
  ["fit", "여백 맞춤"],
] as const;

type PhotoSide = "front" | "back";

function localPhotoUrl(id: number, side: PhotoSide) {
  return `/drafts/lab/photo?file=${id}-${side}.jpg`;
}

function Photo({ sample, side = "front" }: { sample: Sample; side?: PhotoSide }) {
  const { photo } = sample;
  const src = typeof photo === "number" ? localPhotoUrl(photo, side) : photo === "cream" ? cream : ointment;
  const alt = typeof photo === "number"
    ? `${sample.name || "제품"} ${side === "front" ? "앞면" : "뒷면"}`
    : photo === "cream" ? "주황색 뚜껑이 달린 보습 크림 예시" : "흰색 연고 튜브 예시";
  return (
    <div className="mw-photo" data-sample={typeof photo === "number" ? "local" : photo}>
      <Image
        key={side} src={src} alt={alt}
        loading="eager" fill sizes="(max-width: 390px) 100vw, 316px" unoptimized
        className="object-contain"
      />
    </div>
  );
}

function RecordPhoto({ sample }: { sample: Sample }) {
  const [side, setSide] = useState<PhotoSide>("front");
  if (typeof sample.photo !== "number") return <Photo sample={sample} />;
  return (
    <div className="grid gap-2">
      <a href={localPhotoUrl(sample.photo, side)} target="_blank" rel="noreferrer"
        aria-label={`${side === "front" ? "앞면" : "뒷면"} 원본 사진 새 탭에서 보기`}>
        <Photo sample={sample} side={side} />
      </a>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="포장 사진">
        {(["front", "back"] as const).map((option) => (
          <button key={option} type="button" aria-pressed={side === option}
            className={side === option ? "btn-primary mw-primary" : "mw-secondary"}
            onClick={() => setSide(option)}>
            {option === "front" ? "앞면" : "뒷면"}
          </button>
        ))}
      </div>
    </div>
  );
}

function Badge({ children }: { children: string }) {
  return <span className="mw-badge">{children}</span>;
}

function RecordInfo({ sample, editing }: { sample: Sample; editing: boolean }) {
  const [year, month, day] = sample.expiryDate.split("-").map(Number);
  const rows = [
    ["용도", sample.purpose],
    ["쓰는 법", sample.instructions],
    ["유통기한", sample.expiryDate ? `${year}년 ${month}월 ${day}일` : "모름"],
    ["분류", sample.category],
    ["출처", sample.source],
  ];

  return (
    <article className="mw-card">
      <RecordPhoto sample={sample} />
      {!editing && (
        <h2 className="text-2xl font-bold">{sample.name || <Badge>이름 미확인</Badge>}</h2>
      )}
      <table className="w-full table-fixed border-t border-line-subtle text-left" aria-label="기록 정보">
        <tbody>
          {rows.filter(([key]) => !editing || key === "출처").map(([key, value]) => (
            <tr key={key}>
              <th scope="row" className="w-20 pt-3 align-top font-medium text-muted">{key}</th>
              <td className="pt-3 text-right font-semibold">
                {!value || value === "미확인" || value === "모름" ? <Badge>{value || "미확인"}</Badge> : value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function RecordPreview({ localNames }: { localNames: string[] }) {
  const [records, setRecords] = useState<Sample[]>(() => [
    ...localNames.map((name, index) => ({ ...emptySample, name, photo: index + 1 })),
    ...examples,
  ]);
  const [selected, setSelected] = useState<number | null>(null);
  const [draft, setDraft] = useState<Sample | null>(null);
  const [toast, setToast] = useState("");
  const [showSpacing, setShowSpacing] = useState(false);
  const [photoView, setPhotoView] = useState<typeof photoViews[number][0]>("fit");
  const screen = useRef<HTMLElement>(null);
  const record = selected === null ? null : records[selected];

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), toastDuration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function navigate(index: number | null, edit: Sample | null = null) {
    setToast("");
    setSelected(index);
    setDraft(edit);
    screen.current?.focus({ preventScroll: true });
    screen.current?.scrollIntoView({ block: "start" });
  }

  function save(sample: Sample) {
    if (selected === null) {
      setRecords([sample, ...records]);
      navigate(null);
      setToast("예시 약장에 저장했어요.");
    } else {
      setRecords(records.map((item, i) => i === selected ? sample : item));
      navigate(selected);
      setToast("기록을 수정했어요.");
    }
  }

  return (
    <>
      <section ref={screen} tabIndex={-1} aria-label="내 약장 미리보기"
        className={`mw-screen ${showSpacing ? "mw-guides" : ""}`}>
        <header className="flex items-center justify-between gap-2">
          {!draft && !record ? (
            <>
              <h2 className="flex items-center gap-2 text-2xl font-extrabold">
                <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                  <g transform="rotate(42 13 13)">
                    <rect x="6" y="1" width="14" height="24" rx="7" className="fill-foreground" />
                    <path d="M8 14h10v4a5 5 0 0 1-10 0Z" className="fill-background" />
                  </g>
                </svg>
                이게모약?
              </h2>
              <button className="btn-primary mw-primary min-w-24 gap-2" onClick={() => navigate(null, emptySample)}>
                <RecordIcon />
                기록
              </button>
            </>
          ) : (
            <>
              <button className="mw-back" onClick={() => navigate(draft ? selected : null)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m15 5-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                뒤로 가기
              </button>
              <span className="font-semibold">{draft ? record ? "기록 수정" : "새 모약기록" : "모약기록 상세"}</span>
            </>
          )}
        </header>
        {draft ? (
          <>
            <RecordInfo sample={draft} editing />
            <RecordEditor draft={draft} change={setDraft} cancel={() => navigate(selected)} save={save} />
          </>
        ) : record ? (
          <>
            <RecordInfo sample={record} editing={false} />
            <p className="rounded-xl bg-surface p-4 text-balance break-keep">{getCardNotice(record.category)}</p>
            <button className="mw-secondary" onClick={() => navigate(selected, record)}>수정하기</button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <h3 className="font-bold">내 약장</h3>
              <span className="text-muted">({records.length}개)</span>
            </div>
            <ul className="grid grid-cols-2 gap-4" data-photo-view={photoView}>
              {records.map((item, index) => (
                <li key={index} className="min-w-0">
                  <button className="mw-card mw-tile h-full w-full" onClick={() => navigate(index)}>
                    <Photo sample={item} />
                    <div className="mw-caption">
                      {item.name ? <strong className="line-clamp-2">{item.name}</strong> : <Badge>이름 미확인</Badge>}
                      {item.purpose ? <span className="line-clamp-2 text-muted">{item.purpose}</span> : <Badge>용도 미확인</Badge>}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <footer className="border-t border-line-subtle pt-4">
          {!draft && !record && (
            <div role="group" aria-label="홈 사진 크기 비교" className="mw-photo-options">
              {photoViews.map(([view, label]) => (
                <button key={view} type="button" aria-pressed={photoView === view}
                  onClick={() => setPhotoView(view)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <p className="break-keep text-muted">
            {localNames.length ? "내 사진과 예시 기록을 함께 보고 있어요." : "예시 기록만 보여요."}
            <br />새로고침하면 처음 상태로 돌아가요.
          </p>
          <button type="button" aria-pressed={showSpacing} onClick={() => setShowSpacing(!showSpacing)}
            className="mt-1 ml-auto flex min-h-11 items-center gap-2 text-sm font-semibold text-muted hover:text-foreground">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M2 3v12M16 3v12M2 9h14M6 6 3 9l3 3M12 6l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {showSpacing ? "간격 숨기기" : "간격 보기"}
          </button>
        </footer>
      </section>
      <div role="status" aria-atomic="true" className="mw-toast-area">
        {toast && <div className="mw-toast">{toast}</div>}
      </div>
    </>
  );
}
