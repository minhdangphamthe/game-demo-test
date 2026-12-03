"""Compare the video checkpoints with a native-size browser replay."""

import argparse
import csv
import hashlib
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, maximum_filter, sobel


METRICS = ("ui", "layout", "position", "transformation")
EDGE_THRESHOLD = 90
POSITION_WINDOW = 9


def regions(demo, seconds):
    if demo == "basic":
        if 19.4 < seconds < 23.4 or 34.7 < seconds < 36.8:
            title = (110, 119, 376, 203)
            controls = (350, 17, 474, 70)
            if 20.4 < seconds < 23.4 or seconds > 35.65:
                return (controls, title, (30, 269, 455, 586), (101, 651, 397, 740)), (25, 254, 459, 737)
            return (controls, title), (17, 211, 469, 833)
        controls = ((12, 17, 67, 76), (69, 17, 123, 76), (180, 20, 306, 66), (346, 17, 472, 70))
        return (*controls, (50, 104, 432, 256)), (137, 173, 347, 545)
    if seconds >= (16.6 if demo == "freeze" else 31.4):
        return ((339, 17, 451, 66), (62, 76, 390, 157)), (7, 199, 445, 795)
    tray = (61, 101, 391, 257) if demo == "freeze" else (65, 101, 388, 255)
    board = (133, 197, 320, 477) if demo == "freeze" else (116, 195, 337, 513)
    controls = ((8, 13, 65, 74), (65, 13, 119, 74), (145, 14, 307, 72), (338, 15, 451, 72))
    return (*controls, tray), board


def window(array, rectangle):
    left, top, right, bottom = rectangle
    return array[top:bottom, left:right]


def edges(rgb):
    luma = rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722
    luma = gaussian_filter(luma, 0.8)
    x, y = sobel(luma, axis=1), sobel(luma, axis=0)
    direction = np.rint(np.arctan2(y, x) * (4 / np.pi)).astype(np.int8) % 4
    return np.hypot(x, y) > EDGE_THRESHOLD, direction


def edge_overlap(first, second):
    count = first.sum() + second.sum()
    if not count:
        return 1.0
    overlap = (first & maximum_filter(second, size=POSITION_WINDOW)).sum()
    overlap += (second & maximum_filter(first, size=POSITION_WINDOW)).sum()
    return overlap / count


def layout_alignment(first, second):
    first_count, second_count = first.sum(), second.sum()
    if not first_count or not second_count:
        return float(first_count == second_count)
    distances = []
    for axis in (0, 1):
        first_profile = np.cumsum(first.sum(axis=axis)) / first_count
        second_profile = np.cumsum(second.sum(axis=axis)) / second_count
        distances.append(np.abs(first_profile - second_profile).mean())
    return 1 - np.mean(distances)


def orientation_overlap(first, second, first_angle, second_angle):
    count = first.sum() + second.sum()
    if not count:
        return 1.0
    overlap = 0
    for direction in range(4):
        a = first & (first_angle == direction)
        b = second & (second_angle == direction)
        overlap += (a & maximum_filter(b, size=POSITION_WINDOW)).sum()
        overlap += (b & maximum_filter(a, size=POSITION_WINDOW)).sum()
    return overlap / count


def fit_geometry(reference, actual, rectangles, motion):
    expected, expected_angle = reference
    captured, captured_angle = actual
    if expected.shape != captured.shape:
        raise ValueError(f"Expected native size {expected.shape}, received {captured.shape}")
    ui = np.mean([edge_overlap(window(expected, r), window(captured, r)) for r in rectangles])
    layout = np.mean([layout_alignment(window(expected, r), window(captured, r)) for r in (*rectangles, motion)])
    board_a, board_b = window(expected, motion), window(captured, motion)
    position = edge_overlap(board_a, board_b)
    transformation = orientation_overlap(board_a, board_b, window(expected_angle, motion), window(captured_angle, motion))
    return tuple(value * 100 for value in (ui, layout, position, transformation))


def read(path):
    with Image.open(path) as image:
        return np.asarray(image.convert("RGB"), dtype=np.float32)


def make_pair(reference, actual, original, candidate, scores, destination):
    height, width = reference.shape[:2]
    image = Image.new("RGB", (width * 2 + 12, height + 70), "#111827")
    image.paste(Image.fromarray(reference.astype(np.uint8)), (0, 70))
    image.paste(Image.fromarray(actual.astype(np.uint8)), (width + 12, 70))
    draw = ImageDraw.Draw(image)
    draw.text((12, 10), f"MOV  |  Frame {original['frameNumber']}  |  {original['ptsSeconds']:.3f} s", fill="#ffffff")
    draw.text((width + 24, 10), f"GAME  |  Frame {original['file'][6:8]}  |  {candidate['replaySeconds']:.3f} s",
              fill="#ffffff")
    status = "PASS" if min(scores) >= 90 else "BELOW 90%"
    values = "  ".join(f"{'UI' if key == 'ui' else key.title()} {value:.2f}%" for key, value in zip(METRICS, scores))
    draw.text((12, 39), f"{status}  |  {values}", fill="#f4faff")
    image.save(destination, compress_level=4)


