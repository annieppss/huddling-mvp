import { CabinetBackLink } from "@/app/cards/cabinet-back-link";
import { CardForm } from "@/app/cards/new/card-form";

export default function NewCardPage() {
  return (
    <main className="app-screen">
      <CabinetBackLink />
      <h1 className="text-2xl font-bold">뭐약기록</h1>
      <CardForm />
    </main>
  );
}
