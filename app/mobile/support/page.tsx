import { MobileSupport } from "@/app/mobile-info/notice";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "고객 지원 · 이게모약?",
  description: "이게모약? 사용 안내, 고객 지원 및 데이터 삭제 문의",
};

export default function SupportPage() {
  return <>
    <div className="mx-auto w-full max-w-xl px-5 pt-3">
      <Link href="/" className="inline-flex min-h-11 items-center font-semibold">‹ 이게모약?</Link>
    </div>
    <MobileSupport />
  </>;
}
