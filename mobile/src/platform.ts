import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

export const isDeviceApp = true;
const apiOrigin = "https://huddling-mvp-igemwoyak.vercel.app";
const shareDirectory = "igemoyak-share";

export function productApi(path: "/api/products" | "/api/translate", init: RequestInit) {
  return fetch(apiOrigin + path, { ...init, credentials: "omit" });
}

export function canSharePng(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  return typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [new File([""], "모약기록.png", { type: "image/png" })] });
}

function base64(png: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.readAsDataURL(png);
  });
}

export async function sharePng(png: Blob, filename: string) {
  if (!Capacitor.isNativePlatform()) {
    await navigator.share({ files: [new File([png], filename, { type: "image/png" })], title: "모약기록" });
    return;
  }

  const file = await Filesystem.writeFile({
    path: shareDirectory + "/" + filename,
    data: await base64(png),
    directory: Directory.Cache,
    recursive: true,
  });
  try {
    await Share.share({ title: "모약기록", files: [file.uri] });
  } catch (error) {
    if (String(error).toLowerCase().includes("cancel")) return;
    throw error;
  }
}

export async function clearSharedFiles() {
  if (!Capacitor.isNativePlatform()) return;
  // Cache contains only shared PNG copies. OS photo-library copies are separate.
  const directory = await Filesystem.readdir({ path: "", directory: Directory.Cache });
  if (directory.files.some(file => file.name === shareDirectory)) {
    await Filesystem.rmdir({ path: shareDirectory, directory: Directory.Cache, recursive: true });
  }
}
