"use client";

import { useRef, useState, useSyncExternalStore } from "react";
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

export function CabinetProfile() {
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
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 7 0 0 1 16 0" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="profile-title"
        className="m-auto w-md max-w-[calc(100%-40px)] rounded-2xl border border-line-subtle bg-background p-5 text-foreground backdrop:bg-foreground/50"
      >
        <form
          className="space-y-4 break-keep"
          onSubmit={(event) => {
            event.preventDefault();
            save(field.current?.value.trim() ?? "");
          }}
        >
          <h2 id="profile-title" className="text-2xl font-bold">마이페이지</h2>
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
      </dialog>
    </>
  );
}
