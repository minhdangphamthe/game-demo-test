"""Bake the challenge board's outline into reusable sprite regions."""

import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw


NORTH = (0, -1)
EAST = (1, 0)
SOUTH = (0, 1)
WEST = (-1, 0)
HALF = 14
EXTEND = 36
SCALE = 4


def joins(mask):
    nw, ne, se, sw = (bool(mask & bit) for bit in (1, 2, 4, 8))
    if mask == 5:
        return [(NORTH, WEST), (EAST, SOUTH)]
    if mask == 10:
        return [(NORTH, EAST), (SOUTH, WEST)]

    edges = [side for side, present in (
        (NORTH, nw != ne), (EAST, ne != se), (SOUTH, sw != se), (WEST, nw != sw)
    ) if present]
    return [edges]


def path_points(start, end, radius):
    points = [(start[0] * EXTEND, start[1] * EXTEND)]
    if radius and (start[0] + end[0] or start[1] + end[1]):
        for step in range(9):
            t = step / 8
            points.append(tuple(radius * (a * (1 - t) ** 2 + b * t ** 2) for a, b in zip(start, end)))
    else:
        points.append((0, 0))
    points.append((end[0] * EXTEND, end[1] * EXTEND))
    return points


def rim_piece(paths, radius, widths, region):
    image = Image.new("RGBA", (2 * EXTEND * SCALE, 2 * EXTEND * SCALE))
    draw = ImageDraw.Draw(image)
    layers = zip(widths, ("#7D502F", "#DD9345", "#FFE1A4", "#A85D29", "#C77D41"), (2, 0, 0, 0, 0))
    for width, fill, drop in layers:
        for start, end in paths:
            line = [((x + EXTEND) * SCALE, (y + EXTEND + drop) * SCALE)
                    for x, y in path_points(start, end, radius)]
            draw.line(line, fill=fill, width=width * SCALE, joint="curve")
    _, _, width, height = region
    half_w, half_h = width * SCALE / 4, height * SCALE / 4
    center = EXTEND * SCALE
    return image.crop((center - half_w, center - half_h, center + half_w, center + half_h)).resize(
        (width, height), Image.Resampling.LANCZOS
    )


def bake(project, radius, widths):
    assets = project / "assets"
    regions = json.loads(subprocess.check_output(
        ["node", "-p", "JSON.stringify(require('./puzzle/sprite-regions').ui)"], cwd=assets
    ))
    atlas = assets / "ui/puzzle-ui.png"
    with Image.open(atlas) as existing:
        sheet = existing.convert("RGBA")
    for name, region in regions.items():
        if not name.startswith("grid-rim-"):
            continue
        kind = name.removeprefix("grid-rim-")
        paths = [(WEST, EAST)] if kind == "h" else [(NORTH, SOUTH)] if kind == "v" else joins(int(kind))
        x, y, _, _ = region
        sheet.paste(rim_piece(paths, radius, widths, region), (x, y))
    sheet.save(atlas, optimize=True)


if __name__ == "__main__":
    worktrees = Path(__file__).resolve().parents[1] / ".worktrees"
    bake(worktrees / "freeze", 5.6, (21, 21, 15, 10, 5))
    bake(worktrees / "blocks", 0, (15, 15, 11, 7, 4))
