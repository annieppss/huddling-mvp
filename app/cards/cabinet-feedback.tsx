"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { feedbackKey, rememberFeedback, submitFeedback, type FeedbackView } from "@/app/cards/feedback.store";
import "./cabinet-feedback.css";

const steps = [
  {
    title: "첫인상",
    questions: [
      { key: "first", label: "어떤 앱인지 언제 알았나요?", options: ["첫 화면에서", "써 본 뒤", "아직 몰라요"] },
      { key: "guide", label: "처음 나오는 사용법 안내가 도움이 됐나요?", options: ["네", "보통이에요", "아니요", "건너뛰었어요"] },
    ],
  },
  {
    title: "사용 경험",
    questions: [
      { key: "issues", label: "기록하면서 어디서 헷갈렸나요?", options: ["기록 버튼", "사진 등록", "내용 입력", "분류 선택", "기타", "없었어요"] },
      { key: "name", label: "‘모약기록’이라는 이름이 자연스러운가요?", options: ["자연스러워요", "어색해요", "뜻을 모르겠어요"] },
      { key: "design", label: "화면에서 불편했던 부분이 있나요?", options: ["글자 크기", "버튼 위치", "사진 크기", "색상", "기타", "없었어요"] },
    ],
  },
  {
    title: "마지막 의견",
    questions: [
      { key: "again", label: "앞으로도 이 앱을 사용할 것 같나요?", options: ["네", "글쎄요", "아니요"] },
    ],
  },
] as const;
type Question = typeof steps[number]["questions"][number]["key"];
type SubmitState = "ready" | "sending" | "failed" | "saved" | "duplicate";

function isMultiple(key: Question) {
  return key === "issues" || key === "design";
}

function toggleIssue(previous: string[], option: string) {
  if (previous.includes(option)) return previous.filter((value) => value !== option);
  if (option === "없었어요") return [option];
  return [...previous.filter((value) => value !== "없었어요"), option];
}

