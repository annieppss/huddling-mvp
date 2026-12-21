import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, RefObject } from "react";
import { PHOTO_LABELS } from "@/app/cards/card.types";
import type { PhotoSource } from "@/app/cards/card.types";
import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";

const types = ["image/jpeg", "image/png", "image/webp"];
const subscribeToNothing = () => () => {};

async function checkedPhoto(file: File) {
  if (!types.includes(file.type)) throw new Error("JPEG, PNG, WebP 사진을 선택해 주세요.");
  if (file.size > 10_000_000) throw new Error("사진 한 장당 10MB까지 올릴 수 있어요.");
  try {
    const image = await createImageBitmap(file);
    image.close();
  } catch {
    throw new Error("사진을 열 수 없어요. 다른 사진을 선택해 주세요.");
  }
  return file.slice(0, file.size, file.type);
}

type Props<T extends PhotoSource> = {
  photos: readonly T[];
  compact?: boolean;
  input?: RefObject<HTMLInputElement | null>;
  onChange: (photos: (T | Blob)[]) => void;
  checking: boolean;
  onChecking: (busy: boolean) => void;
};

function PhotoIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M3 16l5-5 5 5 3-3 5 5M19 2v6m-3-3h6"/>
    </svg>
  );
}

function Preview({ source, side }: { source: PhotoSource; side: string }) {
  const photo = useCardPhoto(source);
  const zoom = useRef<HTMLDialogElement>(null);
  return (
    <>
      <CardPhoto photo={photo} alt={side + " 미리보기"} />
      {photo.url && (
        <button type="button" aria-label={side + " 원본 보기"} aria-haspopup="dialog" className="absolute inset-0"
          onClick={() => zoom.current?.showModal()} />
      )}
      <dialog ref={zoom} aria-label={side + " 확인"} className="m-auto w-[94vw] max-w-3xl rounded-2xl bg-background p-2 backdrop:bg-foreground/80">
        <div className="flex items-center justify-between pl-3 font-semibold">
          {side}
          <button type="button" className="min-h-11 rounded-lg px-3" onClick={() => zoom.current?.close()}>닫기</button>
        </div>
        <div className="relative h-[72dvh]"><CardPhoto photo={photo} alt={side + " 확대"} /></div>
      </dialog>
    </>
  );
}

const inputIds = ["card-front-replacement", "card-back-photo", "card-extra-photo"];

