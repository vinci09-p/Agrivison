"""Download the 10 PlantVillage tomato disease classes using Git sparse checkout."""

import os
from pathlib import Path
import shutil
import stat
import subprocess
import sys

REPO_URL = "https://github.com/spMohanty/PlantVillage-Dataset.git"
REPO_SUBDIR = Path("raw") / "color"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}

TOMATO_CLASSES = [
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite",
    "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___healthy",
]


def _handle_remove_readonly(func, path: str, _exc_info) -> None:
    """Clear read-only attributes on Windows (common in .git objects) and retry."""
    os.chmod(path, stat.S_IWRITE)
    func(path)


def remove_tree(path: Path) -> None:
    """Safely remove a directory tree, including read-only .git files on Windows."""
    if not path.exists():
        return
    if sys.version_info >= (3, 12):
        shutil.rmtree(
            path,
            onexc=lambda func, p, exc: _handle_remove_readonly(func, p, exc),
        )
    else:
        shutil.rmtree(path, onerror=_handle_remove_readonly)


def run_git(args: list[str], cwd: Path | None = None, step_label: str = "") -> None:
    """Run a Git command while streaming progress to the terminal."""
    if step_label:
        print(f"\n==> {step_label}")
    cmd = ["git", *args]
    try:
        subprocess.run(cmd, cwd=cwd, check=True)
    except FileNotFoundError as exc:
        raise RuntimeError(
            "Git executable not found. Ensure Git is installed and available on PATH."
        ) from exc
    except subprocess.CalledProcessError as exc:
        raise RuntimeError(
            f"Git command failed (exit code {exc.returncode}): {' '.join(cmd)}. "
            "Check your internet connection and try again."
        ) from exc


def count_images_in_folder(folder: Path) -> int:
    """Count .jpg, .jpeg, and .png files directly inside a class folder."""
    if not folder.is_dir():
        return 0
    return sum(
        1
        for entry in folder.iterdir()
        if entry.is_file() and entry.suffix.lower() in IMAGE_EXTENSIONS
    )


def download_tomato_classes(project_root: Path) -> dict[str, int]:
    """Sparse-clone the 10 tomato folders and place them into data/raw/color/."""
    if not shutil.which("git"):
        raise RuntimeError(
            "Git is not installed or not found on PATH. Please install Git first."
        )

    data_root = project_root / "data"
    target_color_dir = data_root / "raw" / "color"
    temp_clone_dir = data_root / "_pv_sparse_tmp"

    data_root.mkdir(parents=True, exist_ok=True)
    target_color_dir.mkdir(parents=True, exist_ok=True)

    # Clean up any leftover temporary directory from a previous interrupted run.
    remove_tree(temp_clone_dir)

    sparse_paths = [f"raw/color/{class_name}" for class_name in TOMATO_CLASSES]

    try:
        run_git(
            [
                "-c",
                "core.longpaths=true",
                "clone",
                "--filter=blob:none",
                "--no-checkout",
                "--depth=1",
                "--progress",
                REPO_URL,
                str(temp_clone_dir),
            ],
            step_label="Cloning repository metadata (partial clone, --filter=blob:none)...",
        )

        run_git(
            ["sparse-checkout", "init", "--cone"],
            cwd=temp_clone_dir,
            step_label="Initializing sparse checkout (cone mode)...",
        )

        run_git(
            ["sparse-checkout", "set", *sparse_paths],
            cwd=temp_clone_dir,
            step_label=f"Selecting {len(TOMATO_CLASSES)} tomato disease folders...",
        )

        run_git(
            ["-c", "core.longpaths=true", "checkout", "--progress"],
            cwd=temp_clone_dir,
            step_label="Downloading tomato dataset images...",
        )

        cloned_color_dir = temp_clone_dir / REPO_SUBDIR
        if not cloned_color_dir.is_dir():
            raise RuntimeError(
                f"Expected directory '{cloned_color_dir}' was not found after checkout."
            )

        print("\n==> Moving downloaded folders to data/raw/color/...")
        counts: dict[str, int] = {}
        total_classes = len(TOMATO_CLASSES)

        for idx, class_name in enumerate(TOMATO_CLASSES, start=1):
            src_folder = cloned_color_dir / class_name
            if not src_folder.is_dir():
                raise RuntimeError(
                    f"Missing expected class folder after checkout: {class_name}"
                )

            dest_folder = target_color_dir / class_name
            if dest_folder.exists():
                remove_tree(dest_folder)

            shutil.move(str(src_folder), str(dest_folder))
            image_count = count_images_in_folder(dest_folder)
            counts[class_name] = image_count
            print(f"[{idx}/{total_classes}] Saved {class_name} ({image_count:,} images)")

        return counts
    finally:
        remove_tree(temp_clone_dir)


def print_summary(counts: dict[str, int]) -> None:
    """Print a summary table of downloaded images per tomato class and total."""
    total_images = sum(counts.values())
    col_class = "Tomato Class Folder"
    col_count = "Downloaded Images"
    class_width = max(len(col_class), *(len(name) for name in counts))
    count_width = max(len(col_count), len(f"{total_images:,}"))

    separator = f"+-{'-' * class_width}-+-{'-' * count_width}-+"
    print("\nDownload Summary:")
    print(separator)
    print(f"| {col_class:<{class_width}} | {col_count:>{count_width}} |")
    print(separator)

    for class_name in TOMATO_CLASSES:
        print(f"| {class_name:<{class_width}} | {counts[class_name]:>{count_width},} |")

    print(separator)
    print(f"Destination directory : data/raw/color/")
    print(f"Total tomato classes  : {len(counts)}")
    print(f"Total tomato images   : {total_images:,}")


def main() -> int:
    """Run the PlantVillage tomato dataset sparse downloader."""
    project_root = Path(__file__).resolve().parent
    try:
        counts = download_tomato_classes(project_root)
    except KeyboardInterrupt:
        print("\nDownload canceled by user.", file=sys.stderr)
        return 130
    except (RuntimeError, OSError) as exc:
        print(f"\nError: {exc}", file=sys.stderr)
        return 1

    print_summary(counts)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
