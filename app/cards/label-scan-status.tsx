import { PHOTO_LABELS } from "@/app/cards/card.types";
import type { LabelScan } from "@/app/cards/use-label-scan";

export function LabelScanStatus({ scan, filled, partialName, compact }: { scan: LabelScan; compact?: boolean; filled: number; partialName: boolean }) {
  const { count, busy, failed, progress, korean, pack, pages } = scan;
  if (!count) return (
    <p className="text-sm break-keep text-muted">
      {compact ? "기기에서 읽은 내용은 포장과 비교해 주세요." : "사진을 고르면 이 기기에서 글자를 읽어요. 자동 입력된 내용은 포장과 비교하고 수정할 수 있어요."}
    </p>
  );
  if (!busy && !failed && !pages) return (
    <button type="button" onClick={scan.start} className="btn-secondary w-full">사진에서 빈칸 자동 입력</button>
  );

  const hasText = pages?.some(page => page.some(item => item.text.trim()));
  const hasReadings = scan.readings && Object.keys(scan.readings).length > 0;
  const title = busy
    ? pack ? (pack === "tha" ? "태국어를 확인하고 있어요" : "베트남어를 확인하고 있어요") : korean ? "한글을 확인하고 있어요" : progress === undefined ? "스캔을 준비하고 있어요" : PHOTO_LABELS[progress] + " 스캔 중"
    : failed ? "사진을 읽지 못했어요"
    : partialName && filled === 1 ? "이름 일부만 읽었어요"
    : filled ? filled + "개 항목을 채웠어요"
    : hasReadings ? "더 채울 수 있는 항목이 없어요"
    : hasText && compact ? "제품명을 구분하기 어려워요"
    : hasText ? "글자는 읽었지만 항목을 구분하기 어려워요" : "사진에서 글자를 찾지 못했어요";
  const text = busy
    ? "사진을 빼거나 바꿔도 직접 적은 내용은 유지돼요."
    : failed ? "다시 시도하거나 직접 입력해 주세요. 사진만 저장해도 돼요."
    : partialName ? "이름을 포장과 대조해 고쳐 주세요. 뒷면에 제품명이 보이면 그 사진도 함께 골라 주세요."
    : filled ? "포장과 비교해 틀린 부분을 고쳐 주세요. 불확실한 내용은 비워 두세요."
    : hasReadings ? "직접 입력하거나 지운 칸은 그대로 두었어요."
    : hasText && compact ? "뒷면을 추가하거나 제품명을 직접 적어 주세요."
    : hasText ? "아래에서 스캔한 원문을 보고 필요한 내용을 직접 입력해 주세요."
    : "글자가 잘 보이게 찍은 사진을 추가하거나 직접 입력해 주세요.";

  return (
    <section className={`rounded-2xl border border-line-subtle bg-tint text-sm ${compact ? "px-3 py-1" : "px-4 py-3"}`}>
      <div className="flex items-center justify-between gap-1">
        <div role="status" className="flex min-w-0 items-center gap-2 font-bold break-keep">
          {busy && <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-2 border-brand border-t-transparent motion-safe:animate-spin" />}
          {title}
        </div>
        <button type="button" className="min-h-11 shrink-0 font-semibold underline underline-offset-4"
          onClick={busy || filled ? scan.stop : scan.start}>
          {busy ? "건너뛰기" : filled ? "자동 입력 지우기" : "다시 스캔"}
        </button>
      </div>
      <p className="break-keep leading-relaxed">{text}</p>
      {pages && hasText && (
        <details className={compact ? "" : "mt-2"}>
          <summary className="cursor-pointer py-2 font-semibold">스캔한 원문 보기</summary>
          <p className="mb-2 break-keep text-muted">잘못 읽은 글자가 있을 수 있어요. 제조일과 구분이 어렵거나 연·월만 있는 기한은 자동으로 넣지 않아요.</p>
          <div className="max-h-60 space-y-3 overflow-y-auto rounded-xl bg-background p-3">
            {pages.map((page, index) => (
              <div key={index}>
                <strong>{PHOTO_LABELS[index]}</strong>
                <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{page.map(item => item.text).join("\n") || "읽은 글자가 없어요."}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
