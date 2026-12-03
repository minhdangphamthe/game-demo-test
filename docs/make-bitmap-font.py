"""Bake the supplied typeface into the demo's existing ASCII bitmap font."""

import argparse
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def bake(typeface, output):
    size = 40
    font = ImageFont.truetype(str(typeface), size)
    font.set_variation_by_axes([700])
    image = Image.new("RGBA", (1024, 384))
    draw = ImageDraw.Draw(image)
    entries = [
        'info face="Puzzle Sans" size=40 bold=1 italic=0 charset="" unicode=1 stretchH=100 '
        'smooth=1 aa=1 padding=0,0,0,0 spacing=1,1',
        'common lineHeight=46 base=37 scaleW=1024 scaleH=384 pages=1 packed=0',
        'page id=0 file="puzzle-sans.png"',
        'chars count=95',
    ]
    for index, glyph in enumerate(map(chr, range(32, 127))):
        left, top, right, bottom = font.getbbox(glyph, anchor="ls")
        x, y = 2 + index % 16 * 64, 2 + index // 16 * 64
        if glyph != ' ':
            draw.text((x - left, y - top), glyph, font=font, fill="white", anchor="ls")
        entries.append(f"char id={ord(glyph)} x={x} y={y} width={right - left} height={bottom - top} "
                       f"xoffset={left} yoffset={37 + top} xadvance={math.ceil(font.getlength(glyph))} page=0 chnl=15")
    image.save(output / "puzzle-sans.png", optimize=True)
    (output / "puzzle-sans.fnt").write_text("\n".join(entries) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("typeface", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    bake(args.typeface, args.output)