def write_report(output, manifest, rows):
    passed = sum(min(values) >= 90 for _, _, values in rows)
    proof = json.loads((output / "completion.json").read_text(encoding="utf-8"))
    final = proof["final"]
    text = [
        f"# Video parity — {manifest['video']}", "",
        f"**{passed}/{len(rows)}** checkpoints reach 90% in every metric.",
        f"Each pair contains the decoded video frame and a screenshot from Cocos Creator {proof['engine']}.",
        f"The {proof['input']} replay completed at {final['score']} points. "
        f"[Original video]({manifest['source']}) · [Replay result](completion.json) · [Scores CSV](scores.csv)",
        "", "## Method", "",
        "- The acceptance gate scores geometry. The side-by-side images retain their original colors.",
        "- UI measures symmetric outline overlap inside the HUD, tray, or reward panels with a four-pixel tolerance.",
        "- Layout compares normalized horizontal and vertical edge distributions across those UI regions and the board or effects region.",
        "- Position measures symmetric outline overlap in the board, flight, or effects region with a four-pixel tolerance.",
        "- Transformation additionally requires matching outline directions in that gameplay region.",
        "- The frame selection window is 150 ms around each source timestamp. The selected replay frame maximizes the lowest of its four metrics.",
        "", "## Side-by-side evidence", "",
        "MOV is on the left and the game is on the right. Both images retain the original resolution.",
        "",
        "| Pair | Source frame | MOV time | Replay time | Lowest score | Gate |",
        "| --- | ---: | ---: | ---: | ---: | --- |",
    ]
    if (output / "assets.json").exists():
        text.insert(5, "[Texture sheets verified in the Web Mobile export](assets.json)")
    method = text.index("## Method")
    text[method:method] = [
        "Pass counts by metric are " + ", ".join(
            f"{key} {sum(values[column] >= 90 for _, _, values in rows)}/{len(rows)}"
            for column, key in enumerate(METRICS)
        ) + ".", "",
    ]
    for original, candidate, scores in rows:
        name = original["file"]
        gate = "Pass" if min(scores) >= 90 else "Below 90%"
        text.append(
            f"| [{name}](side-by-side/{name}) | {original['frameNumber']} | "
            f"{original['ptsSeconds']:.3f}s | {candidate['replaySeconds']:.3f}s | {min(scores):.2f}% | {gate} |"
        )
    (output / "README.md").write_text("\n".join(text) + "\n", encoding="utf-8")


def compare(demo, reference_dir, replay_dir, output):
    manifest = json.loads((reference_dir / "manifest.json").read_text(encoding="utf-8"))
    frames = manifest["frames"]
    samples = json.loads((replay_dir / "samples.json").read_text(encoding="utf-8"))
    if len(frames) != len(samples):
        raise ValueError("Every checkpoint must have a candidate group")
    (output / "captures").mkdir(parents=True, exist_ok=True)
    (output / "side-by-side").mkdir(parents=True, exist_ok=True)
    shutil.copyfile(replay_dir / "completion.json", output / "completion.json")
    min_scores = []
    rows = []
    with (output / "scores.csv").open("w", encoding="utf-8", newline="") as file:
        reporter = csv.writer(file)
        reporter.writerow(("image", "sourceFrame", "videoSeconds", "replaySeconds", *METRICS, "minimum"))
        for original, candidates in zip(frames, samples):
            name = original["file"]
            ref_path = reference_dir / name
            if hashlib.sha256(ref_path.read_bytes()).hexdigest() != original["sha256"]:
                raise ValueError(f"Source checkpoint was modified: {name}")
            reference = read(ref_path)
            reference_edges = edges(reference)
            areas, motion = regions(demo, original["ptsSeconds"])
            best = None
            for candidate in candidates:
                if abs(candidate["replaySeconds"] - original["ptsSeconds"]) > 0.151:
                    raise ValueError(f"Replay sample outside its 150 ms window: {name}")
                path = replay_dir / Path(name).stem / candidate["file"]
                actual = read(path)
                scores = fit_geometry(reference_edges, edges(actual), areas, motion)
                if best is None or min(scores) > min(best[3]):
                    best = (candidate, path, actual, scores)
            candidate, path, actual, scores = best
            minimum = min(scores)
            rows.append((original, candidate, scores))
            min_scores.append(minimum)
            shutil.copyfile(path, output / "captures" / name)
            make_pair(reference, actual, original, candidate, scores, output / "side-by-side" / name)
            reporter.writerow((name, original["frameNumber"], original["ptsSeconds"],
                               f"{candidate['replaySeconds']:.3f}", *(f"{x:.2f}" for x in scores), f"{minimum:.2f}"))
    write_report(output, manifest, rows)
    print(f"{demo}: {sum(value >= 90 for value in min_scores)}/{len(min_scores)} passed. "
          f"Lowest metric {min(min_scores):.2f}%.")
    return all(value >= 90 for value in min_scores)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("demo", choices=("basic", "freeze", "blocks"))
    parser.add_argument("reference", type=Path)
    parser.add_argument("replay", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--require-minimum", action="store_true", help="Fail when any checkpoint scores below 90 percent")
    args = parser.parse_args()
    all_passed = compare(args.demo, args.reference, args.replay, args.output)
    if args.require_minimum and not all_passed:
        raise SystemExit(1)
