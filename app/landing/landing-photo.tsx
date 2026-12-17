import Image from "next/image";
import cream from "@/app/drafts/lab/cream.svg";

export function LandingPhoto() {
  return (
    <div className="relative mx-auto w-full max-w-[284px] md:max-w-[448px]" aria-hidden="true">
      <div className="mx-auto w-[74%] rotate-[5deg] rounded-2xl bg-background p-2 pb-5 shadow-lg md:p-3 md:pb-8">
        <Image
          src="/rami-chick.png"
          alt=""
          width={1024}
          height={1024}
          sizes="(min-width: 768px) 320px, 200px"
          className="w-full rounded-xl"
          preload
        />
      </div>
      <svg className="absolute inset-0 h-full w-full text-foreground" viewBox="0 0 448 360" fill="none">
        <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 59 22 42m33 2-6-22M30 78 9 75"/>
          <path d="M379 286c36-7 47-46 28-49-21-4-10 69 35 26" strokeDasharray="5 8" strokeWidth="3" />
          <path d="m430 264 13-4-1 14" strokeWidth="3" />
        </g>
      </svg>
      <div className="absolute bottom-[8%] left-[2%] w-[30%] -rotate-12 rounded-xl border border-line-subtle bg-background p-1 shadow-md md:p-2">
        <Image src={cream} alt="" width={316} height={180} className="aspect-square w-full rounded-lg bg-surface object-contain" unoptimized />
      </div>
    </div>
  );
}
