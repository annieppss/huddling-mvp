import Image from "next/image";

// Replay the label and translation from a real scan without loading OCR on the landing page.
export function ScanExample() {
  return (
    <div className="scan-example h-full text-left">
      <div className="flex items-center justify-between pb-[3cqw]" aria-hidden="true">
        <strong className="text-[7cqw] font-extrabold">모약기록</strong>
        <div className="grid rounded-full bg-tint px-[3cqw] py-[1cqw] text-[5cqw] font-bold text-brand-ink">
          <span className="scan-step scan-reading">자동 스캔 중</span>
          <span className="scan-step scan-translating">번역 중</span>
          <span className="scan-step scan-done flex items-center justify-center gap-1">
            <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none">
              <path d="m2 8 4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            번역 완료
          </span>
        </div>
      </div>
      <div className="relative aspect-[5/3] overflow-hidden rounded-xl bg-surface">
        <Image src="/landing/sana-front.webp" alt="자동 스캔 예시로 사용한 일본 아이크림의 포장 사진" fill unoptimized />
        <Image src="/landing/sana-label.webp" alt="" fill unoptimized className="scan-back" />
        <div className="scan-beam absolute inset-x-0 inset-y-[8%]" />
        <div className="scan-highlight absolute top-[51%] left-[3%] h-[10%] w-[90%] rounded-sm border-2 border-brand" />
      </div>
      <div className="my-[4cqw] px-[4cqw]">
        <p className="text-[5cqw] font-semibold text-muted">일본어 원문</p>
        <div className="scan-field mt-[1cqw] text-[5.6cqw]">
          <p className="scan-original" lang="ja">サナ なめらか本舗<br />リンクルアイクリーム N 20g</p>
        </div>
      </div>
      <div className="rounded-xl bg-tint px-[4cqw] py-[3cqw]">
        <p className="text-[5cqw] font-bold text-brand-ink">한국어 제품명</p>
        <div className="scan-field mt-[1cqw] text-[7.2cqw] font-extrabold">
          <p className="scan-result">사나 나메라카혼포<br />링클 아이크림 N 20g</p>
        </div>
      </div>
      <div className="scan-review pt-[10cqw] text-[5.5cqw] font-semibold">
        <div className="flex justify-between border-b border-line-subtle py-[3cqw]">
          <span className="text-muted">용도 · 직접 입력</span>
          <span className="scan-memo">눈가 보습</span>
        </div>
        <div className="flex justify-between py-[3cqw]">
          <span className="text-muted">분류 · 직접 선택</span>
          <span>의약품 아님</span>
        </div>
        <div className="my-[4cqw] flex items-center gap-[2cqw] rounded-lg bg-surface p-[3cqw] text-[4.7cqw]">
          <svg className="size-[7cqw] rounded-sm border border-line bg-background" viewBox="0 0 16 16" aria-hidden="true">
            <g className="scan-checked">
              <rect width="16" height="16" fill="var(--color-brand)" />
              <path d="m3 8 3 3 7-7" stroke="white" strokeWidth="2" fill="none" />
            </g>
          </svg>
          자동 입력된 내용을 포장과 대조했어요
        </div>
        <div className="relative overflow-hidden rounded-xl bg-brand py-[4cqw] text-center font-bold text-on-brand">
          저장
          <span className="landing-tap" aria-hidden="true" />
          <span className="scan-saved absolute inset-0 grid place-items-center bg-foreground">내 약장에 저장했어요.</span>
        </div>
      </div>
    </div>
  );
}
