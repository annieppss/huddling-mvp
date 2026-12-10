import Link from "next/link";
import { CardList } from "@/app/cards/card-list";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">이게뭐약?</h1>
        <Link
          href="/cards/new"
          prefetch={false}
          className="btn-primary shrink-0"
        >
          카드 만들기
        </Link>
      </header>
      <CardList />
      <p className="mt-6 text-muted">
        카드는 이 브라우저에만 저장돼요. 다른 브라우저나 기기에서는 보이지 않아요.
        선물할 카드는 PNG로 내려받아 두세요.
      </p>
    </main>
  );
}
