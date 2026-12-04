import math

from PIL import Image, ImageDraw, ImageFilter


def save_region(sheet, region, art):
    x, y, width, height = region
    sheet.paste(art.resize((width, height), Image.Resampling.LANCZOS), (x, y))


def ribbon():
    scale = 3
    size = (320 * scale, 68 * scale)
    result = Image.new("RGBA", size)
    pen = ImageDraw.Draw(result)

    def path(points):
        return [(round(x * scale), round(y * scale)) for x, y in points]

    wing = [(35, 22), (5, 26), (16, 42), (4, 64), (67, 57), (67, 27)]
    for side in (wing, [(320 - x, y) for x, y in wing]):
        pen.polygon(path([(x, y + 3) for x, y in side]), fill="#171F19")
        pen.polygon(path(side), fill="#87BF1D")
        pen.line(path(side + [side[0]]), fill="#517C11", width=2 * scale, joint="curve")
    pen.polygon(path([(32, 50), (65, 47), (65, 58)]), fill="#5B8512")
    pen.polygon(path([(288, 50), (255, 47), (255, 58)]), fill="#5B8512")

    top = [(x, 5 + 8 * ((x - 160) / 128) ** 2) for x in range(32, 289, 4)]
    bottom = [(x, y + 39) for x, y in reversed(top)]
    face = top + bottom
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).polygon(path(face), fill=255)
    surface = Image.new("RGBA", size)
    bands = ImageDraw.Draw(surface)
    for y in range(size[1]):
        ratio = min(1, max(0, (y / scale - 5) / 46))
        fill = tuple(round(a + (b - a) * ratio) for a, b in zip((162, 215, 40), (122, 184, 13)))
        bands.line((0, y, size[0], y), fill=fill)
    result.paste(surface, mask=mask)
    pen.line(path(face + [face[0]]), fill="#659214", width=2 * scale, joint="curve")
    pen.line(path([(x, y + 1) for x, y in top]), fill="#A8D940", width=scale)
    return result


def spark_art(kind):
    size = (192, 192)
    mask = Image.new("L", size)
    if kind == "star":
        points = []
        for i in range(10):
            angle = math.pi * i / 5 - math.pi / 2
            radius = 72 if i % 2 == 0 else 34
            points.append((96 + radius * math.cos(angle), 96 + radius * math.sin(angle)))
        ImageDraw.Draw(mask).polygon(points, fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(3)).point(lambda a: min(255, max(0, (a - 51) * 2)))
    else:
        points = [(0, -66), (13, -18), (61, 0), (14, 16), (0, 67), (-13, 17), (-62, 0), (-14, -15)]
        ImageDraw.Draw(mask).polygon([(96 + x, 96 + y) for x, y in points], fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(1.5))

    rim = Image.new("RGBA", size, "#82888B")
    outline = mask.filter(ImageFilter.MaxFilter(39 if kind == "star" else 29)).filter(ImageFilter.GaussianBlur(3))
    rim.putalpha(outline.point(lambda a: round(a * 0.43)))
    core = Image.new("RGBA", size, "#FFFFFF")
    if kind == "glint":
        core.putalpha(mask.filter(ImageFilter.GaussianBlur(7)).point(lambda a: round(a * 0.46)))
        center = Image.new("RGBA", size, "#FFFFFF")
        center.putalpha(mask)
        core.alpha_composite(center)
    else:
        core.putalpha(mask)
    return core, rim


def paint_challenge_win(sheet, regions):
    save_region(sheet, regions["banner"], ribbon())
    for kind in ("star", "glint"):
        core, rim = spark_art(kind)
        name = f"win-{kind}"
        save_region(sheet, regions[name], core)
        save_region(sheet, regions[f"{name}-rim"], rim)
