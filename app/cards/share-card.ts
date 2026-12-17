export const FRAMES = { plain: "심플", polaroid: "폴라로이드", foil: "컬렉션" };
export const STICKERS = { none: "없음", rami: "람이", chick: "병아리", together: "둘이 함께", custom: "내 사진" };
export const SIDES = { front: "앞면", back: "뒷면" };
export type CardSide = keyof typeof SIDES;
export type CardStyle = {
  frame: keyof typeof FRAMES;
  sticker: keyof typeof STICKERS;
  large: boolean;
  dark: boolean;
  message: string;
  photoSize: number;
  stickerPhoto?: HTMLImageElement;
  stickerSize: number;
};

export const DEFAULT_STYLE: CardStyle = {
  frame: "plain", sticker: "none", large: false, dark: false, message: "",
  photoSize: 100, stickerSize: 100,
};

// Each character occupies one square in the transparent sprite sheet.
// These positions are shared by the picker and the downloadable card.
export const CHARACTERS = {
  rami: [{ cell: 0, x: 25, y: 0, size: 100 }],
  chick: [{ cell: 1, x: 25, y: 0, size: 100 }],
  together: [{ cell: 0, x: 0, y: 0, size: 100 }, { cell: 1, x: 78, y: 26, size: 74 }],
};
export const STICKER_SHEET = "/rami-stickers.png";

export async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

// Keep only a scaled, metadata-free copy in the editor. Never touch the saved product photo.
export async function prepareStickerPhoto(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10_000_000) {
    throw new Error("10MB 이하의 JPEG, PNG, WebP 사진을 골라 주세요.");
  }

  const source = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 512 / Math.max(source.width, source.height));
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
