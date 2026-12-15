import Image from "next/image";
import Link from "next/link";
import { CardList } from "@/app/cards/card-list";
import { STORAGE_NOTE } from "@/app/cards/storage-note";

export default function Home() {
  return (
    <main className="app-screen">
      <header className="flex items-center justify-between gap-4">
        <h1>
          <Image src="/igemwoyak-wordmark.png" width={124} height={38} alt="이게뭐약?" unoptimized />
        </h1>
        <Link
          href="/cards/new"
          prefetch={false}
          className="btn-primary shrink-0 gap-2"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M9 2v14M2 9h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          뭐약기록
        </Link>
      </header>
      <CardList />
      <p className="border-t border-line-subtle pt-4 break-keep text-muted">{STORAGE_NOTE}</p>
    </main>
  );
}
