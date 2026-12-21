import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ExampleExport } from "@/app/cards/[id]/card-export";
import { CardFields, readCardFields } from "@/app/cards/card-fields";
import { CardSummary } from "@/app/cards/card-summary";
import type { MedicineCardFields } from "@/app/cards/card.types";
import { EXAMPLE_FIELDS, EXAMPLE_PHOTOS } from "@/app/cards/example-card";

type Reading = { name: string; originalName: string };
type Step = "review" | "cabinet" | "detail" | "edit";

const columns = "mt-5 grid items-start gap-4 md:mt-8 md:grid-cols-2 md:gap-10";
const actions = "sticky bottom-0 border-t border-line-subtle bg-background pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]";
const title = "text-2xl font-extrabold md:text-[32px] md:leading-tight";

export function ExampleJourney({ photo, viewer, result, prepared, onOpen, children }: {
  photo: Blob;
  viewer: ReactNode;
  result: Reading;
  prepared: boolean;
  onOpen: () => void;
  children?: ReactNode;
}) {
  // The example cabinet exists only inside one scan attempt, even when opened from /cards/new.
  const [saved, setSaved] = useState<MedicineCardFields>();
  const [step, setStep] = useState<Step>("review");
  const [custom, setCustom] = useState(false);
  const [designing, setDesigning] = useState(false);
  const screen = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = screen.current;
    if (!container) return;
    const scroller = container.closest("dialog") ?? document.scrollingElement;
    scroller?.scrollTo(0, 0);
    if (step !== "review") container.querySelector("h1")?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div ref={screen} className="mt-3 md:mt-[6vh]">
      {step === "review" || !saved ? (
        <Review result={result} prepared={prepared} viewer={viewer} previous={saved}
          onSave={card => { setSaved(card); setStep("cabinet"); }} />
      ) : step === "cabinet" ? (
        <section className="mx-auto max-w-xl">
          <h1 tabIndex={-1} className={title}>예시 약장에 저장했어요</h1>
          <p className="mt-2 text-muted">사진을 눌러 방금 저장한 기록을 다시 열어 보세요.</p>
          <div className="mt-6 flex items-center gap-2">
            <h2 className="text-xl font-bold">예시 약장</h2>
            <span className="text-muted">(1개)</span>
          </div>
          <button type="button" onClick={() => { onOpen(); setStep("detail"); }}
            className="mt-3 block w-full overflow-hidden rounded-2xl border border-line-subtle bg-surface text-left hover:border-line">
            <Image src={EXAMPLE_PHOTOS[0]} alt="아이크림 앞면" width={560} height={336} unoptimized
              className="max-h-[32dvh] w-full object-contain" />
            <span className="flex items-center gap-3 border-t border-line-subtle p-4">
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <strong className="block text-pretty">{saved.name || "이름 미확인"}</strong>
                <span className="mt-1 block text-muted">{saved.purpose || "용도 미확인"}</span>
              </span>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m8 5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
          <p className="mt-4 text-sm text-muted">체험을 닫으면 이 기록은 사라져요.</p>
          <button type="button" className="mt-2 min-h-11 font-semibold" onClick={() => setStep("review")}>
            스캔 결과 다시 보기
          </button>
        </section>
      ) : step === "edit" ? (
        <form className="mx-auto max-w-xl space-y-4" onSubmit={event => {
          event.preventDefault();
          setSaved(readCardFields(new FormData(event.currentTarget)));
          setCustom(true);
          setStep("detail");
        }}>
          <h1 tabIndex={-1} className={title}>예시 기록 수정하기</h1>
          <p className="text-sm text-muted">수정한 내용은 예시 약장에만 반영돼요.</p>
          <CardFields card={saved} />
          <div className={actions + " flex gap-2"}>
            <button type="button" className="btn-secondary grow" onClick={() => setStep("detail")}>취소</button>
            <button type="submit" className="btn-primary grow">수정한 내용 저장</button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setStep("cabinet")} className="inline-flex min-h-11 items-center gap-1 font-semibold">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m12 5-5 5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              예시 약장으로
            </button>
            <button type="button" className="min-h-11 font-semibold" onClick={() => setStep("edit")}>수정하기</button>
          </div>
          <h1 tabIndex={-1} className="sr-only">저장한 예시 기록</h1>
          <div className={columns}>
            {viewer}
            <div className="min-w-0 space-y-4">
              <CardSummary card={saved} />
              <div className={actions}>
                <button type="button" className="btn-primary w-full" aria-haspopup="dialog" onClick={() => setDesigning(true)}>
                  공유 카드 꾸미기
                </button>
                <div className="mt-1 font-semibold">
                  {children ?? (
                    <Link href="/cards" prefetch={false} className="flex min-h-11 items-center justify-center">
                      내 약장 시작하기
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
          {designing && <ExampleExport photo={photo} trial={custom ? saved : undefined} label={saved}
            onDismiss={() => setDesigning(false)} />}
        </>
      )}
    </div>
  );
}

