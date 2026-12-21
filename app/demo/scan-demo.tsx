"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { ExampleJourney } from "./example-journey";
import { PHOTO_LABELS } from "@/app/cards/card.types";
import { EXAMPLE_FIELDS, EXAMPLE_PHOTOS } from "@/app/cards/example-card";
import { useLabelScan } from "@/app/cards/use-label-scan";
import { translateKnownName } from "@/app/cards/translate-product-name";
import "./demo.css";

export function ScanDemo({ children }: { children?: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  // The App Router can hide a route without discarding its client state.
  useEffect(() => () => setAttempt(previous => previous + 1), []);
  return <Attempt key={attempt} retry={() => setAttempt(previous => previous + 1)}>{children}</Attempt>;
}

async function loadPhoto(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) {
    throw new Error("Sample photo unavailable");
  }
  return response.blob();
}

function Attempt({ retry, children }: { retry: () => void; children?: ReactNode }) {
  const [photos, setPhotos] = useState<Blob[]>();
  const [skipped, setSkipped] = useState(false);
  const [selected, select] = useState<number>();
  useEffect(() => {
    const controller = new AbortController();
    // The front is required for the PNG. A missing label can still use the example result.
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    let active = true;
    void Promise.allSettled(EXAMPLE_PHOTOS.map(url => loadPhoto(url, controller.signal)))
      .then(([front, back]) => {
        window.clearTimeout(timeout);
        if (!active) return;
        if (front.status === "rejected") setPhotos([]);
        else setPhotos(back.status === "fulfilled" ? [front.value, back.value] : [front.value]);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const scan = useLabelScan(photos ?? [], !skipped && photos?.length === 2);
  const reading = scan.readings?.name;
  const translated = reading && !reading.partial ? translateKnownName(reading.value) : undefined;
  // A poor reading must not silently acquire this sample's classification and memo.
  const matched = reading && translated === EXAMPLE_FIELDS.name;
  const result = skipped ? EXAMPLE_FIELDS :
    matched ? { originalName: reading.value, name: translated } : undefined;
  const busy = !photos || scan.busy;
  const side = selected ?? (skipped && photos?.length === 2 ? 1 : reading?.index ?? scan.progress ?? 0);
  const status = busy ? "아이크림을 스캔하고 있어요" :
    !photos?.length ? "사진을 불러오지 못했어요" : "제품명을 확인하지 못했어요";

  const viewer = (
    <div className="space-y-2">
      <div className="relative aspect-[5/3] overflow-hidden rounded-2xl border border-line-subtle bg-surface">
        <Image src={EXAMPLE_PHOTOS[side]} alt={`사나 아이크림 ${PHOTO_LABELS[side]}`} fill unoptimized />
        {busy && <div className="demo-beam" aria-hidden="true" />}
        {side === 1 && matched && !skipped && (
          <div aria-hidden="true" className="absolute top-[51%] left-[3%] h-[10%] w-[90%] rounded-md border-2 border-brand" />
        )}
      </div>
      <div role="group" aria-label="예시 사진" className="grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1">
        {EXAMPLE_PHOTOS.map((src, index) => (
          <button key={src} type="button" aria-pressed={side === index} disabled={busy || (index === 1 && photos?.length === 1)}
            className="min-h-11 rounded-xl font-semibold text-muted aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
            onClick={() => select(index)}>
            {PHOTO_LABELS[index]}
          </button>
        ))}
      </div>
    </div>
  );

  if (result && photos?.[0]) {
    return (
      <ExampleJourney photo={photos[0]} viewer={viewer} result={result} prepared={skipped}
        onOpen={() => select(0)}>
        {children}
      </ExampleJourney>
    );
  }

  return (
    <div className="mt-3 md:mt-[10vh]">
      <div role="status"><h1 className="text-2xl font-extrabold md:text-[32px] md:leading-tight">{status}</h1></div>
      <p className="mt-2 text-sm text-muted md:text-base">의약품이 아닌 아이크림으로 먼저 체험해 보세요.</p>
      <div className="mt-5 grid items-start gap-4 md:mt-8 md:grid-cols-2 md:gap-10">
        {viewer}
        <div className="space-y-4 md:my-auto">
          <div className="rounded-2xl bg-tint p-5">
            <p role="status" className="flex items-center gap-2 font-bold">
              {busy && <span className="size-4 rounded-full border-2 border-brand border-t-transparent motion-safe:animate-spin" />}
              {busy ? scan.progress === undefined ? "스캔 준비 중" : PHOTO_LABELS[scan.progress] + " 스캔 중" : "다시 스캔해 보세요"}
            </p>
            <p className="mt-2 text-sm text-muted">
              {busy ? "이 기기에서 앞뒷면을 읽고 제품명을 번역해요. 처음에는 인식 파일을 받느라 시간이 걸릴 수 있어요." :
                photos?.length ? "준비된 예시 결과로 저장과 다시 찾기를 체험할 수 있어요." : "인터넷 연결을 확인한 뒤 다시 시도해 주세요."}
            </p>
          </div>
          {!busy && <button type="button" className="btn-primary w-full" onClick={retry}>다시 스캔하기</button>}
          {!!photos?.length && <button type="button" className="btn-secondary w-full" onClick={() => setSkipped(true)}>예시 결과로 바로 보기</button>}
        </div>
      </div>
    </div>
  );
}
