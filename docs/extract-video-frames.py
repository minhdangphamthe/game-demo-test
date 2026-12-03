"""Extract the selected Athena video checkpoints at their original size."""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path


VIDEOS = {
    "01-basic-gameplay": (
        "BasicGameplay.mov", "1AT4f3uWmu-XNTgbGOo4lvHLHDtvFpNrD",
        (0, 2.10, 3, 3.70, 4.40, 4.95, 5.65, 6.60, 7.18, 7.39, 7.66, 8.40,
         9.03, 10.57, 11.69, 12.84, 13.82, 16.50, 17.25, 18.10, 18.35, 19,
         19.64, 20.73, 22.80, 24, 26.10, 26.55, 27, 28.30, 31.35, 33.11, 35.10, 36.10, 37.10)
    ),
    "02-dynamic-grid-freeze": (
        "Challenge1.mov", "1gaAVXuTbeWUgs5AkcLNt5QOZnHYF2ZdS",
        (0, 1.30, 2.18, 3, 4.55, 5.23, 5.86, 6.35, 6.68, 7.15, 7.58, 7.89,
         8.34, 8.67, 9.11, 9.42, 9.62, 9.77, 10.03, 10.35, 11.65, 12.13, 12.63,
         13.04, 13.58, 14.33, 14.93, 15.30, 15.65, 16.02, 16.26, 16.65, 17.35, 18.30, 18.85)
    ),
    "03-connected-blocks": (
        "Challenge2.mov", "12XdY2oEmwQn6r_JF1wEqfl7gtq8eCvw2",
        (0, 2.54, 4.30, 4.83, 5.20, 5.77, 6.40, 7.10, 7.82, 8.21, 8.58, 9.45,
         10.68, 11.12, 11.85, 12.43, 13.05, 13.36, 13.73, 14.18, 14.55, 15.24,
         16.05, 16.94, 17.62, 19.34, 20.35, 21.68, 22.63, 23.75, 25.14, 26.42, 28.85, 30.53, 32.30)
    ),
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def extract(movie, source_id, timestamps, output):
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_frames", "-show_streams",
        "-show_entries", "frame=best_effort_timestamp_time:stream=width,height",
        "-of", "json", str(movie),
    ]))
    pts = [float(frame["best_effort_timestamp_time"]) for frame in info["frames"]]
    indexes = [min(range(len(pts)), key=lambda index: abs(pts[index] - time)) for time in timestamps]
    if len(set(indexes)) != len(timestamps):
        raise ValueError(f"{movie.name} has overlapping checkpoint timestamps")

    output.mkdir(parents=True, exist_ok=True)
    expression = "+".join(f"eq(n\\,{index})" for index in indexes)
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(movie), "-vf", f"select={expression}",
        "-fps_mode", "vfr", "-map_metadata", "-1", str(output / "frame-%02d.png"),
    ], check=True)
    frames = [
        {
            "file": f"frame-{position:02d}.png",
            "frameNumber": index + 1,
            "ptsSeconds": pts[index],
            "sha256": digest(output / f"frame-{position:02d}.png"),
        }
        for position, index in enumerate(indexes, 1)
    ]
    manifest = {
        "source": f"https://drive.google.com/file/d/{source_id}/view",
        "video": movie.name,
        "sha256": digest(movie),
        "width": info["streams"][0]["width"],
        "height": info["streams"][0]["height"],
        "decodedFrames": len(pts),
        "frames": frames,
    }
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"{movie.name}: {len(frames)} frames in {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("demo", choices=VIDEOS)
    parser.add_argument("video_directory", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    name, drive_id, times = VIDEOS[args.demo]
    extract(args.video_directory / name, drive_id, times, args.output)
