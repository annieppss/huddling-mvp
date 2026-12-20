import Image from "next/image";

// Replay the label and translation from a real scan without loading OCR on the landing page.
export function ScanExample() {
  return (
    <div className="scan-example text-left">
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
    </div>
  );
}
