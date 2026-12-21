import { CabinetBackLink } from "@/app/cards/cabinet-back-link";
import { CardForm } from "@/app/cards/new/card-form";

export default function NewCardPage() {
  return (
    <main className="app-screen">
      <CabinetBackLink />
      <header>
        <h1 className="text-2xl font-bold">모약기록</h1>
        <p className="mt-1 text-sm break-keep text-muted">약 사진과 메모를 함께 남겨요. 저장한 기록은 이 브라우저에서만 볼 수 있어요.</p>
      </header>
      <CardForm />
    </main>
  );
}
