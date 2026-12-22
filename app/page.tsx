import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { LandingPhoto } from "@/app/landing/landing-photo";
import { LandingPhone } from "@/app/landing/landing-phone";
import "./landing/landing.css";

const title = "이게모약? · 사진으로 남기는 내 약장";
const description = "사진을 올려 제품명을 한국어로 확인하고, 필요할 때 내 약장에서 다시 찾아보세요.";
const site = "https://huddling-mvp-igemwoyak.vercel.app";

export const metadata: Metadata = {
  description,
  openGraph: {
    type: "website",
    locale: "ko_KR",
    title,
    description,
    url: site,
    images: [{ url: site + "/rami-chick.png", width: 1024, height: 1024, alt: "이게모약? 람이와 병아리" }],
  },
  twitter: { card: "summary", title, description, images: [site + "/rami-chick.png"] },
};

const features = [
  {
    role: "01 · 스캔과 저장",
    heading: "일본어 제품명도 한국어로",
    lines: ["포장 앞뒷면을 찍으면 제품명을 읽어 줘요.", "원문과 번역을 확인하고 내 약장에 저장해요."],
    demo: "scan",
    id: "how-to",
  },
  {
    role: "02 · 내 약장",
    heading: "사진으로 다시 찾아요",
    lines: ["이름이 생각나지 않을 땐 사진을 눌러 보세요.", "앞뒷면과 내가 적어 둔 용도를 볼 수 있어요."],
    demo: "cabinet",
    id: "cabinet",
  },
  {
    role: "03 · 공유 카드",
    heading: "선물에 한마디를 더해요",
    lines: ["제품 분류를 어떻게 확인했는지 골라 주세요.", "스티커와 전할 말을 더해 한 장으로 저장해요."],
    demo: "share",
    id: "share-card",
  },
] as const;

function StartLink() {
  return (
    <Link
      href="/cards"
      prefetch={false}
      className="btn-primary gap-2 bg-foreground px-3 hover:bg-muted active:bg-muted min-[390px]:gap-3 min-[390px]:px-6"
    >
      내 약장 시작하기
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none">
        <path d="M3 9h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}

function LandingActions({ hero = false }: { hero?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 max-[350px]:text-sm md:gap-3 ${hero ? "md:justify-start" : ""}`}>
      <StartLink />
      <Link href="/demo" prefetch={false} className="btn-secondary gap-1.5 px-2 min-[390px]:px-4">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="max-[369px]:hidden">
          <path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3m0-4h18" />
        </svg>
        예시 체험하기
      </Link>
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className="break-keep">
      <header className="mx-auto flex min-h-16 max-w-[1000px] items-center justify-between px-5 md:min-h-20">
        <Image src="/igemwoyak-wordmark.png" width={124} height={38} alt="이게모약?" className="w-28 md:w-[124px]" unoptimized />
        <Link href="/cards" prefetch={false} className="flex min-h-11 items-center gap-2 rounded-xl px-2 font-bold hover:bg-surface">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="2" y="6" width="16" height="12" rx="3" />
            <path d="M7 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M10 10v4m-2-2h4" strokeLinecap="round" />
          </svg>
          내 약장
        </Link>
      </header>
      <section className="overflow-hidden bg-tint" aria-labelledby="landing-title">
        <div className="mx-auto grid max-w-[1000px] items-center gap-6 px-5 pt-8 pb-12 text-center md:grid-cols-2 md:gap-4 md:py-16 md:text-left lg:py-20">
          <LandingPhoto />
          <div className="md:order-first">
            <p className="text-sm font-semibold text-muted md:text-base">여행 선물을 주고받는 분을 위한 약 기록장</p>
            <h1 id="landing-title" className="landing-title mt-2 font-extrabold">
              선물 받은 이 약,<br />어디에 쓰더라?
            </h1>
            <p className="mt-4 mb-6 font-medium text-muted lg:mt-6 lg:mb-8 lg:text-lg">
              사진을 올려 제품명을 한국어로 확인하고,<br />
              {" "}필요할 때 내 약장에서 다시 찾아보세요.
            </p>
            <LandingActions hero />
            <p className="mt-3 text-sm text-pretty text-muted">
              가입 없이 바로 시작해요. 저장한 기록은 지금 사용하는 브라우저에서만 다시 볼 수 있어요.
            </p>
          </div>
        </div>
      </section>

      {features.map(({ role, heading, lines, demo, id }, index) => (
        <section key={id} id={id} className="even:bg-surface">
          <div className="mx-auto grid max-w-[1000px] items-center gap-8 overflow-hidden px-5 pt-14 text-center md:grid-cols-2 md:gap-4 md:pt-16 md:text-left">
            <div className={index % 2 === 1 ? "md:order-last md:pb-16" : "md:pb-16"}>
              <p className="text-sm font-semibold text-muted md:text-base">{role}</p>
              <h2 className="landing-heading mt-2 font-extrabold">{heading}</h2>
              <p className="mx-auto mt-4 text-pretty text-muted md:mx-0 lg:text-lg">
                {lines[0]}<br className="hidden min-[360px]:block" />{" "}{lines[1]}
              </p>
            </div>
            <LandingPhone demo={demo} label={heading} />
          </div>
        </section>
      ))}

      <section className="bg-tint px-5 py-16 text-center md:py-20">
        <h2 className="landing-heading mb-6 font-extrabold">내 약장에 첫 사진을 남겨볼까요?</h2>
        <LandingActions />
      </section>
      <footer className="mx-auto flex max-w-[1000px] flex-wrap justify-center gap-x-5 px-5 py-5 text-sm text-muted">
        <Link href="/mobile/privacy" prefetch={false} className="inline-flex min-h-11 items-center underline underline-offset-4">개인정보 처리방침</Link>
        <Link href="/mobile/support" prefetch={false} className="inline-flex min-h-11 items-center underline underline-offset-4">고객 지원</Link>
      </footer>
    </main>
  );
}