export function PhotoPicker<T extends PhotoSource>({ photos, input, onChange, checking, onChecking, compact }: Props<T>) {
  // A file chosen before React attaches onChange would be lost during hydration.
  const ready = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const [error, setError] = useState("");
  const revision = useRef(0);
  useEffect(() => () => { revision.current += 1; }, []);

  async function select(event: ChangeEvent<HTMLInputElement>, index?: number) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length || checking) return;
    const current = ++revision.current;
    setError("");
    onChecking(true);
    try {
      const replacing = index !== undefined && index < photos.length;
      const limit = index === undefined ? PHOTO_LABELS.length : replacing ? 1 : PHOTO_LABELS.length - photos.length;
      if (files.length > limit) {
        throw new Error(replacing ? "바꿀 사진 한 장만 골라 주세요." : `사진은 최대 3장까지 올릴 수 있어요. ${limit}장 이내로 다시 골라 주세요.`);
      }
      const selected: Blob[] = [];
      for (const file of files) {
        selected.push(await checkedPhoto(file));
        if (revision.current !== current) return;
      }
      onChange(index === undefined ? selected : [...photos.slice(0, index), ...selected, ...photos.slice(index + 1)]);
    } catch (cause) {
      if (revision.current === current) setError(cause instanceof Error ? cause.message : "사진을 다시 선택해 주세요.");
    } finally {
      if (revision.current === current) onChecking(false);
    }
  }

  function picker(index: number, label: string) {
    return (
      <input type="file" id={inputIds[index]}
        aria-label={label} aria-describedby="photo-hint" accept={types.join(",")}
        multiple={index === photos.length && index < PHOTO_LABELS.length - 1}
        onChange={event => void select(event, index)}
        className="absolute inset-0 size-full cursor-pointer opacity-0" />
    );
  }

  function swap(a: number, b: number) {
    setError("");
    const next = [...photos];
    [next[a], next[b]] = [next[b], next[a]];
    onChange(next);
  }

  return (
    <fieldset className="min-w-0" disabled={!ready || checking} aria-busy={!ready || checking}>
      <legend className="flex w-full items-center justify-between font-semibold">
        약 사진 <span className="text-sm font-medium text-muted">{photos.length} / 3</span>
      </legend>
      <label className={`relative mt-2 flex items-center justify-center rounded-xl border focus-within:outline-2 focus-within:outline-sky ${
        photos.length
          ? "min-h-11 gap-2 border-line-subtle bg-background text-sm"
          : "min-h-32 flex-col gap-1 border-dashed border-line bg-surface p-3"
      }`}>
        <PhotoIcon />
        <span className="font-bold">{!ready ? "사진첩 준비 중…" : photos.length ? "사진첩에서 전체 다시 선택" : "사진첩에서 선택"}</span>
        <span id="album-limit" className="text-sm font-normal text-muted">
          {photos.length ? "최대 3장" : compact ? "최대 3장 · 첫 사진이 대표 사진이에요" : "한 번에 최대 3장까지 고를 수 있어요."}
        </span>
        {ready && <input ref={input} id="card-photo" type="file" multiple accept={types.join(",")}
          aria-label={photos.length ? "사진첩에서 전체 다시 선택" : "사진첩에서 선택"}
          aria-describedby="album-limit photo-hint" onChange={event => void select(event)}
          className="absolute inset-0 size-full cursor-pointer opacity-0" />}
      </label>
      {photos.length > 0 && (
        <div className={photos.length === 1 ? "mt-2 grid grid-cols-2 gap-3" : "mt-2 grid grid-cols-3 gap-2"}>
          {PHOTO_LABELS.slice(0, photos.length + 1).map((side, index) => {
            const source = photos[index];
            if (!source) return (
              <label key={side} className={`relative flex ${compact ? "min-h-28" : "min-h-36"} flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line bg-surface text-center text-sm focus-within:outline-2 focus-within:outline-sky`}>
                <PhotoIcon />
                <span className="font-semibold">{index === 1 ? "뒷면 추가" : "사진 추가"}</span>
                <span className="text-xs text-muted">{index === 1 ? "최대 2장" : "설명서 등"}</span>
                {picker(index, index === 1 ? "뒷면 추가" : "세 번째 사진 추가")}
              </label>
            );
            return (
              <div key={side} className="overflow-hidden rounded-2xl border border-line-subtle bg-surface">
                <div className={compact ? "relative h-17 sm:h-28" : "relative h-28 sm:h-44"}>
                  <Preview source={source} side={side} />
                  <button type="button" aria-label={side + " 빼기"} className="absolute top-0 right-0 grid size-11 place-items-center"
                    onClick={() => { setError(""); onChange(photos.filter((_, i) => i !== index)); }}>
                    <span className="grid size-6 place-items-center rounded-full bg-foreground/80 text-white">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 3l10 10M3 13 13 3" /></svg>
                    </span>
                  </button>
                </div>
                <label className="relative flex min-h-11 items-center justify-center gap-1 border-t border-line-subtle bg-background text-sm font-semibold focus-within:outline-2 focus-within:outline-sky">
                  {side}
                  <svg className="text-muted" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M2 14l1-4 8-8q1-1 2 0l1 1q1 1 0 2l-8 8-4 1ZM10 3l3 3" />
                  </svg>
                  {picker(index, side + " 변경")}
                </label>
              </div>
            );
          })}
        </div>
      )}
      {photos.length > 1 && (
        <div className="flex justify-center gap-4 text-sm font-semibold">
          <button type="button" className="min-h-11 rounded-lg px-1" onClick={() => swap(0, 1)}>
            <span aria-hidden="true">⇄　</span>앞뒤 바꾸기
          </button>
          {photos.length === 3 && <button type="button" className="min-h-11 rounded-lg px-1" onClick={() => swap(1, 2)}>뒷면과 3번째 바꾸기</button>}
        </div>
      )}
      <p id="photo-hint" className={`text-sm break-keep text-muted ${compact ? "mt-1" : "mt-2"}`}>
        {compact ? (photos.length ? "첫 사진이 대표로 보여요. ×를 누르면 사진을 빼요." :
          <>앞면, 뒷면, 설명서 순으로 골라 주세요.<br />JPEG, PNG, WebP · 한 장당 최대 10MB</>)
          : photos.length ? "×로 사진을 빼면 남은 사진만 반영해요. 약장과 공유 카드에는 첫 사진이 보여요." : "앞면, 뒷면, 설명서 순서로 골라 주세요. 첫 사진이 대표 사진이 돼요. JPEG, PNG, WebP · 한 장당 최대 10MB"}
      </p>
      {checking && <p role="status" className="mt-2 text-sm text-muted">사진을 열고 있어요.</p>}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
    </fieldset>
  );
}
