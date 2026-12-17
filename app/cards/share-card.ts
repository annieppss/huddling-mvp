export const FRAMES = { plain: "심플", album: "사진 배경", strip: "네컷", foil: "컬렉션" };
export const STICKERS = { none: "없음", rami: "람이와 병아리", heart: "하트", star: "별" };

export type CardStyle = {
  frame: keyof typeof FRAMES;
  sticker: keyof typeof STICKERS;
  large: boolean;
  dark: boolean;
  message: string;
  album: HTMLImageElement[];
  strip: HTMLImageElement[];
};

export const DEFAULT_STYLE: CardStyle = {
  frame: "plain", sticker: "none", large: false, dark: false, message: "", album: [], strip: [],
};

export function needsPhoto(style: CardStyle) {
  const { frame } = style;
  return (frame === "album" || frame === "strip") && !style[frame].length;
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
