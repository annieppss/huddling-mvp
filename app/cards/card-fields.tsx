import { CARD_CATEGORIES, CARD_SOURCES } from "@/app/cards/card.store";
import type { MedicineCardFields } from "@/app/cards/card.store";

const FIELD_CLASS = "field";

function readOptionalText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value : "";
}

export function readCardFields(form: FormData): MedicineCardFields {
  return {
    name: readOptionalText(form, "name"),
    purpose: readOptionalText(form, "purpose"),
    instructions: readOptionalText(form, "instructions"),
    expiryDate: readOptionalText(form, "expiryDate"),
    category:
      CARD_CATEGORIES.find((category) => category === form.get("category")) ??
      CARD_CATEGORIES[0],
    source:
      CARD_SOURCES.find((source) => source === form.get("source")) ??
      CARD_SOURCES[0],
  };
}

export function CardFields({ card }: { card?: MedicineCardFields }) {
  return (
    <>
      <label className="block font-medium">
        이름 (선택)
        <input name="name" defaultValue={card?.name} className={FIELD_CLASS} />
      </label>
      <label className="block font-medium">
        용도 (선택)
        <input name="purpose" defaultValue={card?.purpose} className={FIELD_CLASS} />
      </label>
      <label className="block font-medium">
        쓰는 법 (선택)
        <input name="instructions" defaultValue={card?.instructions} className={FIELD_CLASS} />
      </label>
      <label className="block font-medium">
        유통기한 (선택)
        <input name="expiryDate" type="date" defaultValue={card?.expiryDate} className={FIELD_CLASS} />
      </label>
      <label className="block font-medium">
        분류
        <select name="category" defaultValue={card?.category ?? CARD_CATEGORIES[0]} className={FIELD_CLASS}>
          {CARD_CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </label>
      <label className="block font-medium">
        출처
        <select name="source" defaultValue={card?.source ?? CARD_SOURCES[0]} className={FIELD_CLASS}>
          {CARD_SOURCES.map((source) => (
            <option key={source}>{source}</option>
          ))}
        </select>
      </label>
    </>
  );
}
