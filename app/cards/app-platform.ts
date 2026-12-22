// Default implementation for the existing website. The native bundle supplies
// its own implementation through the mobile build configuration.
export const isDeviceApp = false;

export function productApi(path: "/api/products" | "/api/translate", init: RequestInit) {
  return fetch(path, init);
}

export function canSharePng(): boolean {
  return typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    window.matchMedia("(pointer: coarse)").matches &&
    navigator.canShare({ files: [new File([""], "모약기록.png", { type: "image/png" })] });
}

export async function sharePng(png: Blob, filename: string) {
  await navigator.share({ files: [new File([png], filename, { type: "image/png" })], title: "모약기록" });
}
