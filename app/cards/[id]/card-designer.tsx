import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { FRAMES, needsPhoto, prepareAlbumPhoto, STICKERS } from "@/app/cards/share-card";
import type { CardStyle } from "@/app/cards/share-card";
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
  if (name === "rami") return <Image src="/rami-chick.png" width={34} height={34} className="rounded-full" alt="" />;
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      {name === "none" && <g stroke="currentColor" strokeWidth="2"><circle cx="20" cy="20" r="14" /><path d="M10 30 30 10" /></g>}
      {name === "heart" && <path d="M20 35C-12 14 10-2 20 10 30-2 52 14 20 35" fill="#ff6758" />}
      {name === "star" && <><path d="M17 3Q17 21 35 21Q17 21 17 39Q17 21 0 21Q17 21 17 3" fill="#ffad19"/><path d="M32 0Q32 8 40 8Q32 8 32 16Q32 8 24 8Q32 8 32 0" fill="#ff6f0f"/></>}
    </svg>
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
  const target = useRef<number>(-1);
  const { frame, dark, large } = style;
  const album = frame === "album" || frame === "strip" ? frame : null;
  const limit = album === "strip" ? 4 : 1;
  const photos = album ? style[album] : [];
  const missing = needsPhoto(style);
  const busy = checking || disabled;

  function pick(index = -1) {
    if (busy || !input.current) return;
    target.current = index;
    input.current.multiple = limit > 1 && index < 0;
    input.current.click();
  }

  async function attach(files: File[]) {
    if (!album || !files.length) return;
    setPhotoError("");
    if (target.current < 0 && photos.length + files.length > limit) {
      setPhotoError("사진을 " + (limit - photos.length) + "장까지 더 넣을 수 있어요.");
      return;
    }
    setChecking(true);
    try {
      const next = [...photos];
      // Decode one original at a time to keep memory bounded on phones.
      for (const file of files) {
        const photo = await prepareAlbumPhoto(file);
        if (target.current < 0) next.push(photo);
        else next[target.current] = photo;
      }
      onChange({ ...style, [album]: next });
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
      data-expanded={expanded} className="card-designer"
      onCancel={event => {
        event.preventDefault();
        if (expanded) setExpanded(false);
        else if (!busy) onClose();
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
          aria-label={expanded ? "꾸미기로 돌아가기" : "꾸미기 닫기"} onClick={() => expanded ? setExpanded(false) : onClose()}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className="designer-body">
        <section className="print-stage" aria-label="카드 미리보기">
          {missing ? (
            <button type="button" disabled={busy} onClick={() => pick()} className="photo-invite">
              <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="5" y="9" width="31" height="29" rx="5"/><path d="m5 31 11-11 8 8 4-4 8 8"/><circle cx="34" cy="11" r="9" fill="var(--paper)"/><path d="M30 11h8m-4-4v8"/>
              </svg>
              {checking ? "사진을 준비하고 있어요" : album === "album" ? "내 사진 불러오기" : "사진첩에서 고르기"}
            </button>
          ) : failed ? <p role="alert">미리보기를 만들지 못했어요.</p>
            : <CardPreview png={png} expanded={expanded} toggle={() => setExpanded(!expanded)} />}
        </section>
        {!expanded && <div className="designer-options">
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
              {album && <div className="designer-photos">
                <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
                  const selected = Array.from(event.currentTarget.files ?? []);
                  event.currentTarget.value = "";
                  void attach(selected);
                }} />
                <div className="photo-slots" data-background={album === "album"}>
                  {photos.map((photo, i) => (
                    <div key={i}>
                      <button type="button" aria-label={album === "strip" ? `${i+1}번째 사진 교체` : undefined} onClick={() => pick(i)}>
                        <Image src={photo.src} width={56} height={56} unoptimized alt="" />
                        {album === "album" && "배경 사진 바꾸기"}
                      </button>
                      <button type="button" aria-label={album === "strip" ? `${i+1}번째 사진 제거` : "배경 사진 제거"} className="remove-shot"
                        onClick={() => {
                          setPhotoError("");
                          onChange({ ...style, [album]: photos.filter((_, index) => i !== index) });
                        }}><span aria-hidden="true">×</span></button>
                    </div>
                  ))}
                  {album === "strip" && photos.length < limit && <button type="button" onClick={() => pick()} className="add-shot">
                    <span aria-hidden="true">＋</span>사진 추가
                  </button>}
                </div>
                <p>{album === "strip" ? "최대 4장까지 골라요. 빈칸은 고른 사진을 순서대로 반복해요." : "사진 중앙을 기준으로 카드 배경을 가득 채워요."}</p>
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
                    <Sticker name={name} />{name === "rami" ? "람이" : STICKERS[name]}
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
      {!expanded && <footer>
        <p>{album === "album" ? "배경 사진" : "추가 사진"}과 전할 말은 이 이미지에만 들어가요.</p>
        {actions(checking)}
      </footer>}
    </dialog>
  );
}
