import { useId, useState } from "react";
import { CARD_CATEGORIES, CARD_SOURCES } from "@/app/cards/card.store";
import type { MedicineCardFields } from "@/app/cards/card.store";
import { ExpiryDatePicker } from "@/app/cards/expiry-date-picker";

const optionalFields = [
  ["name", "이름", "제품 이름"],
  ["purpose", "용도", "어디에 쓰는 제품인가요?"],
  ["instructions", "쓰는 법", "확인한 내용만 적어 주세요"],
] as const;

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
      {optionalFields.map(([name, label, hint]) => (
        <label key={name} className="block font-semibold">
          {label} <span className="font-normal text-muted">(선택)</span>
          <input className="field font-medium" name={name} defaultValue={card?.[name]} placeholder={hint} />
        </label>
      ))}
      <div>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-semibold">
          유통기한을 몰라요
          <input
            type="checkbox"
            role="switch"
            checked={expiryUnknown}
            onChange={(event) => setExpiryUnknown(event.currentTarget.checked)}
            className="h-[26px] w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-line p-[3px] after:block after:size-5 after:rounded-full after:bg-background checked:bg-brand checked:after:translate-x-[18px]"
          />
        </label>
        <div className="mt-2">
          <span id={expiryLabelId} className="font-semibold">유통기한 <span className="font-normal text-muted">(선택)</span></span>
          <ExpiryDatePicker
            name="expiryDate"
            labelId={expiryLabelId}
            defaultValue={card?.expiryDate}
            disabled={expiryUnknown}
          />
          {expiryUnknown && <p className="mt-2 text-muted">모름으로 저장돼요. 나중에 수정할 수 있어요.</p>}
        </div>
      </div>
      <label className="block font-semibold">
        분류
        <select name="category" defaultValue={card?.category ?? CARD_CATEGORIES[0]} className="field font-medium">
          {CARD_CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </label>
      <fieldset className="min-w-0">
        <legend className="font-semibold">출처</legend>
        <div className="mt-1 grid grid-cols-2 gap-x-2">
          {CARD_SOURCES.map((option) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2 break-keep">
              <input
                type="radio"
                name="source"
                value={option}
                defaultChecked={option === (card?.source ?? CARD_SOURCES[0])}
                className="size-5 shrink-0 cursor-pointer appearance-none rounded-full border border-line bg-background checked:border-0 checked:bg-brand checked:after:m-[6px] checked:after:block checked:after:size-2 checked:after:rounded-full checked:after:bg-background"
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
