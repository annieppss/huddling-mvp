import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { LandingPhoto } from "@/app/landing/landing-photo";
import { LandingPhone } from "@/app/landing/landing-phone";
import "./landing/landing.css";

const title = "이게모약? · 사진으로 남기는 내 약장";
const description = "선물 받은 약의 이름과 쓰는 법을 사진과 함께 기록하고, 필요할 때 내 약장에서 다시 찾아보세요.";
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
    role: "선물 받은 분께",
    heading: "사진 한 장으로 시작해요",
    lines: ["제품 이름이 기억나지 않아도 괜찮아요.", "사진만 먼저 내 약장에 남겨 두세요."],
    frames: ["start", "photo", "saved"],
  },
  {
    role: "약을 다시 찾는 분께",
    heading: "사진을 보고 다시 찾아요",
    lines: ["포장 사진을 누르면 내 기록이 열려요.", "나중에 알게 된 이름과 쓰는 법도 적어 두세요."],
    frames: ["find", "edit", "updated"],
  },
  {
    role: "선물하는 분께",
    heading: "설명까지 한 장에 담아요",
    lines: ["일반의약품·화장품 등은 분류 근거를 남기면", "이미지로 저장해 선물과 함께 건넬 수 있어요."],
    frames: ["evidence", "export", "record"],
  },
] as const;

function StartLink() {
  return (
    <Link
      href="/cards"
      prefetch={false}
      className="btn-primary gap-2 bg-foreground px-3 hover:bg-muted active:bg-muted min-[360px]:gap-3 min-[360px]:px-6"
    >
      내 약장 시작하기
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none">
        <path d="M3 9h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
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
              약 이름과 쓰는 법을 사진과 함께 직접 적고,<br className="hidden min-[350px]:block" />
              {" "}필요할 때 내 약장에서 다시 찾아보세요.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start md:gap-3">
              <StartLink />
              <a href="#how-to" className="btn-secondary gap-1 px-2 min-[360px]:px-4">
                사용법 보기
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none">
                  <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>

      {features.map(({ role, heading, lines, frames }, index) => (
        <section key={heading} id={index === 0 ? "how-to" : undefined} className="even:bg-surface">
          <div className="mx-auto grid max-w-[1000px] items-center gap-8 overflow-hidden px-5 pt-14 text-center md:grid-cols-2 md:gap-4 md:pt-16 md:text-left">
            <div className={index % 2 === 1 ? "md:order-last md:pb-16" : "md:pb-16"}>
              <p className="text-sm font-semibold text-muted md:text-base">{role}</p>
              <h2 className="landing-heading mt-2 font-extrabold">{heading}</h2>
              <p className="mx-auto mt-4 text-pretty text-muted md:mx-0 lg:text-lg">
                {lines[0]}<br className="hidden min-[360px]:block" />{" "}{lines[1]}
              </p>
            </div>
            <LandingPhone frames={frames} label={heading} />
          </div>
        </section>
      ))}

      <section className="bg-tint px-5 py-16 text-center md:py-20">
        <h2 className="landing-heading mb-6 font-extrabold">내 약장에 첫 사진을 남겨볼까요?</h2>
        <StartLink />
      </section>
    </main>
  );
}