function Review({ result, prepared, viewer, previous, onSave }: {
  result: Reading;
  prepared: boolean;
  viewer: ReactNode;
  previous?: MedicineCardFields;
  onSave: (card: MedicineCardFields) => void;
}) {
  const [name, setName] = useState(previous?.name ?? result.name);
  const [purpose, setPurpose] = useState(previous?.purpose ?? EXAMPLE_FIELDS.purpose);
  const original = name === result.originalName;
  const translated = name === result.name;
  const fields = useRef<HTMLDivElement>(null);
  const heading = original ? "제품명을 원문으로 보고 있어요" :
    !translated ? "제품명을 확인해 주세요" :
    prepared ? "미리 준비한 예시 결과예요" : "제품명을 한국어로 옮겼어요";

  useEffect(() => {
    fields.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <>
      <div role="status" aria-atomic="true"><h1 className={title}>{heading}</h1></div>
      <p className="mt-2 text-sm text-muted md:text-base">
        {prepared && !translated && "미리 준비한 예시 결과예요. "}
        의약품이 아닌 아이크림으로 먼저 체험해 보세요.
      </p>
      <div className={columns}>
        {viewer}
        <div ref={fields} className="min-w-0 space-y-4">
          <div className="rounded-2xl bg-tint px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-brand-ink">{original ? "한국어 번역" : "일본어 원문"}</span>
              <button type="button" className="-my-2 min-h-11 text-sm font-semibold underline underline-offset-4"
                onClick={() => setName(translated ? result.originalName : result.name)}>
                {translated ? "원문 사용" : "번역 사용"}
              </button>
            </div>
            <p lang={original ? "ko" : "ja"} className="mt-1 text-pretty break-normal">
              {original ? result.name : result.originalName}
            </p>
          </div>
          <label className="block font-semibold">
            {original ? "제품명 · 원문" : translated ? "한국어 제품명" : "제품명"}
            <textarea rows={1} className="field resize-none font-semibold break-normal [field-sizing:content]" value={name}
              onChange={event => setName(event.target.value.replace(/[\r\n]+/g, " "))} />
          </label>
          <label className="block font-semibold">
            용도 <span className="text-sm font-medium text-muted">· 예시 메모</span>
            <input className="field font-medium" value={purpose} onChange={event => setPurpose(event.target.value)} />
          </label>
          <div className={actions}>
            <button type="button" className="btn-primary w-full" onClick={() => onSave({
              ...(previous ?? EXAMPLE_FIELDS), name, purpose, originalName: original ? undefined : result.originalName,
            })}>
              예시 약장에 저장해 보기
            </button>
            <p className="mt-2 text-center text-sm text-muted">실제 내 약장에는 저장되지 않아요.</p>
          </div>
        </div>
      </div>
    </>
  );
}
