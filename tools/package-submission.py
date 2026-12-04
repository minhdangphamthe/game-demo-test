"""Pack the committed submission guide and the three standalone projects."""

import argparse
import io
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
PROJECTS = {
    "01-basic-gameplay": "demo/01-basic-gameplay",
    "02-dynamic-freeze": "demo/02-dynamic-grid-freeze",
    "03-connected-blocks": "demo/03-connected-blocks",
}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def package(output):
    main = git("rev-parse", "HEAD").decode().strip()
    revisions = [f"main {main}"]
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as bundle:
        bundle.writestr("README.txt", git("show", f"{main}:README.txt"))
        bundle.writestr("SUBMISSION.md", git("show", f"{main}:docs/submission.md"))
        bundle.writestr("WIN-VFX-ART.md", git("show", f"{main}:docs/win-vfx-art.md"))
        for folder, branch in PROJECTS.items():
            revision = git("rev-parse", f"refs/heads/{branch}").decode().strip()
            revisions.append(f"{folder} {revision}")
            archive = git("archive", "--format=zip", revision)
            with ZipFile(io.BytesIO(archive)) as project:
                for name in project.namelist():
                    if not name.endswith("/"):
                        bundle.writestr(f"{folder}/{name}", project.read(name))
        bundle.writestr("SOURCE-REVISIONS.txt", "\n".join(revisions) + "\n")
    with ZipFile(output) as bundle:
        bad_file = bundle.testzip()
        if bad_file:
            raise ValueError(f"Invalid ZIP member: {bad_file}")
    print(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    package(parser.parse_args().output.resolve())
