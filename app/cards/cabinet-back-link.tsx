import Link from "next/link";

export function CabinetBackLink() {
  return (
    <Link
      href="/"
      prefetch={false}
      className="inline-flex min-h-11 w-24 items-center gap-2 rounded-sm font-medium text-brand-ink"
    >
      <span aria-hidden="true">←</span>
      뒤로 가기
    </Link>
  );
}
