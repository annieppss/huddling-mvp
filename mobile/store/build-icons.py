"""Derive store and launcher assets from the existing mascot graphic."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

root = Path(__file__).resolve().parents[2]
mobile = root / "mobile"
original = Image.open(root / "public/rami-chick.png").convert("RGB")
orange = "#ff6f0f"
original.save(mobile / "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png")
original.resize((512, 512), Image.Resampling.LANCZOS).save(mobile / "store/google-play-icon.png")
original.save(mobile / "store/app-store-icon.png")
android = mobile / "android/app/src/main/res"
for icon in android.glob("mipmap-*/ic_launcher*.png"):
    with Image.open(icon) as existing:
        width, height = existing.size
    if icon.stem.endswith("_foreground"):
        size = round(width * 0.60)
        updated = Image.new("RGBA", (width, height), orange)
        updated.paste(original.resize((size, size), Image.Resampling.LANCZOS), ((width - size)//2, (height - size)//2))
    else:
        updated = original.resize((width, height), Image.Resampling.LANCZOS)
    updated.save(icon)

wordmark = Image.open(root / "public/igemwoyak-wordmark.png").convert("RGBA")
for splash in list(android.glob("drawable*/splash.png")) + list((mobile / "ios/App/App/Assets.xcassets/Splash.imageset").glob("*.png")):
    with Image.open(splash) as existing:
        width, height = existing.size
    canvas = Image.new("RGB", (width, height), "white")
    size = round(min(width, height) * 0.24)
    artwork = ImageOps.contain(wordmark, (size, size), method=Image.Resampling.LANCZOS)
    canvas.paste(artwork, ((width-artwork.width)//2, (height-artwork.height)//2), artwork)
    canvas.save(splash)
