import Link from "next/link";

export function CabinetBackLink() {
  return (
    <Link
      href="/cards"
      prefetch={false}
      className="inline-flex min-h-11 w-24 items-center gap-2 rounded-sm font-semibold text-foreground"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none">
        <path d="M15 5 8 12l7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      뒤로 가기
    </Link>
  );
}
