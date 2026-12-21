import { CabinetBackLink } from "@/app/cards/cabinet-back-link";
import { CardForm } from "@/app/cards/new/card-form";

export default function NewCardPage() {
  return (
    <main className="app-screen space-y-2 pt-2 pb-0">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center max-[359px]:[&_a]:text-sm">
        <CabinetBackLink />
        <h1 className="text-lg font-bold">새 모약기록</h1>
      </header>
      <CardForm />
    </main>
  );
}
