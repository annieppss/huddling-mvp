export const FRAMES = { plain: "기본", pouch: "약봉지", foil: "컬렉션" };
export const STICKERS = { none: "없음", rami: "다람쥐 람이", chick: "병아리", together: "둘이 함께" };
export type StickerPosition = { x: number; y: number; flipped: boolean };
export type CardStyle = {
  frame: keyof typeof FRAMES;
  sticker: keyof typeof STICKERS;
  large: boolean;
  dark: boolean;
  message: string;
  photoSize: number;
  position: StickerPosition;
};

export const DEFAULT_STYLE: CardStyle = {
  frame: "plain", sticker: "none", large: false, dark: false, message: "",
  photoSize: 100, position: { x: 100, y: 100, flipped: false },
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
