import { useLabelTranslation } from "@/app/cards/use-label-translation";
import { toggleCloudTranslation, useCloudTranslation } from "@/app/cards/cloud-translation";
import { useId, useMemo, useState } from "react";
import type { ToggleEvent } from "react";
import { CARD_CATEGORIES, CARD_SOURCES } from "@/app/cards/card.store";
import type { MedicineCardFields } from "@/app/cards/card.store";
import { PHOTO_LABELS } from "@/app/cards/card.types";
import { LabelScanStatus } from "@/app/cards/label-scan-status";
import type { LabelScan } from "@/app/cards/use-label-scan";
import type { ScanField } from "@/app/cards/parse-label";
import { ExpiryDatePicker } from "@/app/cards/expiry-date-picker";
import { ProductLookup } from "./product-lookup";
import { PRODUCT_KINDS, productKind } from "./product-title";
import { OfficialSearch, OfficialSearchResult, useOfficialSearch } from "@/app/cards/official-search";
import { useDrugGuide } from "./use-drug-guide";
import type { Product } from "@/app/api/products/catalogue";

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
    originalName: readOptionalText(form, "originalName") || undefined,
    kind: PRODUCT_KINDS.find(kind => kind === form.get("kind")),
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

function revealPanel(event: ToggleEvent<HTMLDetailsElement>) {
  const panel = event.currentTarget;
  if (panel.open) panel.scrollIntoView({ block: "nearest" });
}

