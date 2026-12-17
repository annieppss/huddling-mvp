export const FRAMES = { plain: "심플", album: "사진 배경", strip: "네컷", foil: "컬렉션" };
export const STICKERS = { none: "없음", rami: "람이", chick: "병아리", together: "둘이 함께" };
// The picker and PNG use the same 96px crop window on the original artwork.
export const STICKER_CROPS = {
  rami: { x: -8, y: -2, size: 160 },
  chick: { x: -172, y: -138, size: 299 },
  together: { x: 0, y: 0, size: 96 },
};

export const EFFECTS = { blur: "블러", dim: "딤", both: "둘 다" };
export type BackgroundSettings = {
  position: 0 | 50 | 100;
  zoom: number;
  effect: keyof typeof EFFECTS;
};
export const DEFAULT_BACKGROUND: BackgroundSettings = { position: 50, zoom: 100, effect: "both" };

export type CardStyle = {
  frame: keyof typeof FRAMES;
  sticker: keyof typeof STICKERS;
  large: boolean;
  dark: boolean;
  message: string;
  photo?: HTMLImageElement;
  background: BackgroundSettings;
};

export const DEFAULT_STYLE: CardStyle = {
  frame: "plain", sticker: "none", large: false, dark: false, message: "", background: DEFAULT_BACKGROUND,
};

export function usesBackground(frame: CardStyle["frame"]) {
  return frame === "album" || frame === "strip";
}

export function needsPhoto(style: CardStyle) {
  return usesBackground(style.frame) && !style.photo;
}

export async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

// Keep only a scaled, metadata-free copy in the editor. Never touch the saved product photo.
export async function prepareAlbumPhoto(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10_000_000) {
    throw new Error("10MB 이하의 JPEG, PNG, WebP 사진을 골라 주세요.");
  }

  const source = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1024 / Math.max(source.width, source.height));
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error();
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return await loadImage(canvas.toDataURL("image/webp"));
  } finally {
    source.close();
  }
}
