import Image from "next/image";
import Link from "next/link";
import { ScanDemo } from "./scan-demo";

export const metadata = { title: "예시 체험하기 · 이게모약?" };

export default function DemoPage() {
  return (
    <main className="mx-auto w-full max-w-[948px] px-5 pb-[max(20px,env(safe-area-inset-bottom))] break-keep">
      <header className="flex min-h-16 items-center gap-3 md:min-h-20">
        <Link href="/" prefetch={false} className="inline-flex min-h-11 items-center">
          <Image src="/igemwoyak-wordmark.png" width={112} height={34} alt="이게모약?" unoptimized />
        </Link>
        <span className="chip bg-tint text-brand-ink">예시 체험</span>
        <Link href="/" prefetch={false} aria-label="체험 닫기" className="mr-[-10px] ml-auto grid size-11 place-items-center rounded-full hover:bg-surface">
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l14 14M5 19 19 5" />
          </svg>
        </Link>
      </header>
      <ScanDemo />
    </main>
  );
}
