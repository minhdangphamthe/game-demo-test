"""Repack the art from the Athena Drive folder into the demo's sprite sheets."""

import argparse
import json
import math
import subprocess
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps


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


def place_art(sheet, rect, source):
    x, y, width, height = rect
    sheet.paste(source.resize((width, height), Image.Resampling.LANCZOS), (x, y))


def gradient(size, stops, horizontal=False):
    width, height = size
    image = Image.new("RGBA", size)
    draw = ImageDraw.Draw(image)
    length = width if horizontal else height
    for index in range(length):
        t = index / (length - 1)
        for (start, first), (end, last) in zip(stops, stops[1:]):
            if t <= end:
                ratio = (t - start) / (end - start)
                tint = tuple(round(a + (b - a) * ratio) for a, b in zip(first, last))
                span = (index, 0, index, height - 1) if horizontal else (0, index, width - 1, index)
                draw.line(span, fill=tint + (255,))
                break
    return image


def place_gradient(sheet, rect, stops):
    x, y, width, height = rect
    sheet.paste(gradient((width + 4, height + 4), stops), (x - 2, y - 2))


def rounded_mask(size, box, radius):
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius=radius, fill=255)
    return mask


def draw_trays(sheet, regions):
    for name, size, radius in (("tray-dark", (72, 72), 16), ("board-dark", (64, 64), 9)):
        width, height = size
        frame = gradient(size, [(0, (64, 185, 235)), (.4, (67, 87, 204)), (1, (112, 63, 217))])
        frame.putalpha(rounded_mask(size, (0, 0, width - 1, height - 1), radius))
        inner = rounded_mask(size, (2, 2, width - 3, height - 3), radius - 2)
        fill = Image.new("RGBA", size, (20, 16, 53, 225 if name == "tray-dark" else 246))
        frame.paste(fill, mask=inner)
        place_art(sheet, regions[name], frame)

    size = (76, 76)
    tray = Image.new("RGBA", size)
    d = ImageDraw.Draw(tray)
    d.rounded_rectangle((0, 1, 75, 75), radius=17, fill="#84BFF1")
    d.rounded_rectangle((1, 0, 74, 72), radius=17, fill="#FFFFFF", outline="#69A9E4", width=2)
    mask = rounded_mask(size, (3, 2, 72, 70), 15)
    header = gradient((76, 35), [(0, (201, 248, 255)), (.86, (129, 223, 249)), (1, (48, 161, 233))])
    tray.paste(header, (0, 1), mask.crop((0, 1, 76, 36)))
    place_art(sheet, regions["tray-light"], tray)


def draw_badges(sheet, regions):
    stage = Image.new("RGBA", (154, 52))
    d = ImageDraw.Draw(stage)
    d.polygon([(14, 6), (139, 6), (153, 27), (139, 49), (14, 49), (0, 27)], fill="#637691")
    plate = [(14, 2), (139, 2), (153, 23), (139, 46), (14, 46), (0, 23)]
    mask = Image.new("L", stage.size)
    ImageDraw.Draw(mask).polygon(plate, fill=255)
    surface = gradient(stage.size, [(0, (134, 149, 191)), (1, (180, 190, 225))])
    stage.paste(surface, mask=mask)
    d.line(plate + [plate[0]], fill="#516b95", width=2)
    for x in (17, 137):
        d.ellipse((x - 3, 20, x + 3, 26), fill="#627a9f")
    place_art(sheet, regions["metal-stage"], stage)

    banner = Image.new("RGBA", (300, 66))
    d = ImageDraw.Draw(banner)
    d.polygon([(0, 24), (50, 18), (50, 57), (0, 65), (12, 45)], fill="#81ae11")
    d.polygon([(300, 24), (250, 18), (250, 57), (300, 65), (288, 45)], fill="#81ae11")
    d.polygon([(24, 17), (80, 8), (150, 4), (220, 8), (276, 17),
               (274, 56), (220, 46), (150, 43), (80, 46), (26, 56)], fill="#a4d733")
    place_art(sheet, regions["banner"], banner)

    title = Image.new("RGBA", (270, 58))
    d = ImageDraw.Draw(title)
    d.polygon([(22, 1), (249, 1), (269, 28), (249, 57), (22, 57), (0, 28)], fill="#e4e8ff")
    face = Image.new("L", title.size)
    ImageDraw.Draw(face).polygon([(23, 4), (247, 4), (264, 28), (247, 53), (23, 53), (5, 28)], fill=255)
    surface = gradient(title.size, [(0, (93, 78, 190)), (.43, (154, 144, 233)),
                                    (.76, (114, 167, 225)), (1, (55, 164, 210))], horizontal=True)
    title.paste(surface, mask=face)
    d.line((24, 5, 246, 5), fill="#6ed8fb", width=3)
    place_art(sheet, regions["reward-title"], title)

    size = (76, 76)
    button = Image.new("RGBA", size)
    layers = ImageDraw.Draw(button)
    layers.rounded_rectangle((0, 0, 75, 75), radius=22, fill="#433b4c")
    layers.rounded_rectangle((5, 4, 70, 69), radius=18, fill="#eafaf3")
    layers.rounded_rectangle((8, 7, 67, 66), radius=15, fill="#26976b")
    mask = rounded_mask(size, (10, 9, 65, 63), 13)
    surface = gradient(size, [(0, (75, 225, 161)), (.70, (50, 198, 140)), (1, (45, 175, 119))])
    button.paste(surface, mask=mask)
    place_art(sheet, regions["continue-button"], button)


