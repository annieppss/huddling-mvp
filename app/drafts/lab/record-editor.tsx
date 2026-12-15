import { useState } from "react";
import { CARD_SOURCES } from "@/app/cards/card.types";
import { ExpiryDatePicker } from "@/app/cards/expiry-date-picker";
import type { Sample } from "@/app/drafts/lab/record-preview";

const fields = [
  ["name", "이름", "제품 이름"],
  ["purpose", "용도", "어디에 쓰는 제품인가요?"],
  ["instructions", "쓰는 법", "확인한 내용만 적어 주세요"],
] as const;

type EditorProps = {
  draft: Sample;
  change: (sample: Sample) => void;
  cancel: () => void;
  save: (sample: Sample) => void;
};

export function RecordEditor({ draft, change, cancel, save }: EditorProps) {
  const [unknown, setUnknown] = useState(!draft.expiryDate);

  return (
    <form
      className="grid min-w-0 grid-cols-1 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const date = new FormData(event.currentTarget).get("expiryDate");
        save({
          ...draft,
          name: draft.name.trim(),
          purpose: draft.purpose.trim(),
          instructions: draft.instructions.trim(),
          expiryDate: !unknown && typeof date === "string" ? date : "",
        });
      }}
    >
      {fields.map(([key, label, placeholder]) => (
        <label key={key} className="font-semibold">
          {label} <span className="font-normal text-muted">(선택)</span>
          <input className="field font-medium" placeholder={placeholder} value={draft[key]}
            onChange={(event) => change({ ...draft, [key]: event.target.value })} />
        </label>
      ))}
      <fieldset className="min-w-0">
        <legend className="font-semibold">출처</legend>
        <div className="mt-1 grid grid-cols-2 gap-x-2">
          {CARD_SOURCES.map((option) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2 break-keep">
              <input type="radio" name="source" value={option} checked={option === draft.source}
                onChange={() => change({ ...draft, source: option })}
                className="size-5 shrink-0 cursor-pointer appearance-none rounded-full border border-line bg-background checked:border-0 checked:bg-brand checked:after:m-[6px] checked:after:block checked:after:size-2 checked:after:rounded-full checked:after:bg-background" />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-semibold">
          유통기한을 몰라요
          <input type="checkbox" role="switch" checked={unknown} onChange={(event) => setUnknown(event.target.checked)}
            className="h-[26px] w-11 cursor-pointer appearance-none rounded-full bg-line p-[3px] after:block after:size-5 after:rounded-full after:bg-background checked:bg-brand checked:after:translate-x-[18px]" />
        </label>
        <div className="mt-2 [&_.field:disabled]:bg-surface">
          <span id="lab-expiry-label" className="font-semibold">유통기한 (선택)</span>
          <ExpiryDatePicker name="expiryDate" labelId="lab-expiry-label" disabled={unknown} defaultValue={draft.expiryDate} />
          {unknown && <p className="mt-2 text-muted">모름으로 저장돼요. 나중에 수정할 수 있어요.</p>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <button type="button" className="mw-secondary" onClick={cancel}>취소</button>
        <button type="submit" className="btn-primary mw-primary">저장하기</button>
      </div>
    </form>
  );
}
