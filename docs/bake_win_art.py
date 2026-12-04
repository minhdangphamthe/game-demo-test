from pathlib import Path

from PIL import Image, ImageOps


def rounded_star_mask(size, span):
    path = Path(__file__).with_name("vfx-art") / "rounded-star-mask.png"
    with Image.open(path) as source:
        star = ImageOps.contain(source.convert("L"), (span, span), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size))
    mask.paste(star, ((size - star.width) // 2, (size - star.height) // 2))
    return mask
