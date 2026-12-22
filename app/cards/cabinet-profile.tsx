"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { isDeviceApp } from "@/app/cards/app-platform";
import { useSaveNotice } from "@/app/cards/save-notice";

// An optional display preference, never part of the user's cards or exports.
const nicknameKey = "igemwoyak.cabinet.nickname";

function readNickname() {
  try {
    return localStorage.getItem(nicknameKey) ?? "";
  } catch {
    return "";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(nicknameKey, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(nicknameKey, onChange);
  };
}

export function CabinetProfile({ onReplay, onExample, onFeedback }: {
  onReplay: () => void;
  onExample: () => void;
  onFeedback?: () => void;
}) {
  const nickname = useSyncExternalStore(subscribe, readNickname, () => "");
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);
  const notify = useSaveNotice();

  function save(value: string) {
    try {
      if (value) localStorage.setItem(nicknameKey, value);
      else localStorage.removeItem(nicknameKey);
    } catch {
      setFailed(true);
      return;
    }
    window.dispatchEvent(new Event(nicknameKey));
    dialog.current?.close();
    notify({ text: value ? "별명을 저장했어요." : "별명을 지웠어요." });
  }

  return (
    <>
      <button
        type="button"
        aria-label={nickname ? `${nickname} 마이페이지` : "마이페이지"}
        aria-haspopup="dialog"
        onClick={() => {
          setFailed(false);
          if (field.current) field.current.value = nickname;
          dialog.current?.showModal();
        }}
        className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-surface active:bg-surface-hover"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="shrink-0">
          <circle cx="12" cy="6.75" r="4.75" />
          <path d="M3 22a9 7.75 0 0 1 18 0" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="profile-title"
        className="sheet mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-xl rounded-t-[24px] bg-background p-5 pb-[calc(24px+env(safe-area-inset-bottom))] text-foreground backdrop:bg-foreground/50"
      >
        <form
          className="space-y-4 break-keep"
          onSubmit={(event) => {
            event.preventDefault();
            save(field.current?.value.trim() ?? "");
          }}
        >
          <div className="flex items-center justify-between">
            <h2 id="profile-title" className="text-xl font-bold">마이페이지</h2>
            <button type="button" className="grid size-11 place-items-center" aria-label="닫기" onClick={() => dialog.current?.close()}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <label className="block font-semibold">
            별명 <span className="font-normal text-muted">(선택)</span>
            <input
              ref={field}
              className="field font-normal"
              placeholder="어떻게 불러드릴까요?"
              autoComplete="off"
              maxLength={12}
              aria-describedby="nickname-note"
            />
          </label>
          <p className="text-muted" id="nickname-note">별명은 이 브라우저에만 저장돼요. 다른 사람에게 건네는 이미지에는 표시되지 않아요.</p>
          {failed && <p role="alert" className="text-danger">별명을 저장하지 못했어요. 브라우저의 저장 설정을 확인해 주세요.</p>}
          <div className="grid grid-cols-2 gap-4">
            <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>취소</button>
            <button type="submit" className="btn-primary bg-foreground active:bg-muted">저장</button>
          </div>
          {nickname && <button type="button" className="min-h-11 w-full font-semibold text-danger" onClick={() => save("")}>별명 지우기</button>}
        </form>
        <div className="mt-5 divide-y divide-line-subtle border-y border-line-subtle">
          {[
            { label: "사용법 다시 보기", open: onReplay, path: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h0" },
            { label: "예시 모약기록 보기", open: onExample, path: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14" },
            ...(onFeedback ? [{ label: "의견 보내기", open: onFeedback, path: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6" }] : []),
          ].map(({ label, open, path }) => (
            <button key={label} type="button" className="flex min-h-14 w-full items-center gap-3 font-semibold" aria-haspopup="dialog"
              onClick={() => { dialog.current?.close(); open(); }}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none">
                <path d={path} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {label}
              <svg className="ml-auto text-muted" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none">
                <path d="m7 4 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
          {isDeviceApp && (
            <Link href="/settings" prefetch={false} className="flex min-h-14 items-center gap-3 font-semibold"
              onClick={() => dialog.current?.close()}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 8v8M8 12h8" /><circle cx="12" cy="12" r="9" />
              </svg>
              알림 및 개인정보 설정
              <span className="ml-auto text-muted" aria-hidden="true">›</span>
            </Link>
          )}
          {!isDeviceApp && (
            <>
              <Link href="/mobile/privacy" prefetch={false} className="flex min-h-14 items-center gap-3 font-semibold"
                onClick={() => dialog.current?.close()}>
                개인정보 처리방침
                <span className="ml-auto text-muted" aria-hidden="true">›</span>
              </Link>
              <Link href="/mobile/support" prefetch={false} className="flex min-h-14 items-center gap-3 font-semibold"
                onClick={() => dialog.current?.close()}>
                고객 지원 및 데이터 삭제
                <span className="ml-auto text-muted" aria-hidden="true">›</span>
              </Link>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
