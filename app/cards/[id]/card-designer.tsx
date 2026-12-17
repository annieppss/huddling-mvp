import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  DEFAULT_BACKGROUND, EFFECTS, FRAMES, needsPhoto, prepareAlbumPhoto, STICKERS, STICKER_CROPS, usesBackground,
} from "@/app/cards/share-card";
import type { BackgroundSettings, CardStyle } from "@/app/cards/share-card";
import "./card-designer.css";

const tools = ["프레임", "글자 크기", "스티커", "전할 말"];

function openDesigner(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
}

function CardPreview({ png, expanded, toggle }: {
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
      <img ref={image} alt="내려받을 모약기록" />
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

function Sticker({ name }: { name: keyof typeof STICKERS }) {
  if (name === "none") return (
    <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2">
      <circle cx="20" cy="20" r="14" /><path d="M10 30 30 10" />
    </svg>
  );
  const { x, y, size } = STICKER_CROPS[name];
  return (
    <svg width="34" height="34" viewBox="0 0 96 96" className="overflow-hidden rounded-full" aria-hidden="true">
      <image href="/rami-chick.png" x={x} y={y} width={size} height={size} />
    </svg>
  );
}

function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}

function BackgroundControls({ settings, onChange, onDone }: {
  settings: BackgroundSettings;
  onChange: (next: BackgroundSettings) => void;
  onDone: (apply: boolean) => void;
}) {
  // At exact cover most landscape photos have no vertical overflow to pan.
  function setPosition(position: BackgroundSettings["position"]) {
    const zoom = position !== 50 && settings.zoom === 100 ? 110 : settings.zoom;
    onChange({ ...settings, position, zoom });
  }

  function setZoom(zoom: number) {
    onChange({ ...settings, zoom, position: zoom === 100 ? 50 : settings.position });
  }

  return (
    <section className="background-controls" aria-label="배경 조절">
      <div className="flex items-center justify-between">
        <h3 tabIndex={-1} ref={focusHeading} className="text-xl font-extrabold">배경 조절</h3>
        <button type="button" className="text-sm font-semibold" onClick={() => onChange(DEFAULT_BACKGROUND)}>초기화</button>
      </div>
      <div>
        <h4>사진 위치</h4>
        <div className="background-segments" role="group" aria-label="사진 위치">
          {([0, 50, 100] as const).map((position, index) => (
            <button key={position} type="button" aria-pressed={position === settings.position}
              onClick={() => setPosition(position)}>{["위", "가운데", "아래"][index]}</button>
          ))}
        </div>
      </div>
      <label>
        <span className="flex justify-between">사진 확대 <span className="font-semibold">{settings.zoom}%</span></span>
        <input type="range" min={100} max={250} step={5} value={settings.zoom}
          aria-label="사진 확대" aria-valuetext={settings.zoom + "%"}
          onChange={event => setZoom(event.currentTarget.valueAsNumber)} />
      </label>
      <div>
        <h4>배경 효과</h4>
        <div className="background-segments" role="group" aria-label="배경 효과">
          {(Object.keys(EFFECTS) as (keyof typeof EFFECTS)[]).map(effect => (
            <button key={effect} type="button" aria-pressed={effect === settings.effect}
              onClick={() => onChange({ ...settings, effect })}>{EFFECTS[effect]}</button>
          ))}
        </div>
        <p>제품 사진과 글자는 그대로 두고 배경에만 적용해요.</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <button type="button" className="btn-secondary" onClick={() => onDone(false)}>취소</button>
        <button type="button" className="btn-primary col-span-2" onClick={() => onDone(true)}>적용</button>
      </div>
    </section>
  );
}

export function CardDesigner({ style, onChange, onClose, png, disabled, failed, actions }: {
  style: CardStyle;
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
  const [previous, setPrevious] = useState<BackgroundSettings | null>(null);
  const adjustButton = useRef<HTMLButtonElement>(null);
  const { frame, dark, large, photo } = style;
  const missing = needsPhoto(style);
  const busy = checking || disabled;

  function finishAdjustment(apply: boolean) {
    if (!apply && previous) onChange({ ...style, background: previous });
    setPrevious(null);
    requestAnimationFrame(() => adjustButton.current?.focus());
  }

  function dismiss() {
    if (expanded) setExpanded(false);
    else if (previous) finishAdjustment(false);
    else if (!busy) onClose();
  }

  async function attach(file?: File) {
    if (!file || busy) return;
    setPhotoError("");
    setChecking(true);
    try {
      const next = await prepareAlbumPhoto(file);
      onChange({ ...style, photo: next, background: DEFAULT_BACKGROUND });
    } catch {
      setPhotoError("사진을 열 수 없어요. 10MB 이하의 JPEG, PNG, WebP 사진을 골라 주세요.");
    } finally {
      setChecking(false);
    }
  }

  function changeFrame(next: keyof typeof FRAMES) {
    setPhotoError("");
    onChange({ ...style, frame: next });
  }

  return (
    <dialog ref={openDesigner} aria-labelledby="designer-title" data-dark={dark}
      data-expanded={expanded} data-adjusting={!!previous} className="card-designer"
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
          aria-label={expanded || previous ? "꾸미기로 돌아가기" : "꾸미기 닫기"} onClick={dismiss}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="designer-body">
        <section className="print-stage" aria-label="카드 미리보기">
          {missing ? (
            <button type="button" disabled={busy} onClick={() => input.current?.click()} className="photo-invite">
              <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="5" y="9" width="31" height="29" rx="5"/><path d="m5 31 11-11 8 8 4-4 8 8"/><circle cx="34" cy="11" r="9" fill="var(--paper)"/><path d="M30 11h8m-4-4v8"/>
              </svg>
              {checking ? "사진을 준비하고 있어요" : "내 사진 불러오기"}
            </button>
          ) : failed ? <p role="alert">미리보기를 만들지 못했어요.</p>
            : <CardPreview png={png} expanded={expanded} toggle={() => setExpanded(!expanded)} />}
        </section>
        {!expanded && previous && (
          <BackgroundControls settings={style.background} onChange={background => onChange({ ...style, background })}
            onDone={finishAdjustment} />
        )}
        {!expanded && !previous && <div className="designer-options">
          <div className="designer-tools" role="group" aria-label="꾸미기 항목">
            {tools.map((label, index) =>
              <button type="button" key={label} aria-pressed={tool === index} onClick={() => setTool(index)}>{label}</button>
            )}
          </div>
          <fieldset disabled={busy} className="designer-fields">
            <div className="designer-group" data-active={tool === 0}>
              <h3>프레임</h3>
              <div className="designer-choices" role="group" aria-label="프레임">
                {(Object.keys(FRAMES) as (keyof typeof FRAMES)[]).map(name => (
                  <button type="button" key={name} aria-pressed={name === frame} onClick={() => changeFrame(name)}>
                    <i className={"sample-frame sample-" + name} aria-hidden="true" />{FRAMES[name]}
                  </button>
                ))}
              </div>
              {usesBackground(frame) && <div className="designer-photos">
                <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  void attach(file);
                }} />
                {photo && (
                  <div className="photo-slots">
                    <button type="button" onClick={() => input.current?.click()}>
                      <Image src={photo.src} width={56} height={56} unoptimized alt="" />
                      배경 사진 바꾸기
                    </button>
                    <button ref={adjustButton} type="button" className="adjust-shot"
                      onClick={() => setPrevious(style.background)}>배경 조절</button>
                    <button type="button" aria-label="배경 사진 제거" className="remove-shot"
                      onClick={() => {
                        setPhotoError("");
                        onChange({ ...style, photo: undefined, background: DEFAULT_BACKGROUND });
                      }}><span aria-hidden="true">×</span></button>
                  </div>
                )}
                <p>{photo ? "글자가 잘 보이도록 배경에만 효과를 적용했어요."
                  : frame === "strip" ? "내 사진 한 장에 네컷 필름 테두리를 더해요." : "내 사진 한 장으로 카드 배경을 꾸며 보세요."}</p>
                {photoError && <p role="alert" className="text-danger">{photoError}</p>}
              </div>}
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
              <div className="designer-choices" role="group" aria-label="스티커">
                {(Object.keys(STICKERS) as (keyof typeof STICKERS)[]).map(name => (
                  <button type="button" key={name} aria-pressed={style.sticker === name} aria-label={STICKERS[name]}
                    onClick={() => onChange({ ...style, sticker: name })}>
                    <Sticker name={name} />{STICKERS[name]}
                  </button>
                ))}
              </div>
            </div>
            <div className="designer-group" data-active={tool === 3}>
              <div className="flex items-center justify-between">
                <label htmlFor="share-message">전할 말</label>
                <span>{style.message.length} / 60</span>
              </div>
              <textarea id="share-message" rows={2} value={style.message} maxLength={60}
                placeholder="선물에 담을 한마디를 적어 주세요"
                onChange={event => onChange({ ...style, message: event.currentTarget.value })} />
            </div>
          </fieldset>
        </div>}
      </div>
      {!expanded && !previous && <footer>
        <p>배경 사진과 전할 말은 이 이미지에만 들어가요.</p>
        {actions(checking)}
      </footer>}
    </dialog>
  );
}