export function CabinetFeedback({ view, setView }: {
  view: FeedbackView;
  setView: (next: FeedbackView) => void;
}) {
  const [answers, setAnswers] = useState<Record<Question, string[]>>({
    first: [], guide: [], issues: [], name: [], design: [], again: [],
  });
  const [improvement, setImprovement] = useState("");
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<SubmitState>("ready");
  const dialog = useRef<HTMLDialogElement>(null);
  const stepTitle = useRef<HTMLSpanElement>(null);
  const sending = useRef(false);
  const current = steps[step];
  const last = step === steps.length - 1;
  const canContinue = current.questions.every(({ key }) => answers[key].length > 0);
  const complete = status === "saved" || status === "duplicate";

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === feedbackKey && event.newValue === "done") setView("done");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [setView]);

  useEffect(() => {
    if (view === "after-save") {
      // Allow the save confirmation to finish. Don't interrupt another dialog.
      const timer = window.setTimeout(() => {
        const busy = document.querySelector("dialog[open]");
        if (busy) rememberFeedback("minimized");
        setView(busy ? "minimized" : "open");
      }, 3200);
      return () => window.clearTimeout(timer);
    }
    const panel = dialog.current;
    if (view !== "open" || !panel) return;
    rememberFeedback("minimized");
    panel.showModal();
    return () => panel.close();
  }, [view, setView]);

  useEffect(() => {
    if (view !== "open" || complete) return;
    dialog.current?.scrollTo(0, 0);
    stepTitle.current?.focus({ preventScroll: true });
  }, [step, view, complete]);

  function choose(key: Question, option: string) {
    if (sending.current) return;
    setStatus("ready");
    setAnswers((previous) => ({
      ...previous,
      [key]: isMultiple(key) ? toggleIssue(previous[key], option) : [option],
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue || sending.current) return;
    if (!last) {
      setStep(step + 1);
      return;
    }
    sending.current = true;
    setStatus("sending");
    try {
      setStatus(await submitFeedback({
        understood_at: answers.first[0],
        guide_helpfulness: answers.guide[0],
        difficulties: answers.issues,
        name_feedback: answers.name[0],
        design_issues: answers.design,
        reuse_intent: answers.again[0],
        improvement: improvement.trim() || null,
      }));
    } catch {
      setStatus("failed");
    } finally {
      sending.current = false;
    }
  }

  function close() {
    if (!sending.current) setView(complete ? "done" : "minimized");
  }

  if (view === "minimized") {
    return (
      <button type="button" className="feedback-invite btn-secondary" aria-haspopup="dialog" onClick={() => setView("open")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6" />
        </svg>
        의견 남기기
      </button>
    );
  }
  if (view !== "open") return null;

  return (
    <dialog
      ref={dialog}
      className="feedback-popover sheet text-foreground"
      aria-labelledby="feedback-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
      }}
    >
      <button type="button" aria-label="설문 닫기" className="feedback-close grid size-11 place-items-center rounded-full text-muted hover:bg-surface" disabled={status === "sending"} onClick={close}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="m4 4 12 12M16 4 4 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {complete ? (
        <div className="pt-2 text-center" role="status">
          <svg className="mx-auto mb-3" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="22" r="22" fill="var(--color-brand)" />
            <path d="m13 22 6 6 12-13" stroke="var(--color-on-brand)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" fill="none" />
          </svg>
          <h2 className="text-xl font-extrabold" id="feedback-title">{status === "saved" ? "의견 고마워요!" : "이미 응답을 보내셨어요."}</h2>
          <button type="button" className="btn-primary mt-5 w-full" onClick={close}>확인</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="flex items-center gap-2 pr-7">
            <svg className="shrink-0" width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
              <path d="M8 2h10a7 7 0 0 1 7 7v5a7 7 0 0 1-7 7h-7l-6 4v-5a7 7 0 0 1-4-6V9a7 7 0 0 1 7-7Z" fill="var(--color-brand)" />
              <path d="M9 8v1m8-1v1m-8 5q4 4 8 0" stroke="var(--color-on-brand)" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h2 id="feedback-title" className="text-[19px] leading-[140%] font-extrabold tracking-[-1px]">처음 써 보니 어땠어요?</h2>
          </div>
          <div className="mt-[10px] flex items-center gap-3 text-[13px] leading-[140%] font-semibold text-muted tabular-nums">
            <span ref={stepTitle} tabIndex={-1} className="outline-none">
              {current.title}<span className="sr-only">, 총 {steps.length}단계 중 {step + 1}단계</span>
            </span>
            <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-chip" aria-hidden="true">
              <div className="h-full rounded-full bg-brand motion-safe:transition-[width]" style={{ width: Math.round((step + 1) * 100 / steps.length) + "%" }} />
            </div>
            <span aria-hidden="true">{step + 1} / {steps.length}</span>
          </div>
          {current.questions.map(({ key, label, options }) => (
            <fieldset key={key} className="mt-[17px] min-w-0" disabled={status === "sending"}>
              <legend className="mb-2 text-[15px] leading-[140%] font-bold">
                {label}{isMultiple(key) && <span className="ml-2 inline-block text-xs font-medium text-muted">여러 개 선택</span>}
              </legend>
              <div className="feedback-options" data-question={key}>
                {options.map((option) => (
                  <label key={option}>
                    <input type={isMultiple(key) ? "checkbox" : "radio"} name={key} value={option}
                      checked={answers[key].includes(option)} onChange={() => choose(key, option)} />
                    {option}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {last && (
            <div className="mt-[17px]">
              <label htmlFor="feedback-improvement" className="block text-[15px] leading-[140%] font-bold">
                딱 한 가지만 바꿀 수 있다면 무엇인가요? <span className="inline-block text-xs font-medium text-muted">선택</span>
              </label>
              <textarea id="feedback-improvement" rows={3} maxLength={300} className="field resize-y"
                placeholder="바라는 점을 자유롭게 적어 주세요." aria-describedby="feedback-note"
                disabled={status === "sending"} value={improvement}
                onChange={(event) => { setImprovement(event.target.value); setStatus("ready"); }} />
              <div id="feedback-note" className="mt-2 flex justify-between gap-2 text-xs text-muted">
                <span>개인정보와 건강 정보는 적지 마세요.</span>
                <span className="shrink-0 tabular-nums">{improvement.length} / 300</span>
              </div>
            </div>
          )}
          {status === "failed" && <p role="alert" className="mt-3 text-sm text-danger">응답을 보내지 못했어요. 선택한 답은 그대로예요. 다시 시도해 주세요.</p>}
          <div className="feedback-actions mt-5 flex gap-2">
            {step > 0 && (
              <button type="button" className="btn-secondary w-1/3" disabled={status === "sending"}
                onClick={() => { setStatus("ready"); setStep(step - 1); }}>이전</button>
            )}
            <button type="submit" className="btn-primary flex-1 font-bold" disabled={!canContinue || status === "sending"}>
              {!last ? "다음" : status === "sending" ? "보내는 중…" : status === "failed" ? "다시 보내기" : "응답 완료"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
