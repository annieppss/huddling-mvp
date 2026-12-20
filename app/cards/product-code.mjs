// Only accept complete retail identifiers with a correct GS1 check digit.
// Never send a QR payload, serial number, lot or expiry to a catalogue.
export function isProductCode(code) {
  if (typeof code !== "string" || !/^(?:\d{8}|\d{12,14})$/.test(code) || /^0+$/.test(code)) return false;
  return [...code].reverse().reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

export function retailCode(format, text, symbologyIdentifier) {
  if (format === "DataMatrix" || format === "Code128") {
    if (symbologyIdentifier !== (format === "DataMatrix" ? "]d2" : "]C1")) return;
    const gtin = /^(?:\(01\)|01)(\d{14})/.exec(text)?.[1];
    if (!gtin) return;
    text = gtin.replace(/^0/, "");
  } else if (!["EAN13", "EAN8", "UPCA"].includes(format)) return;
  if (isProductCode(text)) return text;
}
