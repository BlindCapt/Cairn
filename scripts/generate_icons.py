"""Generate Cairn's app icons (SVG sources + PNG exports) from one geometry.

Usage (from the repo root, needs Pillow: `pip install pillow`):

    python scripts/generate_icons.py

The motif is a stylised cairn: four stones stacked on the accent color.
Colors mirror src/shared/styles/tokens.css (--color-accent, --color-bg): keep them in sync.
"""

from pathlib import Path

from PIL import Image, ImageDraw

ACCENT = "#2f5d62"  # --color-accent
STONE = "#f7f6f3"  # --color-bg

# Stones in a 100x100 box, bottom to top: (cx, cy, rx, ry).
# Slight horizontal offsets make the stack look hand-built rather than mechanical.
_GAP = 2.2
_RAW = [(50.0, 8.5, 26.0), (48.5, 6.8, 19.0), (51.0, 5.6, 13.5), (49.5, 4.6, 8.5)]


def _stack():
    stones, bottom = [], 80.5
    for cx, ry, rx in _RAW:
        cy = bottom - ry
        stones.append((cx, cy, rx, ry))
        bottom = cy - ry - _GAP
    top = stones[-1][1] - stones[-1][3]
    shift = 50 - (top + 80.5) / 2  # center the stack vertically
    return [(cx, cy + shift, rx, ry) for cx, cy, rx, ry in stones]


STONES = _stack()

# Variants: background corner radius (in % of the size) and stack scale.
# Maskable: full-bleed square, stack scaled to stay well inside the 80% safe-zone circle.
VARIANTS = {
    "any": {"radius": 22, "scale": 1.0},
    "maskable": {"radius": 0, "scale": 0.8},
    "apple": {"radius": 0, "scale": 0.9},  # iOS applies its own mask
}


def _scaled(scale):
    return [
        (50 + (cx - 50) * scale, 50 + (cy - 50) * scale, rx * scale, ry * scale)
        for cx, cy, rx, ry in STONES
    ]


def svg(variant):
    v = VARIANTS[variant]
    rect = f'<rect width="100" height="100" rx="{v["radius"]}" fill="{ACCENT}"/>'
    ellipses = "\n    ".join(
        f'<ellipse cx="{cx:.2f}" cy="{cy:.2f}" rx="{rx:.2f}" ry="{ry:.2f}"/>'
        for cx, cy, rx, ry in _scaled(v["scale"])
    )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n'
        f"  {rect}\n"
        f'  <g fill="{STONE}">\n    {ellipses}\n  </g>\n'
        "</svg>\n"
    )


def png(variant, size, supersample=8):
    v = VARIANTS[variant]
    big = size * supersample
    unit = big / 100
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, big - 1, big - 1), radius=v["radius"] * unit, fill=ACCENT)
    for cx, cy, rx, ry in _scaled(v["scale"]):
        draw.ellipse(((cx - rx) * unit, (cy - ry) * unit, (cx + rx) * unit, (cy + ry) * unit), fill=STONE)
    image = image.resize((size, size), Image.Resampling.LANCZOS)
    if v["radius"] == 0:
        image = image.convert("RGB")  # opaque square
    return image


def main():
    public = Path(__file__).resolve().parent.parent / "public"
    icons = public / "icons"
    icons.mkdir(parents=True, exist_ok=True)

    # Explicit LF: the repo normalizes text files to LF (.gitattributes).
    (public / "favicon.svg").write_bytes(svg("any").encode("utf-8"))
    (icons / "icon.svg").write_bytes(svg("any").encode("utf-8"))
    (icons / "icon-maskable.svg").write_bytes(svg("maskable").encode("utf-8"))

    outputs = {
        "icon-192.png": ("any", 192),
        "icon-512.png": ("any", 512),
        "icon-maskable-192.png": ("maskable", 192),
        "icon-maskable-512.png": ("maskable", 512),
        "apple-touch-icon-180.png": ("apple", 180),
        "favicon-32.png": ("any", 32),
    }
    for name, (variant, size) in outputs.items():
        png(variant, size).save(icons / name, optimize=True)
        print(f"public/icons/{name}")


if __name__ == "__main__":
    main()
