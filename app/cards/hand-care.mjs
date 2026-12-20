// Use the same complete phrases for detection and local translation.
// The first spelling in each group is preferred on bilingual packaging.
export const handCreamNames = {
  "리페어링 핸드크림 (네일 겸용)": [
    "hand & nail repairing cream", "hand and nail repairing cream",
    "hand & nail repair cream", "hand and nail repair cream",
    "repairing hand & nail cream", "repairing hand and nail cream",
    "crème réparatrice mains & ongles", "crème réparatrice mains et ongles",
    "creme reparatrice mains & ongles", "creme reparatrice mains et ongles",
  ],
  "핸드크림 (네일 겸용)": [
    "hand & nail cream", "hand and nail cream",
    "crème mains & ongles", "crème mains et ongles",
  ],
  "리페어링 핸드크림": ["repairing hand cream", "hand repair cream", "hand repairing cream", "crème réparatrice mains"],
  "핸드크림": ["hand cream", "crème mains", "crème pour les mains", "creme mains"],
};

export const handCarePurposes = {
  "건조한 손의 영양 공급, 회복 및 보호": [
    "nourishes, repairs & protects dry hands", "nourishes, repairs and protects dry hands",
    "nourrit, répare et protège les mains sèches", "nourrit, répare & protège les mains sèches",
  ],
};

// Retain the original OCR strings for comparison in the form.
export function phraseKey(text = "") {
  return text.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ")
    .replace(/\s*&\s*/g, " & ").replace(/,\s*/g, ", ").replace(/\.$/, "");
}