export function CardFields({ card, scan }: { card?: MedicineCardFields; scan?: LabelScan }) {
  // A user edit (including deliberately clearing a field) always wins over
  // asynchronous readings. Only untouched OCR values follow photo changes.
  const [edits, setEdits] = useState<Partial<Record<ScanField, string>>>({});
  const [unknown, setUnknown] = useState<boolean>();
  const [kind, setKind] = useState<string | undefined>(card?.kind);
  const [selection, setSelection] = useState<{
    pages: LabelScan["pages"]; product: Product; value: string; index: number;
  }>();
  const selected = selection && selection.pages === scan?.pages && edits.name === undefined ? selection : undefined;
  const drug = useDrugGuide(selected?.product);
  const canSearch = edits.name === undefined && !card?.name;
  const search = useOfficialSearch(canSearch && !selected ? scan : undefined);
  const brand = selected?.product.source === "브랜드 공식" ? selected.product.guide : search.product?.guide;
  const expiryLabelId = useId();
  function reading(key: ScanField) {
    if (edits[key] !== undefined || card?.[key] || (key === "expiryDate" && unknown !== undefined)) return;
    if (key === "name" && selected) return selected;
    return scan?.readings?.[key];
  }
  const nameReading = reading("name");
  const purpose = reading("purpose");
  const instructions = reading("instructions");
  const cloud = useCloudTranslation();
  function pageText(index?: number) {
    return index === undefined ? "" : scan?.pages?.[index]?.map(item => item.text).join("\n") ?? "";
  }
  const nameTranslation = useLabelTranslation("name", selected?.product.source === "식약처" ? undefined : nameReading,
    selected ? "" : pageText(nameReading?.index), cloud);
  const purposeTranslation = useLabelTranslation("purpose", purpose, pageText(purpose?.index), cloud);
  const usageTranslation = useLabelTranslation("instructions", instructions, pageText(instructions?.index), cloud);
  const translations = { name: nameTranslation, purpose: purposeTranslation, instructions: usageTranslation, expiryDate: undefined };
  const storedOriginal = edits.name === undefined ? card?.originalName : undefined;
  const originalName = nameTranslation?.translated ? nameReading?.value : storedOriginal;
  function needsGuide(key: "purpose" | "instructions") {
    return edits[key] === undefined && !card?.[key] && !reading(key);
  }
  const brandTranslations = {
    purpose: useBrandTranslation(needsGuide("purpose") ? brand : undefined, "purpose", cloud),
    instructions: useBrandTranslation(needsGuide("instructions") ? brand : undefined, "instructions", cloud),
  };
  const results = [...Object.values(translations), ...Object.values(brandTranslations)];
  const quota = results.some(item => item?.fallback === "quota");
  const unconfigured = results.some(item => item?.fallback === "configuration");
  const translating = results.some(item => item?.pending);
  function fromGuide(key: ScanField) {
    if ((key !== "purpose" && key !== "instructions") || !needsGuide(key)) return;
    if (brand) return brand.language === "ko" ? brand[key] : brandTranslations[key]?.translated;
    if (drug?.status === "found") return drug[key];
  }
  const value = (key: ScanField) => {
    if (translations[key]?.translated) return translations[key].translated;
    return edits[key] ?? (card?.[key] || reading(key)?.value || fromGuide(key) || "");
  };
  const edit = (key: ScanField, next: string) => setEdits(previous => ({ ...previous, [key]: next }));
  const expiryUnknown = unknown ?? !value("expiryDate");
  const fields: ScanField[] = ["name", "purpose", "instructions", "expiryDate"];
  const filled = fields.filter(key => reading(key) || fromGuide(key)).length;
  const suggested = optionalFields.filter(([key]) => fromGuide(key)).map(([, label]) => label);

  function badge(key: ScanField) {
    const item = reading(key);
    if (!item && !fromGuide(key)) return;
    const source = !item ? (brand ? "브랜드 공식 안내" : "식약처 e약은요") : item === selected ? "제품 검색" : PHOTO_LABELS[item.index];
    return <span className="ml-2 inline-block rounded-full bg-tint px-2 py-1 text-xs font-semibold text-brand-ink">{source} · {translations[key]?.translated ? "자동 번역" : "자동 입력"}</span>;
  }

  const creating = !card;
  const inputs = optionalFields.map(([name, label, hint]) => (
    <div key={name}>
      <label className="block font-semibold">
        {label} <span className="font-normal text-muted">(선택)</span>{badge(name)}
        {name === "name" ? (
          <input className="field font-medium" name={name} value={value(name)} placeholder={hint}
            onChange={event => edit(name, event.target.value)} />
        ) : (
          <textarea className="field resize-y font-medium [field-sizing:content] max-h-52" rows={1} name={name}
            value={value(name)} placeholder={hint} onChange={event => edit(name, event.target.value)} />
        )}
      </label>
      {name === "name" && originalName && <input type="hidden" name="originalName" value={originalName} />}
      {name === "name" && storedOriginal && (
        <p className="mt-2 text-sm text-muted [overflow-wrap:anywhere]">원문 · {storedOriginal}</p>
      )}
      <TranslationHint field={name === "name" ? "제품명" : label} translation={translations[name]} />
      {name !== "name" && <TranslationHint field={label} translation={brandTranslations[name]} official />}
    </div>
  ));
  const settings = (
    <>
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-base font-bold">
        한국어 자동 번역
        <input type="checkbox" role="switch" checked={cloud}
          className="h-[26px] w-11 shrink-0 appearance-none rounded-full bg-line p-[3px] after:block after:size-5 after:rounded-full after:bg-background checked:bg-brand checked:after:translate-x-[18px]"
          onChange={event => toggleCloudTranslation(event.currentTarget.checked)} />
      </label>
      <p className="text-muted">켜면 제품명·용도·쓰는 법 중 번역이 필요한 문구만 Microsoft Azure에 보내요. 사진과 직접 쓴 내용은 보내지 않아요.</p>
      {!(quota || unconfigured) && (
        <p className="mt-1 font-medium text-brand-ink" aria-live="polite">
          {cloud ? "이 브라우저에서 다음 스캔에도 자동으로 번역해요." : "지금은 기기에서만 번역해요."}
        </p>
      )}
      {(creating || (canSearch && !selected)) && <OfficialSearch search={search} />}
    </>
  );

  const lookup = scan?.pages && scan.codes && canSearch && !search.pending && !search.product && (
    <ProductLookup codes={scan.codes} suggestion={scan.readings?.name?.value ?? ""}
      selected={selected?.product} guideStatus={drug?.status} suggested={suggested}
      onSelect={product => setSelection(product ? {
        pages: scan.pages, product: { ...product }, value: product.name, index: -1,
      } : undefined)} />
  );

  return (
    <>
      {scan && <LabelScanStatus scan={scan} compact={creating} filled={filled} partialName={!selected && !!nameReading && !!scan.readings?.name?.partial} />}
      {creating && inputs[0]}
      {scan && (
        <section className={`space-y-2 text-sm leading-relaxed break-keep ${creating ? "" : "rounded-2xl border border-line-subtle px-4 pt-1 pb-3"}`}>
          {creating ? (
            <details onToggle={revealPanel} className="group scroll-mb-24 rounded-2xl border border-line-subtle px-3 open:pb-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-2 min-h-11 [&::-webkit-details-marker]:hidden">
                <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2">
                  <strong className="text-[15px]">번역·검색 설정</strong>
                  <span className="text-[13px] text-muted">{cloud ? "자동 번역 켜짐" : "기기 번역"} · 자동 검색 {search.enabled ? "켜짐" : "꺼짐"}</span>
                </span>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 group-open:rotate-180">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="border-t border-line-subtle pt-1">{settings}</div>
            </details>
          ) : settings}
          {(quota || unconfigured) && (
            <p role="status" className="font-medium text-brand-ink">
              {quota ? "이번 달 무료 번역량을 다 썼어요." : "지금은 Azure에 연결할 수 없어요."} 기기에서 번역하고 어려운 부분은 원문으로 남겨요.
            </p>
          )}
          {results.some(item => item?.translated) && (
            <p className="text-muted">번역이 틀릴 수 있어요. 약의 용법과 용량은 설명서나 약사에게 확인해 주세요.</p>
          )}
          {canSearch && !selected && <OfficialSearchResult search={search} suggested={suggested} />}
        </section>
      )}
      {lookup && creating && !scan?.codes?.some(codes => codes.length) ? (
        <details onToggle={revealPanel} className="group scroll-mb-24">
          <summary className="btn-secondary w-full cursor-pointer gap-2 text-sm [&::-webkit-details-marker]:hidden">
            <span>{selected ? "선택한 제품 정보" : "제품명으로 직접 찾기"}</span>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-open:rotate-180">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="mt-2">{lookup}</div>
        </details>
      ) : lookup}
      {creating ? inputs.slice(1) : inputs}
      <div>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-semibold">
          유통기한을 몰라요
          <input
            type="checkbox"
            role="switch"
            checked={expiryUnknown}
            onChange={(event) => setUnknown(event.currentTarget.checked)}
            className="h-[26px] w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-line p-[3px] after:block after:size-5 after:rounded-full after:bg-background checked:bg-brand checked:after:translate-x-[18px]"
          />
        </label>
        <div className="mt-2">
          <span id={expiryLabelId} className="font-semibold">유통기한 <span className="font-normal text-muted">(선택)</span>{badge("expiryDate")}</span>
          <ExpiryDatePicker
            name="expiryDate"
            labelId={expiryLabelId}
            value={value("expiryDate")}
            onChange={next => edit("expiryDate", next)}
            disabled={expiryUnknown}
          />
          {expiryUnknown && <p className="mt-2 text-muted">모름으로 저장돼요. 나중에 수정할 수 있어요.</p>}
        </div>
      </div>
      {filled > 0 && (
        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-surface p-3 text-sm font-semibold break-keep">
          <input key={JSON.stringify([selected?.product.url, drug?.status, ...fields.map(key => value(key))])}
            type="checkbox" required className="size-5 shrink-0 accent-brand"
            ref={input => { input?.setCustomValidity(drug?.status === "loading" ? "식약처 정보를 확인하고 있어요. 잠시 기다려 주세요."
              : search.pending ? "공식 안내를 확인하고 있어요. 기다리거나 자동 검색을 건너뛰세요."
              : translating ? "번역이 끝나면 내용을 확인해 주세요." : ""); }} />
          {brand && suggested.length ? "자동 입력된 내용을 포장과 브랜드 공식 안내에 대조했어요" :
            suggested.length ? "자동 입력된 내용을 제품 포장과 설명서에 대조했어요" : "자동 입력된 내용을 포장과 대조했어요"}
        </label>
      )}
      <label className="block font-semibold">
        제품 종류
        <select name="kind" className="field font-medium"
          value={kind ?? productKind({ name: value("name"), originalName })}
          onChange={event => setKind(event.target.value)}>
          {PRODUCT_KINDS.map(option => <option key={option}>{option}</option>)}
        </select>
        <span className="mt-1 block text-sm font-normal text-muted">내 약장에서 찾을 때 써요. 이름으로 고른 종류는 바꿀 수 있어요.</span>
      </label>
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

function useBrandTranslation(guide: Product["guide"], key: "purpose" | "instructions", cloud: boolean) {
  const reading = useMemo(() => guide && guide.language !== "ko" ? { value: guide[key], index: -1 } : undefined, [guide, key]);
  return useLabelTranslation("guide", reading, guide?.language ?? "", cloud);
}

function TranslationHint({ field, translation, official }: { field: string; translation: ReturnType<typeof useLabelTranslation>; official?: boolean }) {
  if (!translation) return null;
  return (
    <div role="group" aria-label={field + " 번역"} aria-live="polite" className="mt-2 text-sm leading-relaxed break-keep text-muted">
      {translation.comparison ? (
        <>
          <p className="[overflow-wrap:anywhere]">
            {translation.translated ? "원문" : "한국어 번역"} · <span lang={translation.translated ? translation.language : "ko"}>{translation.comparison}</span>
          </p>
          {!official && <button type="button" className="min-h-11 font-semibold text-foreground underline underline-offset-4"
            onClick={translation.toggle}>
            {translation.translated ? "원문으로 바꾸기" : "한국어로 바꾸기"}
          </button>}
        </>
      ) : translation.download ? (
        <>
          <p>처음 한 번은 이 기기에 번역 파일을 받아야 해요.</p>
          <button type="button" className="btn-secondary mt-2 w-full" onClick={translation.download}>
            번역 파일 받고 한국어로 보기
          </button>
        </>
      ) : translation.pending ? "한국어로 번역하고 있어요." : official ? "번역을 불러오지 못했어요. 브랜드 공식 안내를 확인해 주세요." :
        "번역할 수 없어 포장 원문을 넣었어요. 확인 후 수정해 주세요."}
    </div>
  );
}
