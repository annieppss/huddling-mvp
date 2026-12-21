import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode, Ref } from "react";
import { CHARACTERS, FRAMES, STICKERS, STICKER_SHEET } from "@/app/cards/share-card";
import { paintCard, stickerBounds, type Artwork } from "@/app/cards/paint-card-frame";
import type { StickerPosition, CardStyle } from "@/app/cards/share-card";
import "./card-designer.css";

const tools = ["프레임", "글자 크기", "스티커", "전할 말"];

function openDesigner(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
}

function limit(value: number) {
  return Math.round(Math.min(100, Math.max(0, value)));
}

function CardPreview({ preview, art, position, move, expanded, toggle, ready, disabled }: {
  preview: Ref<HTMLDivElement>;
  art?: Artwork;
  position: StickerPosition;
  move: (next: StickerPosition) => void;
  expanded: boolean;
  toggle: () => void;
  ready: boolean;
  disabled: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; scale: number } | null>(null);
  const [dragging, setDragging] = useState<StickerPosition | null>(null);
  const current = dragging ?? position;
  useLayoutEffect(() => {
    if (art && canvas.current) paintCard(canvas.current, art, current);
  }, [art, current]);

  if (!art) return <p role="status">PNG 만드는 중…</p>;
  const { width, height } = art.paper;
  const bounds = stickerBounds(art, current);
  return (
    <>
      <div ref={preview} className="print-preview" aria-busy={!ready}>
        <div className="print-card" style={{ "--fit": "calc(100cqh * " + width + " / " + height + ")" } as CSSProperties}>
          <button className="preview-image" type="button" disabled={!ready} onClick={toggle}
            aria-label={expanded ? "미리보기 줄이기" : "미리보기 확대"}>
            <canvas ref={canvas} aria-label="내려받을 모약기록" />
          </button>
          {art.sticker && <button type="button" className="sticker-drag" aria-label="스티커 위치 이동"
            title="끌어서 옮기거나 방향키를 사용하세요" disabled={disabled}
            style={{
              left: (bounds.left + bounds.size / 2) * 100 / width + "%",
              top: (bounds.top + bounds.size / 2) * 100 / height + "%",
              width: bounds.size * 100 / width + "%",
            }}
            onClick={event => {
              if (event.detail === 0) move({ ...position, x: position.x < 50 ? 100 : 0 });
            }}
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0 || !canvas.current) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY,
                scale: width / canvas.current.getBoundingClientRect().width };
            }}
            onPointerMove={event => {
              const start = drag.current;
              if (!start || start.id !== event.pointerId) return;
              setDragging({
                ...position,
                x: limit(position.x + (event.clientX - start.x) * start.scale * 100 / bounds.rangeX),
                y: limit(position.y + (event.clientY - start.y) * start.scale * 100 / bounds.rangeY),
              });
            }}
            onPointerUp={event => {
              if (drag.current?.id === event.pointerId && dragging) move(dragging);
              drag.current = null;
              setDragging(null);
            }}
            onLostPointerCapture={() => { drag.current = null; setDragging(null); }}
            onKeyDown={event => {
              const steps: Record<string, number[]> = {
                ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5],
              };
              const step = steps[event.key];
              if (!step) return;
              event.preventDefault();
              move({ ...position, x: limit(position.x + step[0]), y: limit(position.y + step[1]) });
            }} />}
        </div>
      </div>
      {!expanded && (
        <button type="button" className="preview-zoom" aria-label="크게 보기" onClick={toggle}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6M7 10h6M10 7v6" />
          </svg>
        </button>
      )}
    </>
  );
}

