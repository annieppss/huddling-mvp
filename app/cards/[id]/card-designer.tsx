import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CHARACTERS, FRAMES, prepareStickerPhoto, SIDES, STICKERS, STICKER_SHEET } from "@/app/cards/share-card";
import type { CardSide, CardStyle } from "@/app/cards/share-card";
import "./card-designer.css";

const tools = ["프레임", "글자 크기", "스티커", "전할 말"];

function openDesigner(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
}

function CardPreview({ png, expanded, toggle, side }: {
  side: CardSide;
  png?: Blob;
  expanded: boolean;
  toggle: () => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!png || !image.current) return;
    const url = URL.createObjectURL(png);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [png]);

  return (
    <button type="button" className="print-preview" onClick={toggle}
      aria-label={expanded ? "미리보기 줄이기" : "미리보기 확대"} disabled={!png}>
      {/* The ref owns each temporary, local PNG URL until the next preview. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={image} alt={"내려받을 모약기록 " + SIDES[side]} />
      {!png && <span role="status">PNG 만드는 중…</span>}
      <i aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6M7 10h6" />
          {!expanded && <path d="M10 7v6" />}
        </svg>
      </i>
    </button>
  );
}

function Sticker({ name, photo }: { name: CardStyle["sticker"]; photo?: HTMLImageElement }) {
  if (name === "none") return (
    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2">
      <circle cx="20" cy="20" r="14" /><path d="M10 30 30 10" />
    </svg>
  );
  if (name === "custom") return photo
    ? <Image src={photo.src} unoptimized width={40} height={40} className="size-10 rounded-sm object-contain" alt="" />
    : <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <rect x="3" y="5" width="24" height="23" rx="4" /><circle cx="11" cy="13" r="2" />
        <path d="m4 25 6-5 4 3 6-7 7 6M24 2v9m-4-5h9" />
      </svg>;
  return (
    <svg width="56" height="40" viewBox="0 0 150 100" aria-hidden="true">
      {CHARACTERS[name].map(({ cell, x, y, size }) => (
        <svg key={cell} x={x} y={y} width={size} height={size} viewBox={cell + " 0 1 1"} overflow="hidden">
          <image href={STICKER_SHEET} width="2" height="1" />
        </svg>
      ))}
    </svg>
  );
}

function PhotoSize({ label, value, onChange }: { label: string; value: number; onChange: (size: number) => void }) {
  return (
    <label className="print-scale">
      <span>{label}</span><span>{value}%</span>
      <input type="range" aria-label={label} min={40} max={100} step={5} value={value}
        aria-valuetext={value + "%"} onChange={event => onChange(event.currentTarget.valueAsNumber)} />
    </label>
  );
}

export function CardDesigner({ style, side, onSide, onChange, onClose, png, disabled, failed, actions }: {
  style: CardStyle;
  side: CardSide;
  onSide: (side: CardSide) => void;
  onChange: (next: CardStyle) => void;
  onClose: () => void;
  png?: Blob;
  disabled: boolean;
  failed: boolean;
  actions: (busy: boolean) => ReactNode;
}) {
  const [tool, setTool] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [checking, setChecking] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { frame, dark, large, stickerPhoto } = style;
  const busy = checking || disabled;

  function updateFront(changes: Partial<CardStyle>) {
    onSide("front");
    onChange({ ...style, ...changes });
  }

  function dismiss() {
    if (expanded) setExpanded(false);
    else if (!busy) onClose();
  }

  async function attach(file?: File) {
    if (!file || busy) return;
    setPhotoError("");
    setChecking(true);
    try {
      const image = await prepareStickerPhoto(file);
      updateFront({ sticker: "custom", stickerPhoto: image, stickerSize: 100 });
    } catch {
      setPhotoError("사진을 열 수 없어요. 10MB 이하의 JPEG, PNG, WebP 사진을 골라 주세요.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <dialog ref={openDesigner} aria-labelledby="designer-title" data-dark={dark}
      data-expanded={expanded} data-side={side} data-large={large} className="card-designer"
      onCancel={event => {
        event.preventDefault();
        dismiss();
      }}>
      <header>
        <h2 id="designer-title">{expanded ? "카드 미리보기" : "공유 카드 꾸미기"}</h2>
        {!expanded && (
          <div className="tone-picker" role="group" aria-label="카드 모드">
            <button type="button" aria-label="라이트 모드" aria-pressed={!dark} disabled={busy} onClick={() => onChange({ ...style, dark: false })}>
              <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>
              </svg>
              <span>라이트</span>
            </button>
            <button type="button" aria-label="다크 모드" aria-pressed={dark} disabled={busy} onClick={() => onChange({ ...style, dark: true })}>
              <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>
              </svg>
              <span>다크</span>
            </button>
          </div>
        )}
        <button type="button" className="designer-close" disabled={busy}
          aria-label={expanded ? "꾸미기로 돌아가기" : "꾸미기 닫기"} onClick={dismiss}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="designer-body">
        <section className="print-stage" aria-label="카드 미리보기">
          {!expanded && <div className="print-faces" role="group" aria-label="카드 앞뒷면">
            {(["front", "back"] as const).map(face =>
              <button type="button" key={face} aria-pressed={side === face}
                disabled={busy} onClick={() => onSide(face)}>{SIDES[face]}</button>
            )}
          </div>}
          {failed ? <p role="alert">미리보기를 만들지 못했어요.</p>
            : <CardPreview key={side} side={side} png={png} expanded={expanded} toggle={() => setExpanded(!expanded)} />}
        </section>
        {!expanded && <div className="designer-options">
          <div className="designer-tools" role="group" aria-label="꾸미기 항목">
            {tools.map((label, index) =>
              <button type="button" key={label} aria-pressed={tool === index} disabled={busy} onClick={() => { setTool(index); if (index !== 1) onSide("front"); }}>{label}</button>
            )}
          </div>
          <fieldset disabled={busy} className="designer-fields">
            <div className="designer-group" data-active={tool === 0}>
              <h3>프레임</h3>
              <div className="designer-choices print-frames" role="group" aria-label="프레임">
                {(Object.keys(FRAMES) as (keyof typeof FRAMES)[]).map(name => (
                  <button type="button" key={name} aria-pressed={name === frame} onClick={() => updateFront({ frame: name })}>
                    <i className={"sample-frame sample-" + name} aria-hidden="true" />{FRAMES[name]}
                  </button>
                ))}
              </div>
              <PhotoSize label="제품 사진 크기" value={style.photoSize} onChange={photoSize => updateFront({ photoSize })} />
            </div>
            <div className="designer-group" data-active={tool === 1}>
              <h3>글자 크기</h3>
              <div className="designer-choices text-sizes" role="group" aria-label="글자 크기">
                {[false, true].map(big =>
                  <button key={String(big)} type="button" aria-pressed={big === large}
                    onClick={() => onChange({ ...style, large: big })}>
                    <b aria-hidden="true">가</b>{big ? "큰 글씨" : "기본"}
                  </button>
                )}
              </div>
            </div>
            <div className="designer-group" data-active={tool === 2}>
              <h3>스티커</h3>
              <div className="designer-choices print-stickers" role="group" aria-label="스티커">
                {(Object.keys(STICKERS) as (keyof typeof STICKERS)[]).map(name => (
                  <button type="button" key={name} aria-pressed={style.sticker === name} aria-label={STICKERS[name]}
                    onClick={() => {
                      setPhotoError("");
                      if (name === "custom" && !stickerPhoto) input.current?.click();
                      else updateFront({ sticker: name });
                    }}>
                    <Sticker name={name} photo={stickerPhoto} />{STICKERS[name]}
                  </button>
                ))}
              </div>
              <input ref={input} hidden type="file" aria-label="사진 스티커 추가" accept="image/jpeg,image/png,image/webp"
                onChange={event => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  void attach(file);
                }} />
              {style.sticker === "custom" && stickerPhoto && (
                <div className="sticker-options">
                  <PhotoSize label="사진 스티커 크기" value={style.stickerSize}
                    onChange={stickerSize => updateFront({ stickerSize })} />
                  <button type="button" onClick={() => input.current?.click()}>교체</button>
                  <button type="button" onClick={() => {
                    setPhotoError("");
                    updateFront({ sticker: "none", stickerPhoto: undefined, stickerSize: 100 });
                  }}>삭제</button>
                </div>
              )}
              {checking && <p role="status">사진 스티커를 준비하고 있어요.</p>}
              {photoError && <p role="alert" className="text-danger">{photoError}</p>}
            </div>
            <div className="designer-group" data-active={tool === 3}>
              <div className="flex items-center justify-between">
                <label htmlFor="share-message">전할 말</label>
                <span>{style.message.length} / 60</span>
              </div>
              <textarea id="share-message" rows={2} value={style.message} maxLength={60}
                placeholder="선물에 담을 한마디를 적어 주세요"
                onChange={event => updateFront({ message: event.currentTarget.value })} />
            </div>
          </fieldset>
        </div>}
      </div>
      {!expanded && <footer>
        <p>앞면은 제품 사진과 이름, 뒷면은 용도와 쓰는 법을 담아요.</p>
        {actions(checking)}
      </footer>}
    </dialog>
  );
}