def draw_icons(sheet, regions):
    for name in ("gear", "coin", "crystal", "star", "glint"):
        icon = Image.new("RGBA", (128, 128))
        d = ImageDraw.Draw(icon)
        if name == "coin":
            d.ellipse((7, 4, 120, 124), fill="#b36b21")
            d.ellipse((8, 3, 118, 113), fill="#ffce30", outline="#ce830d", width=4)
            d.ellipse((17, 12, 109, 104), fill="#ffde73", outline="#fff0a2", width=7)
            d.ellipse((30, 24, 96, 93), fill="#ffc13a", outline="#ec9219", width=4)
            d.arc((44, 34, 82, 79), 32, 313, fill="#fff99e", width=11)
            d.line((65, 55, 83, 55, 83, 69), fill="#fff99e", width=8)
        elif name == "crystal":
            ring = Image.new("RGBA", icon.size)
            brush = ImageDraw.Draw(ring)
            brush.ellipse((8, 38, 119, 90), outline="#267bb8", width=14)
            brush.ellipse((9, 39, 118, 89), outline="#ccf9ff", width=8)
            brush.ellipse((14, 44, 113, 84), outline="#52bbfc", width=3)
            for angle in (0, 60, 120):
                icon.alpha_composite(ring.rotate(angle, resample=Image.Resampling.BICUBIC))
            d.polygon([(63, 45), (81, 62), (63, 83), (45, 62)], fill="#a4edff", outline="#edfaff", width=3)
        elif name == "glint":
            d.polygon([(64, 0), (75, 48), (128, 64), (75, 77), (64, 128), (51, 77),
                       (0, 64), (51, 48)], fill="white")
        else:
            corners = 10 if name == "star" else 32
            points = []
            for i in range(corners):
                angle = math.tau * i / corners - math.pi / 2
                radii = (59, 24) if name == "star" else (60, 60, 45, 45)
                radius = radii[i % len(radii)]
                points.append((64 + radius * math.cos(angle), 64 + radius * math.sin(angle)))
            d.polygon(points, fill="white")
            if name == "gear":
                d.ellipse((45, 45, 82, 82), fill=(0, 0, 0, 0))
        if name in ("star", "glint"):
            halo = Image.new("RGBA", icon.size, "white")
            alpha = icon.getchannel("A").filter(ImageFilter.GaussianBlur(7))
            halo.putalpha(alpha.point(lambda value: round(value * 0.46)))
            halo.alpha_composite(icon)
            icon = halo
        place_art(sheet, regions[name], icon)


def draw_reward_light(sheet, regions):
    size = 116
    image = Image.new("RGBA", (size, size))
    pixels = []
    for y in range(size):
        for x in range(size):
            horizontal, vertical = x - size / 2, y - size / 2
            radius = math.hypot(horizontal, vertical) / (size / 2)
            angle = math.atan2(vertical, horizontal)
            spokes = (0.5 + 0.5 * math.cos(angle * 13)) ** 4
            strength = max(0, 1 - radius) ** 1.65
            pixels.append((77, 112, 251, round(200 * strength * (0.40 + 0.60 * spokes))))
    image.putdata(pixels)
    place_art(sheet, regions["reward-light"], image)


