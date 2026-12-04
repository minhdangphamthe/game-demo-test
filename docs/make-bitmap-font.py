"""Bake the supplied typeface into the demo's existing ASCII bitmap font."""

import argparse
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def bake(typeface, output, name="puzzle-sans", weight=700, stroke=0, metrics=False, loading_subset=False):
    size = 40
    font = ImageFont.truetype(str(typeface), size)
    font.set_variation_by_axes([weight])
    ascent, descent = font.getmetrics()
    baseline, line_height = (37, 46) if name == "puzzle-sans" else (ascent, ascent + descent)
    family = "Puzzle Sans" if name == "puzzle-sans" else font.getname()[0]
    loading_glyphs = "WORD PUZZLE LOADING... TAP TO RETRY 0123456789%"
    glyphs = sorted(set(loading_glyphs)) if loading_subset else list(map(chr, range(32, 127)))
    columns, stride = (8, 48) if loading_subset else (16, 64)
    width = columns * stride
    height = math.ceil(len(glyphs) / columns) * stride
    image = Image.new("RGBA", (width, height))
    draw = ImageDraw.Draw(image)
    if loading_subset:
        draw.rectangle((0, 0, 3, 3), fill="white")
    entries = [
        f'info face="{family}" size={size} bold=1 italic=0 charset="" unicode=1 stretchH=100 '
        'smooth=1 aa=1 padding=0,0,0,0 spacing=1,1',
        f'common lineHeight={line_height} base={baseline} scaleW={width} scaleH={height} pages=1 packed=0',
        f'page id=0 file="{name}.png"',
        f'chars count={len(glyphs)}',
    ]
    advances = {}
    for index, glyph in enumerate(glyphs):
        left, top, right, bottom = font.getbbox(glyph, anchor="ls", stroke_width=stroke)
        x, y = 2 + index % columns * stride, 2 + index // columns * stride
        if glyph != ' ':
            draw.text((x - left, y - top), glyph, font=font, fill="white", anchor="ls",
                      stroke_width=stroke, stroke_fill="#20213D")
        advances[glyph] = math.ceil(font.getlength(glyph))
        entries.append(f"char id={ord(glyph)} x={x} y={y} width={right - left} height={bottom - top} "
                       f"xoffset={left} yoffset={baseline + top} xadvance={advances[glyph]} page=0 chnl=15")
    image.save(output / f"{name}.png", optimize=True)
    (output / f"{name}.fnt").write_text("\n".join(entries) + "\n", encoding="utf-8")
    if metrics:
        (output / f"{name}-metrics.json").write_text(json.dumps(advances, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("typeface", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--name", default="puzzle-sans")
    parser.add_argument("--weight", type=int, default=700)
    parser.add_argument("--stroke", type=int, default=0)
    parser.add_argument("--metrics", action="store_true")
    parser.add_argument("--loading-subset", action="store_true")
    args = parser.parse_args()
    bake(args.typeface, args.output, args.name, args.weight, args.stroke, args.metrics, args.loading_subset)