function Sticker({ name }: { name: CardStyle["sticker"] }) {
  if (name === "none") return (
    <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2">
      <circle cx="20" cy="20" r="14" /><path d="M10 30 30 10" />
    </svg>
  );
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

export function CardDesigner({ style, onChange, onClose, art, ready, disabled, failed, actions }: {
  style: CardStyle;
  onChange: (next: CardStyle) => void;
  onClose: () => void;
  art?: Artwork;
  ready: boolean;
  disabled: boolean;
  failed: boolean;
  actions: ReactNode;
}) {
  const [tool, setTool] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const { frame, dark, large, position } = style;

  useLayoutEffect(() => {
    const viewport = preview.current;
    const content = viewport?.firstElementChild;
    if (!viewport || !content) return;
    const check = () => setMoreBelow(viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop > 2);
    const observer = new ResizeObserver(check);
    observer.observe(viewport);
    observer.observe(content);
    viewport.addEventListener("scroll", check, { passive: true });
    check();
    return () => {
      observer.disconnect();
      viewport.removeEventListener("scroll", check);
    };
  }, [art, failed]);

  function updateStyle(changes: Partial<CardStyle>) {
    onChange({ ...style, ...changes });
    if (changes.sticker || changes.frame) preview.current?.scrollTo(0, 0);
  }

  function dismiss() {
    if (expanded) setExpanded(false);
    else if (!disabled) onClose();
  }

  return (
    <dialog ref={openDesigner} aria-labelledby="designer-title" data-dark={dark}
      data-expanded={expanded} data-large={large} className="card-designer"
      onCancel={event => {
        event.preventDefault();
        dismiss();
      }}>
      <header>
        <h2 id="designer-title">{expanded ? "카드 미리보기" : "공유 카드 꾸미기"}</h2>
        {expanded && moreBelow && <span className="preview-scroll-hint">아래로 스크롤 ↓</span>}
        {!expanded && (
          <div className="tone-picker" role="group" aria-label="카드 모드">
            <button type="button" aria-label="라이트 모드" aria-pressed={!dark} disabled={disabled} onClick={() => onChange({ ...style, dark: false })}>
              <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>
              </svg>
              <span>라이트</span>
            </button>
            <button type="button" aria-label="다크 모드" aria-pressed={dark} disabled={disabled} onClick={() => onChange({ ...style, dark: true })}>
              <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>
              </svg>
              <span>다크</span>
            </button>
          </div>
        )}
        <button type="button" className="designer-close" disabled={disabled}
          aria-label={expanded ? "꾸미기로 돌아가기" : "꾸미기 닫기"} onClick={dismiss}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="designer-body">
        <section className="print-stage" aria-label="카드 미리보기">
          {failed ? <p role="alert">미리보기를 만들지 못했어요.</p>
            : <CardPreview preview={preview} art={art} position={position} move={next => updateStyle({ position: next })}
                ready={ready} disabled={disabled} expanded={expanded} toggle={() => setExpanded(!expanded)} />}
        </section>
        {!expanded && <div className="designer-options">
          <div className="designer-tools" role="group" aria-label="꾸미기 항목">
            {tools.map((label, index) =>
              <button type="button" key={label} aria-pressed={tool === index} disabled={disabled} onClick={() => {
                setTool(index);
                if (index === 2 || index === 0) preview.current?.scrollTo(0, 0);
              }}>{label}</button>
            )}
          </div>
          <fieldset disabled={disabled} className="designer-fields">
            <div className="designer-group" data-active={tool === 0}>
              <h3>프레임</h3>
              <div className="designer-choices print-frames" role="group" aria-label="프레임">
                {(Object.keys(FRAMES) as (keyof typeof FRAMES)[]).map(name => (
                  <button type="button" key={name} aria-pressed={name === frame} onClick={() => updateStyle({ frame: name })}>
                    <i className={"sample-frame sample-" + name} aria-hidden="true" />{FRAMES[name]}
                  </button>
                ))}
              </div>
              <PhotoSize label="제품 사진 크기" value={style.photoSize} onChange={photoSize => updateStyle({ photoSize })} />
            </div>
            <div className="designer-group" data-active={tool === 1}>
              <h3>글자 크기</h3>
              <div className="designer-choices text-sizes" role="group" aria-label="글자 크기">
                {[false, true].map(big =>
                  <button key={String(big)} type="button" aria-pressed={big === large}
                    onClick={() => updateStyle({ large: big })}>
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
                    onClick={() => updateStyle({ sticker: name })}>
                    <Sticker name={name} />{STICKERS[name]}
                  </button>
                ))}
              </div>
              {style.sticker !== "none" && (
                <div className="sticker-tools">
                  <span>사진 위에서 스티커를 끌어 옮겨 보세요.</span>
                  <button type="button" aria-pressed={position.flipped}
                    onClick={() => updateStyle({ position: { ...position, flipped: !position.flipped } })}>
                    <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 4 1 16h6ZM13 4l6 12h-6Z" /><path d="M10 1v18" strokeDasharray="3 2"/>
                    </svg>좌우 반전
                  </button>
                </div>
              )}
            </div>
            <div className="designer-group" data-active={tool === 3}>
              <div className="flex items-center justify-between">
                <label htmlFor="share-message">전할 말</label>
                <span>{style.message.length} / 60</span>
              </div>
              <textarea id="share-message" rows={2} value={style.message} maxLength={60}
                placeholder="선물에 담을 한마디를 적어 주세요"
                onChange={event => updateStyle({ message: event.currentTarget.value })} />
            </div>
          </fieldset>
        </div>}
      </div>
      {!expanded && <footer>
        <p>{art && !failed && moreBelow ? "카드를 아래로 스크롤하면 끝까지 볼 수 있어요." : "사진과 설명을 한 장으로 저장해요."}</p>
        {actions}
      </footer>}
    </dialog>
  );
}
