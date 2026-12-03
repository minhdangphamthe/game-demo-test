"""Compare gameplay captures with the checked-in 390x844 baselines."""

import argparse
import shutil
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter


def measure(reference, capture):
    ref = np.asarray(reference.convert("RGB"), dtype=np.float32)
    actual = np.asarray(capture.convert("RGB"), dtype=np.float32)
    if ref.shape != actual.shape:
        raise ValueError(f"Capture dimensions {actual.shape} differ from {ref.shape}")

    ref_mask = ref.max(axis=2) > 45
    capture_mask = actual.max(axis=2) > 45
    content = maximum_filter(ref_mask | capture_mask, size=7)
    rgb = np.abs(ref - actual).max(axis=2)
    color = (rgb[content] <= 24).mean()
    full_color = (rgb <= 24).mean()

    near_ref = maximum_filter(ref_mask, size=5)
    near_capture = maximum_filter(capture_mask, size=5)
    overlap = (ref_mask & near_capture).sum() + (capture_mask & near_ref).sum()
    position = overlap / (ref_mask.sum() + capture_mask.sum())

    ref = ref.mean(axis=2)
    actual = actual.mean(axis=2)
    ref_mean = gaussian_filter(ref, 1.5)
    actual_mean = gaussian_filter(actual, 1.5)
    ref_var = gaussian_filter(ref * ref, 1.5) - ref_mean**2
    actual_var = gaussian_filter(actual * actual, 1.5) - actual_mean**2
    covariance = gaussian_filter(ref * actual, 1.5) - ref_mean * actual_mean
    ssim = ((2 * ref_mean * actual_mean + 6.5025) * (2 * covariance + 58.5225)) / (
        (ref_mean**2 + actual_mean**2 + 6.5025) * (ref_var + actual_var + 58.5225)
    )
    structure = ssim[content].mean()
    return np.array([color, position, structure, full_color]) * 100


def subpanels(reference, captures, pairs, panel_size):
    values = []
    for filename, x, y, source_crop in pairs:
        width, height = panel_size
        panel = reference.crop((x, y, x + width, y + height))
        capture = Image.open(captures / filename)
        if source_crop:
            capture = capture.crop(source_crop)
        values.append(measure(panel, capture.resize(panel_size, Image.Resampling.LANCZOS)))
    return values


def legacy_baselines(baselines):
    return sorted(path for path in baselines.rglob("*.png")
                  if path.relative_to(baselines).parts[0] != "video")


def select_frame(reference, trace, destination):
    candidates = sorted(trace.glob("*.png"))
    if not candidates:
        return

    def score(path):
        with Image.open(path) as frame:
            scaled = frame.resize(reference.size, Image.Resampling.LANCZOS)
            return measure(reference, scaled)[:3].mean()

    shutil.copyfile(max(candidates, key=score), destination)


def select_phases(baselines, captures):
    traces = captures / "traces"
    for path in legacy_baselines(baselines):
        with Image.open(path) as reference:
            select_frame(reference, traces / path.stem, captures / path.name)

    with Image.open(baselines / "feedback.jpg") as feedback:
        select_frame(feedback.crop((475, 93, 675, 525)), traces / "03-letter-flight",
                     captures / "feedback-letter-flight.png")
        select_frame(feedback.crop((245, 577, 445, 1009)), traces / "05-completion-sparks",
                     captures / "feedback-win-sparks.png")


def compare_all(baselines, captures):
    measurements = {}
    for ref in legacy_baselines(baselines):
        measurements[ref.relative_to(baselines).as_posix()] = measure(
            Image.open(ref), Image.open(captures / ref.name)
        )

    feedback = Image.open(baselines / "feedback.jpg")
    measurements["feedback.jpg"] = np.mean(subpanels(feedback, captures, [
        ("juicy-tap.png", 15, 93, None),
        ("juicy-blocked.png", 245, 93, None),
        ("feedback-letter-flight.png", 475, 93, None),
        ("juicy-combo.png", 15, 577, None),
        ("feedback-win-sparks.png", 245, 577, None),
        ("06-reward.png", 475, 577, None),
    ], (200, 432)), axis=0)

    buttons = Image.open(baselines / "button-feedback.jpg")
    reset = (10, 11, 111, 83)
    proceed = (64, 594, 326, 745)
    reset_states = subpanels(buttons, captures, [
        ("01-board.png", 20, 44, reset),
        ("button-reset-pressed.png", 336, 44, reset),
    ], (101, 72))
    continue_states = subpanels(buttons, captures, [
        ("06-reward.png", 20, 206, proceed),
        ("button-continue-pressed.png", 336, 206, proceed),
    ], (236, 136))
    measurements["button-feedback.jpg"] = np.mean(reset_states + continue_states, axis=0)
    return measurements


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    docs = Path(__file__).resolve().parent
    parser.add_argument("--baselines", type=Path, default=docs / "screenshots")
    parser.add_argument("--captures", type=Path, default=docs / "captures")
    parser.add_argument("--minimum", type=float, default=90, help="Minimum for each metric and image")
    parser.add_argument("--select-phases", action="store_true", help="Select matching frames from recorded traces")
    options = parser.parse_args()
    if options.select_phases:
        select_phases(options.baselines, options.captures)
    failures = []
    print("checkpoint,color,position,structure,full_frame_color,match")
    for name, metrics in compare_all(options.baselines, options.captures).items():
        print(name, *(f"{value:.2f}" for value in metrics), f"{metrics[:3].mean():.2f}", sep=",")
        if metrics.min() < options.minimum:
            failures.append(name)
    if failures:
        parser.exit(1, f"Below {options.minimum:g}%: {', '.join(failures)}\n")
