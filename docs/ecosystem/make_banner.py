#!/usr/bin/env python3
"""Regenerates docs/ecosystem/banner.png — the wide banner at the top of docs/ecosystem.md.

Both app icons come from the projects themselves (no redrawing): Coaching Sathi's
apple-touch-icon and Collection Sathi's icon-192, side by side on the two brand colours.

    pip install Pillow
    mkdir -p docs/ecosystem/fonts                     # the two OFL fonts are not vendored here
    # google/fonts: ofl/bricolagegrotesque/BricolageGrotesque[opsz,wdth,wght].ttf -> fonts/bricolage.ttf
    # google/fonts: ofl/instrumentsans/InstrumentSans[wdth,wght].ttf            -> fonts/instrument.ttf
    python3 docs/ecosystem/make_banner.py

Only banner.png is committed; the fonts stay out of the repository (SIL OFL, downloaded on demand).
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
W, H, S = 1600, 460, 2  # logical size, supersampled twice for clean edges

BG_LEFT = (6, 35, 29)      # Coaching Sathi's forest green
BG_RIGHT = (42, 26, 8)     # Collection Sathi's warm amber shadow
GREEN = (0, 168, 132)      # Coaching Sathi accent
AMBER = (224, 164, 88)     # Collection Sathi accent
WHITE = (247, 249, 248)
MUTED = (176, 190, 185)


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(HERE / "fonts" / name), size * S)


def gradient() -> Image.Image:
    """Diagonal two-tone wash, drawn small and blown up so it stays smooth."""
    small = Image.new("RGB", (64, 24))
    px = small.load()
    for y in range(24):
        for x in range(64):
            t = (x / 63) * 0.72 + (y / 23) * 0.28
            px[x, y] = tuple(round(BG_LEFT[i] + (BG_RIGHT[i] - BG_LEFT[i]) * t) for i in range(3))
    return small.resize((W * S, H * S), Image.BICUBIC)


def glow(cx: int, cy: int, radius: int, colour: tuple[int, int, int], strength: int) -> Image.Image:
    layer = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    steps = 68
    for i in range(steps, 0, -1):
        r = radius * S * i / steps
        a = round(strength * (1 - i / steps) ** 1.6)
        d.ellipse([cx * S - r, cy * S - r, cx * S + r, cy * S + r], fill=(*colour, a))
    return layer.filter(ImageFilter.GaussianBlur(18 * S))


def tile(icon: Image.Image, cx: int, cy: int, size: int = 190) -> Image.Image:
    """A rounded app tile with the real icon centred inside it, at 2x for a smooth edge."""
    box = size * S
    layer = Image.new("RGBA", (box, box), (0, 0, 0, 0))
    mask = Image.new("L", (box, box), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, box - 1, box - 1], radius=42 * S, fill=255)
    layer.paste(Image.new("RGBA", (box, box), (255, 255, 255, 16)), (0, 0), mask)
    inner = round(size * 0.70) * S
    art = icon.convert("RGBA").resize((inner, inner), Image.LANCZOS)
    layer.paste(art, ((box - inner) // 2, (box - inner) // 2), art)
    border = Image.new("RGBA", (box, box), (0, 0, 0, 0))
    ImageDraw.Draw(border).rounded_rectangle([0, 0, box - 1, box - 1], radius=42 * S, outline=(255, 255, 255, 46), width=2 * S)
    layer.alpha_composite(border)

    canvas = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    canvas.paste(layer, ((cx - size // 2) * S, (cy - size // 2) * S), layer)
    return canvas


def main() -> None:
    banner = gradient().convert("RGBA")
    banner.alpha_composite(glow(200, 196, 240, GREEN, 96))
    banner.alpha_composite(glow(1400, 196, 240, AMBER, 92))

    left = Image.open(HERE / "coaching-sathi-icon.png")
    right = Image.open(HERE / "collection-sathi-icon.png")
    banner.alpha_composite(tile(left, 196, 190))
    banner.alpha_composite(tile(right, 1404, 190))

    d = ImageDraw.Draw(banner)
    title = font("bricolage.ttf", 62)
    sub = font("instrument.ttf", 27)
    label = font("instrument.ttf", 23)

    d.text((800 * S, 122 * S), "The Sathi ecosystem", font=title, fill=WHITE, anchor="mm")
    d.text((800 * S, 182 * S), "Two apps, one phone, nothing in between.", font=sub, fill=MUTED, anchor="mm")
    d.text((800 * S, 226 * S), "Local-first  ·  MIT  ·  built for small classes and small collections",
           font=sub, fill=(140, 156, 150), anchor="mm")

    d.text((196 * S, 320 * S), "Coaching Sathi", font=label, fill=GREEN, anchor="mm")
    d.text((196 * S, 354 * S), "attendance · fees · Student Hub", font=label, fill=MUTED, anchor="mm")
    d.text((1404 * S, 320 * S), "Collection Sathi", font=label, fill=AMBER, anchor="mm")
    d.text((1404 * S, 354 * S), "collections · proofs · PDF report", font=label, fill=MUTED, anchor="mm")

    out = banner.convert("RGB").resize((W, H), Image.LANCZOS)
    out.save(HERE / "banner.png", optimize=True)
    print("wrote", HERE / "banner.png", out.size)


if __name__ == "__main__":
    main()
