import { useId, useState } from "react";
import { CARD_CATEGORIES, CARD_SOURCES } from "@/app/cards/card.store";
import type { MedicineCardFields } from "@/app/cards/card.store";
import { ExpiryDatePicker } from "@/app/cards/expiry-date-picker";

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
  const [expiryUnknown, setExpiryUnknown] = useState(!card?.expiryDate);
  const expiryLabelId = useId();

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
      <div className="space-y-2">
        <div>
          <span id={expiryLabelId} className="block font-medium">유통기한 (선택)</span>
          <ExpiryDatePicker
            name="expiryDate"
            labelId={expiryLabelId}
            defaultValue={card?.expiryDate}
            disabled={expiryUnknown}
          />
        </div>
        <label className="flex min-h-12 items-center gap-3 font-medium">
          <input
            type="checkbox"
            checked={expiryUnknown}
            onChange={(event) => setExpiryUnknown(event.currentTarget.checked)}
            className="size-6 shrink-0 accent-brand-ink"
          />
          유통기한을 몰라요
        </label>
        {expiryUnknown && (
          <p className="text-muted">모름으로 저장돼요. 나중에 수정하기에서 날짜를 고를 수 있어요.</p>
        )}
      </div>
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