def draw_controls(sheet, regions, button):
    size = (48, 50)
    button = button.resize(size, Image.Resampling.LANCZOS)
    for name, stops in (
        ("button-paper", [(0, (255, 255, 255)), (.87, (255, 255, 255)), (.91, (182, 204, 246)),
                          (1, (127, 150, 198))]),
        ("button-blue", [(0, (63, 99, 217)), (.85, (82, 129, 239)), (.90, (53, 80, 184)),
                         (1, (39, 58, 145))]),
    ):
        control = gradient(size, stops)
        control.putalpha(button.getchannel("A"))
        place_art(sheet, regions[name], control)
    reset = Image.new("RGBA", (80, 80))
    d = ImageDraw.Draw(reset)
    d.arc((6, 6, 72, 72), 25, 300, fill="white", width=14)
    d.polygon([(54, 4), (79, 33), (47, 32)], fill="white")
    place_art(sheet, regions["reset"], reset)


def pack_ui(textures, destination, regions):
    sheet = Image.new("RGBA", (1024 if "galaxy" in regions else 512, 896))
    old = read(destination)
    for name in ("pixel", "rounded", "diamond", "pulse"):
        x, y, width, height = regions[name]
        sheet.paste(old.crop((x, y, x + width, y + height)), (x, y))
    core = textures
    block = read(core / "Block.png")
    if "galaxy" in regions:
        background = read(core / "Background.png")
        crop = background.crop((141, 4, 943, 1920)).convert("RGB")
        place_art(sheet, regions["galaxy"], crop.convert("RGBA"))
    place_gradient(sheet, regions["sky"], [
        (0, (230, 243, 253)), (.45, (211, 235, 251)), (.69, (199, 230, 249)),
        (1, (169, 217, 248)),
    ])
    place_gradient(sheet, regions["night"], [
        (0, (39, 40, 43)), (.45, (39, 40, 43)), (1, (29, 37, 41)),
    ])
    place(sheet, regions["well"], read(core / "Block_back.png"), alpha_gain=4)
    place_art(sheet, regions["tile-face"], block)
    button = read(core / "Button.png")
    place_art(sheet, regions["button"], button)
    draw_controls(sheet, regions, button)
    draw_trays(sheet, regions)
    draw_badges(sheet, regions)
    draw_icons(sheet, regions)
    draw_reward_light(sheet, regions)
    sheet.save(destination, optimize=True)


def pack_ice(textures, destination, regions):
    sheet = Image.new("RGBA", read(destination).size)
    art = textures / "Challenge1"
    ice = read(art / "Block_1Cell_Frozen.png")
    place_art(sheet, regions["ice"], ice)
    facets = (
        [(7, 4), (27, 13), (16, 30)],
        [(4, 8), (26, 3), (29, 16), (14, 29)],
        [(4, 17), (29, 5), (19, 28)],
    )
    for name, rect in regions.items():
        if name.startswith("ice-shard-"):
            points = facets[int(name.rsplit("-", 1)[-1])]
            fragment = ImageOps.fit(ice, (32, 32))
            mask = Image.new("L", (64, 64))
            ImageDraw.Draw(mask).polygon([(x * 2, y * 2) for x, y in points], fill=255)
            alpha = mask.resize(fragment.size, Image.Resampling.LANCZOS)
            fragment.putalpha(ImageChops.multiply(fragment.getchannel("A"), alpha))
            place_art(sheet, rect, fragment)
        elif name != "ice":
            item = read(art / f"{name}.png")
            _, _, blue, alpha = item.split()
            base = [(194, 122, 62), (255, 212, 133)]
            tone = [blue.point(lambda value: c + max(0, value - 51) * (d - c) // 204)
                    for c, d in zip(base[0], base[1])]
            place_art(sheet, rect, Image.merge("RGBA", (*tone, alpha)))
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
        for prefix, suffix in (("block", "white"), ("ice", "Frozen")):
            image = read(textures / "Challenge2" / f"Block_{source}_{suffix}.png")
            for cell in cells:
                col, row = cell % columns, cell // columns
                left = round(col * image.width / columns)
                top = round(row * image.height / rows)
                right = round((col + 1) * image.width / columns)
                bottom = round((row + 1) * image.height / rows)
                place_art(sheet, regions[f"{prefix}-{shape}-{cell}"],
                          image.crop((left, top, right, bottom)))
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
