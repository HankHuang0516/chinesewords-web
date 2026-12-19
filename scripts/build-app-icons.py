"""Rebuild site icons from the approved square PNG: python3 scripts/build-app-icons.py."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/art/app-icon/app-icon-1024.png'
OUT = ROOT / 'public/icons'

with Image.open(SOURCE) as src:
    if src.size != (1024, 1024) or src.convert('RGBA').getchannel('A').getextrema() != (255, 255):
        raise SystemExit('Use an opaque 1024×1024 source PNG.')
    art = src.convert('RGB')

OUT.mkdir(parents=True, exist_ok=True)
for name, size in (
    ('favicon-32', 32), ('favicon-48', 48), ('apple-touch-icon', 180),
    ('pwa-192', 192), ('pwa-512', 512),
):
    art.resize((size, size), Image.Resampling.LANCZOS).save(OUT / f'{name}.png', optimize=True)

# Extend only the sky around the unmodified artwork. A direct 86% scale
# clips the word card's lower corner under Android's minimum circular mask.
# Render the full sky-padded frame at 86% and center it on matching sky.
def center_on_sky(image, size):
    offset = (size - image.width) // 2
    rows = [image.getpixel((0, max(0, min(image.height - 1, y - offset)))) for y in range(size)]
    sky = Image.new('RGB', (1, size))
    sky.putdata(rows)
    canvas = sky.resize((size, size))
    canvas.paste(image, (offset, offset))
    return canvas

frame = center_on_sky(art.resize((868, 868), Image.Resampling.LANCZOS), 1024)
maskable = center_on_sky(frame.resize((440, 440), Image.Resampling.LANCZOS), 512)
maskable.save(OUT / 'pwa-maskable-512.png', optimize=True)
