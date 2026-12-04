from PIL import Image


def split_effects(sheet, source, groups, output):
    output.mkdir(parents=True, exist_ok=True)
    removed = set()
    for name, rects in groups.items():
        target = output / (name + '.png')
        width = max(x + w for x, y, w, h in rects.values()) + 2
        height = max(y + h for x, y, w, h in rects.values()) + 2
        packed = Image.new('RGBA', (width, height))
        previous = Image.open(target).convert('RGBA') if target.exists() else None
        for key, (x, y, w, h) in rects.items():
            u, v, sw, sh = source[key]
            tile = sheet.crop((u, v, u + sw, v + sh))
            if not tile.getchannel('A').getbbox() and previous:
                tile = previous.crop((x, y, x + w, y + h))
            if not tile.getchannel('A').getbbox():
                raise ValueError('Missing effect art: ' + key)
            packed.paste(tile, (x, y))
            removed.add(key)
        if previous:
            previous.close()
        packed.save(target, optimize=True)
    for key in removed:
        x, y, w, h = source[key]
        sheet.paste((0, 0, 0, 0), (x, y, x + w, y + h))
