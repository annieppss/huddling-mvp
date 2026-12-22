import { MobilePrivacy } from "@/app/mobile-info/notice";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "개인정보 처리방침 · 이게모약?",
  description: "이게모약? 웹 및 iOS·Android 앱의 개인정보 처리방침",
};

export default function PrivacyPage() {
  return <>
    <div className="mx-auto w-full max-w-xl px-5 pt-3">
      <Link href="/" className="inline-flex min-h-11 items-center font-semibold">‹ 이게모약?</Link>
    </div>
    <MobilePrivacy />
  </>;
}
