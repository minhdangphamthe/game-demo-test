"""Repack the art from the Athena Drive folder into the demo's sprite sheets."""

import argparse
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageOps


def read(path):
    with Image.open(path) as image:
        return image.convert("RGBA")


def tint_mask(image, size, low=255, high=255, alpha_gain=1):
    resized = image.resize(size, Image.Resampling.LANCZOS)
    brightness = ImageOps.grayscale(resized).point(
        lambda value: round(low + (high - low) * value / 255)
    )
    alpha = resized.getchannel("A").point(lambda value: min(255, round(value * alpha_gain)))
    return Image.merge("RGBA", (brightness, brightness, brightness, alpha))


def place(sheet, rect, source, **tone):
    x, y, width, height = rect
    sheet.paste(tint_mask(source, (width, height), **tone), (x, y))


def pack_ui(textures, destination, regions):
    sheet = read(destination)
    core = textures
    block = read(core / "Block.png")
    # The bottom bevel belongs to depth. The face tints independently for each word.
    face = block.crop((0, 0, block.width, round(block.height * 0.90)))
    place(sheet, regions["background"], read(core / "Background.png"), low=219, high=255)
    place(sheet, regions["well"], read(core / "Block_back.png"), alpha_gain=4)
    place(sheet, regions["tile-depth"], block, low=222, high=255)
    place(sheet, regions["tile-face"], face, low=243, high=255)
    x, y, width, height = regions["button"]
    button = tint_mask(read(core / "Button.png"), (width, height), low=239, high=255)
    rx, ry, rw, rh = regions["rounded"]
    # Use the UI's nine-slice silhouette with the source button's painted bevel.
    button.putalpha(sheet.getchannel("A").crop((rx, ry, rx + rw, ry + rh)))
    sheet.paste(button, (x, y))
    sheet.save(destination, optimize=True)


def pack_ice(textures, destination, regions):
    sheet = Image.new("RGBA", read(destination).size)
    art = textures / "Challenge1"
    place(sheet, regions["ice"], read(art / "Block_1Cell_Frozen.png"), low=204, high=255)
    for name, rect in regions.items():
        if name != "ice":
            place(sheet, rect, read(art / f"{name}.png"), low=214, high=255)
    sheet.save(destination, optimize=True)


BLOCKS = {
    "pairH": ("2Cell_Horizontal", 2, 1, (0, 1)),
    "pairV": ("2Cell_Vertical", 1, 2, (0, 1)),
    "elTopLeft": ("3Cell_LShapeUp", 2, 2, (0, 1, 2)),
    "elTopRight": ("3Cell_LShapeUpReversed", 2, 2, (0, 1, 3)),
    "elBottomLeft": ("3Cell_LShape", 2, 2, (0, 2, 3)),
    "elBottomRight": ("3Cell_LShapeReversed", 2, 2, (1, 2, 3)),
}


def pack_blocks(textures, destination, regions):
    sheet = Image.new("RGBA", read(destination).size)
    for shape, (source, columns, rows, cells) in BLOCKS.items():
        for prefix, suffix, low in (("block", "white", 241), ("ice", "Frozen", 204)):
            image = read(textures / "Challenge2" / f"Block_{source}_{suffix}.png")
            for cell in cells:
                col, row = cell % columns, cell // columns
                left = round(col * image.width / columns)
                top = round(row * image.height / rows)
                right = round((col + 1) * image.width / columns)
                bottom = round((row + 1) * image.height / rows)
                place(sheet, regions[f"{prefix}-{shape}-{cell}"],
                      image.crop((left, top, right, bottom)), low=low)
    sheet.save(destination, optimize=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("textures", type=Path, help="Downloaded Textures folder")
    args = parser.parse_args()
    assets = Path(__file__).resolve().parents[1] / "assets"
    regions = json.loads(subprocess.check_output(
        ["node", "-p", "JSON.stringify(require('./puzzle/sprite-regions'))"], cwd=assets
    ))
    # The Drive folder puts the core PNGs next to the two challenge folders.
    pack_ui(args.textures, assets / "ui/puzzle-ui.png", regions["ui"])
    skins = assets / "resources/skins"
    if "ice" in regions:
        pack_ice(args.textures, skins / "ice.png", regions["ice"])
    if "blocks" in regions:
        pack_blocks(args.textures, skins / "blocks.png", regions["blocks"])


if __name__ == "__main__":
    main()
