"use client";

import Image from "next/image";
import { useInView } from "motion/react";
import { useRef, useState, useSyncExternalStore } from "react";
import { ScanExample } from "./scan-example";

interface LandingPhoneProps {
  demo: "scan" | "cabinet" | "share";
  label: string;
}

const motionPreference = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(motionPreference);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function LandingPhone({ demo, label }: LandingPhoneProps) {
  const phone = useRef<HTMLDivElement>(null);
  const visible = useInView(phone, { margin: "0px 0px -160px" });
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(motionPreference).matches,
    () => true,
  );
  const [playback, setPlayback] = useState<"auto" | "play" | "pause">("auto");
  const showStill = reducedMotion && playback === "auto";
  const paused = showStill || playback === "pause";

  return (
    <div className="relative mx-auto w-full max-w-[376px]">
      <div
        ref={phone}
        data-demo={demo}
        className="landing-phone mx-auto overflow-hidden border-foreground bg-background"
        data-static={showStill}
        data-playing={visible && !paused}
      >
        <div className="mx-auto my-2 h-5 w-20 rounded-full bg-foreground" />
        <div className="relative aspect-[3/4] overflow-hidden">
          {demo === "scan" ? <ScanExample /> : <RecordExample demo={demo} />}
        </div>
      </div>
      <button
        type="button"
        aria-label={`${label} 시연 ${paused ? "재생" : "일시 정지"}`}
        onClick={() => setPlayback(paused ? "play" : "pause")}
        className="absolute right-0 bottom-4 grid size-11 cursor-pointer place-items-center rounded-full border border-line-subtle bg-background shadow-sm hover:bg-surface"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
          <path d={paused ? "M4 2v14l12-7Z" : "M4 3h3v12H4zM11 3h3v12h-3z"} />
        </svg>
      </button>
    </div>
  );
}

function RecordExample({ demo }: { demo: "cabinet" | "share" }) {
  const cabinet = demo === "cabinet";
  const frames = cabinet ? ["cabinet", "back"] : ["designer", "decorated", "gift"];

  return (
    <>
      <p className="sr-only">
        {cabinet
          ? "내 약장에서 사나 아이크림을 눌러 저장한 앞뒷면 사진과 제품명을 확인해요."
          : "분류 근거를 고르고 컬렉션 프레임에 람이와 병아리 스티커, 엄마에게 전할 말을 넣어 공유 카드를 만들어요."}
      </p>
      <div aria-hidden="true" className="record-example absolute inset-0">
        <Image className="demo-detail absolute top-0 w-full" src="/landing/sana-scroll.webp" width={780} height={2846} alt="" unoptimized />
        {frames.map(frame => (
          <Image key={frame} src={`/landing/sana-${frame}.webp`} alt="" fill unoptimized className={`demo-${frame}`} />
        ))}
        {!cabinet && (
          <div className="demo-card absolute inset-0 grid place-items-center bg-surface">
            <Image src="/landing/sana-card.webp" width={560} height={939} alt="" unoptimized className="w-3/4 rounded-lg shadow-md" />
          </div>
        )}
        <span className="landing-tap" />
        <span className="landing-tap second-tap" />
      </div>
    </>
  );
}
