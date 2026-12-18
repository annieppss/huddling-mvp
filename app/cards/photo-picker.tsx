import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, RefObject } from "react";
import { CardPhoto, useCardPhoto } from "@/app/cards/card-photo";

const types = ["image/jpeg", "image/png", "image/webp"];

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

type Props = {
  front?: Blob | string;
  back?: Blob | string;
  input?: RefObject<HTMLInputElement | null>;
  onFront?: (front: Blob, back?: Blob) => void;
  onSwap?: () => void;
  onBack: (back: Blob | null) => void;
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

export function PhotoPicker({ front, back, input, onFront, onBack, onSwap, checking, onChecking }: Props) {
  const [error, setError] = useState("");
  const revision = useRef(0);
  const first = useCardPhoto(front ?? null);
  const second = useCardPhoto(back ?? null);
  useEffect(() => () => { revision.current += 1; }, []);

  async function select(event: ChangeEvent<HTMLInputElement>, rear: boolean) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    const current = ++revision.current;
    setError("");
    onChecking(true);
    try {
      if (files.length > (rear ? 1 : 2)) throw new Error("앞면과 뒷면을 한 장씩, 최대 두 장까지 선택해 주세요.");
      // Validate both before changing either preview. Decode one at a time on phones.
      const photo = await checkedPhoto(files[0]);
      const other = files[1] ? await checkedPhoto(files[1]) : undefined;
      if (revision.current !== current) return;
      if (rear) onBack(photo);
      else onFront?.(photo, other);
    } catch (cause) {
      if (revision.current === current) setError(cause instanceof Error ? cause.message : "사진을 다시 선택해 주세요.");
    } finally {
      if (revision.current === current) onChecking(false);
    }
  }

  function picker(rear: boolean, label: string) {
    return (
      <input ref={rear ? undefined : input} type="file" id={rear ? "card-back-photo" : "card-photo"}
        aria-label={label} aria-describedby="photo-hint" accept={types.join(",")} multiple={!rear}
        onChange={event => void select(event, rear)}
        className="absolute inset-0 size-full cursor-pointer opacity-0" />
    );
  }

  return (
    <fieldset className="min-w-0" disabled={checking} aria-busy={checking}>
      <legend className="flex w-full items-center justify-between font-semibold">
        약 사진 <span className="text-sm font-medium text-muted">{front ? (back ? 2 : 1) : 0} / 2</span>
      </legend>
      {!front ? (
        <label className="relative mt-2 flex min-h-32 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line bg-surface p-3 focus-within:outline-2 focus-within:outline-sky">
          <PhotoIcon />
          <span className="font-bold">사진 선택</span>
          <span className="text-center text-sm break-keep text-muted">한 장만 고르거나 앞뒷면을 함께 골라도 돼요.</span>
          {picker(false, "약 사진 선택")}
        </label>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-3">
          {([false, true] as const).map(rear => {
            const side = rear ? "뒷면" : "앞면";
            if (rear && !back) return (
              <label key={side} className="relative flex min-h-36 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line bg-surface focus-within:outline-2 focus-within:outline-sky">
                <PhotoIcon />
                <span className="font-semibold">뒷면 추가</span>
                <span className="text-sm text-muted">선택 사항</span>
                {picker(true, "뒷면 추가")}
              </label>
            );
            return (
              <div key={side} className="overflow-hidden rounded-2xl border border-line-subtle bg-surface">
                <div className="relative h-32 sm:h-44">
                  <CardPhoto photo={rear ? second : first} alt={side + " 미리보기"} />
                  {rear && <button type="button" aria-label="뒷면 빼기" className="absolute top-0 right-0 grid size-11 place-items-center"
                    onClick={() => { setError(""); onBack(null); }}>
                    <span className="grid size-7 place-items-center rounded-full bg-foreground/80 text-white">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" /></svg>
                    </span>
                  </button>}
                </div>
                <div className="flex min-h-11 items-center justify-between border-t border-line-subtle bg-background px-3 text-sm font-semibold">
                  {side}
                  {(rear || onFront) && <label className="relative -mr-2 flex min-h-11 items-center px-2 text-muted focus-within:outline-2 focus-within:outline-sky">
                    변경{picker(rear, side + " 변경")}
                  </label>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {back && onSwap && (
        <button type="button" className="mx-auto flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold"
          onClick={() => { setError(""); onSwap(); }}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h14l-4-4M17 14H3l4 4" />
          </svg>앞뒤 바꾸기
        </button>
      )}
      <p id="photo-hint" className="mt-2 text-sm break-keep text-muted">
        {front ? "약장 목록과 공유 카드에는 앞면만 보여요." : "JPEG, PNG, WebP · 한 장당 최대 10MB"}
      </p>
      {checking && <p role="status" className="mt-2 text-sm text-muted">사진을 열고 있어요.</p>}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
    </fieldset>
  );
}
