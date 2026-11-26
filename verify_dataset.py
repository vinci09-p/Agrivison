"""Verify integrity, dimensions, formats, and duplicates in the AgriVision tomato dataset."""

from collections import Counter, defaultdict
from dataclasses import dataclass, field
import hashlib
from pathlib import Path
import statistics
import sys

from PIL import Image, UnidentifiedImageError

DATASET_DIR = Path("data") / "raw" / "color"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
HASH_CHUNK_SIZE = 65536
MAX_DUPLICATE_GROUPS_TO_PRINT = 50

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


@dataclass
class ClassStats:
    """Verification statistics for a single tomato class folder."""

    name: str
    total_images: int = 0
    valid_images: int = 0
    corrupted_images: list[tuple[Path, str]] = field(default_factory=list)
    duplicate_images: int = 0
    formats: Counter[str] = field(default_factory=Counter)
    dimensions: Counter[tuple[int, int]] = field(default_factory=Counter)


def compute_sha256(file_path: Path) -> str:
    """Compute the SHA-256 hex digest of a file without modifying it."""
    digest = hashlib.sha256()
    with file_path.open("rb") as handle:
        while chunk := handle.read(HASH_CHUNK_SIZE):
            digest.update(chunk)
    return digest.hexdigest()


def verify_image(file_path: Path) -> tuple[bool, int | None, int | None, str | None, str | None]:
    """Open, verify, and decode an image with Pillow in read-only mode."""
    try:
        with Image.open(file_path) as img:
            img.verify()

        # Reopen because Pillow invalidates the image object after verify().
        with Image.open(file_path) as img:
            img_format = img.format or "UNKNOWN"
            width, height = img.size
            img.load()

        return True, width, height, img_format, None
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, EOFError) as exc:
        return False, None, None, None, f"{type(exc).__name__}: {exc}"


def scan_dataset(dataset_root: Path) -> dict[str, object]:
    """Scan all 10 tomato class folders and collect integrity and metadata statistics."""
    if not dataset_root.exists():
        raise FileNotFoundError(
            f"Dataset directory not found: {dataset_root}. "
            "Run download_dataset.py before verifying."
        )
    if not dataset_root.is_dir():
        raise NotADirectoryError(f"Expected a directory at {dataset_root}.")

    missing_folders = [
        name for name in TOMATO_CLASSES if not (dataset_root / name).is_dir()
    ]
    if missing_folders:
        raise FileNotFoundError(
            "Missing expected tomato class folder(s): " + ", ".join(missing_folders)
        )

    class_stats: dict[str, ClassStats] = {}
    hash_locations: dict[str, list[tuple[str, Path]]] = defaultdict(list)
    hash_errors: list[tuple[Path, str]] = []

    all_widths: list[int] = []
    all_heights: list[int] = []
    global_dimensions: Counter[tuple[int, int]] = Counter()
    global_formats: Counter[str] = Counter()

    for class_name in TOMATO_CLASSES:
        folder = dataset_root / class_name
        stats = ClassStats(name=class_name)

        try:
            image_paths = sorted(
                (
                    entry
                    for entry in folder.iterdir()
                    if entry.is_file() and entry.suffix.lower() in IMAGE_EXTENSIONS
                ),
                key=lambda p: p.name,
            )
        except OSError as exc:
            raise RuntimeError(f"Failed to list files in {folder}: {exc}") from exc

        for image_path in image_paths:
            stats.total_images += 1

            try:
                file_hash = compute_sha256(image_path)
                hash_locations[file_hash].append((class_name, image_path))
            except OSError as exc:
                hash_errors.append((image_path, f"{type(exc).__name__}: {exc}"))

            is_valid, width, height, img_format, error_msg = verify_image(image_path)
            if is_valid and width is not None and height is not None and img_format:
                stats.valid_images += 1
                stats.formats[img_format] += 1
                stats.dimensions[(width, height)] += 1
                global_formats[img_format] += 1
                global_dimensions[(width, height)] += 1
                all_widths.append(width)
                all_heights.append(height)
            else:
                stats.corrupted_images.append(
                    (image_path, error_msg or "Unknown image verification error")
                )

        class_stats[class_name] = stats

    duplicate_groups = {
        digest: locs for digest, locs in hash_locations.items() if len(locs) > 1
    }

    for locs in duplicate_groups.values():
        for class_name, _ in locs:
            class_stats[class_name].duplicate_images += 1

    return {
        "class_stats": class_stats,
        "hash_locations": hash_locations,
        "duplicate_groups": duplicate_groups,
        "hash_errors": hash_errors,
        "all_widths": all_widths,
        "all_heights": all_heights,
        "global_dimensions": global_dimensions,
        "global_formats": global_formats,
    }


def print_report(results: dict[str, object], project_root: Path) -> None:
    """Print class-wise summary, corrupted files, dimension/format stats, and duplicates."""
    class_stats: dict[str, ClassStats] = results["class_stats"]  # type: ignore[assignment]
    hash_locations: dict[str, list[tuple[str, Path]]] = results["hash_locations"]  # type: ignore[assignment]
    duplicate_groups: dict[str, list[tuple[str, Path]]] = results["duplicate_groups"]  # type: ignore[assignment]
    hash_errors: list[tuple[Path, str]] = results["hash_errors"]  # type: ignore[assignment]
    all_widths: list[int] = results["all_widths"]  # type: ignore[assignment]
    all_heights: list[int] = results["all_heights"]  # type: ignore[assignment]
    global_dimensions: Counter[tuple[int, int]] = results["global_dimensions"]  # type: ignore[assignment]
    global_formats: Counter[str] = results["global_formats"]  # type: ignore[assignment]

    total_images = sum(s.total_images for s in class_stats.values())
    total_valid = sum(s.valid_images for s in class_stats.values())
    total_corrupted = sum(len(s.corrupted_images) for s in class_stats.values())
    total_dup_involved = sum(s.duplicate_images for s in class_stats.values())
    total_redundant_copies = sum(len(locs) - 1 for locs in duplicate_groups.values())

    # 1. Class-wise Summary Table
    col_class = "Tomato Class Folder"
    col_total = "Total"
    col_valid = "Valid"
    col_corrupt = "Corrupted"
    col_dups = "Duplicates*"
    class_width = max(len(col_class), *(len(name) for name in TOMATO_CLASSES))
    num_width = max(9, len(f"{total_images:,}"))

    sep = (
        f"+-{'-' * class_width}-+-{'-' * num_width}-+-{'-' * num_width}-"
        f"+-{'-' * num_width}-+-{'-' * num_width}-+"
    )
    print("\n=== Class-Wise Dataset Verification Summary ===")
    print(sep)
    print(
        f"| {col_class:<{class_width}} | {col_total:>{num_width}} | "
        f"{col_valid:>{num_width}} | {col_corrupt:>{num_width}} | {col_dups:>{num_width}} |"
    )
    print(sep)
    for class_name in TOMATO_CLASSES:
        s = class_stats[class_name]
        print(
            f"| {s.name:<{class_width}} | {s.total_images:>{num_width},} | "
            f"{s.valid_images:>{num_width},} | {len(s.corrupted_images):>{num_width},} | "
            f"{s.duplicate_images:>{num_width},} |"
        )
    print(sep)
    print(
        f"| {'TOTAL (10 classes)':<{class_width}} | {total_images:>{num_width},} | "
        f"{total_valid:>{num_width},} | {total_corrupted:>{num_width},} | "
        f"{total_dup_involved:>{num_width},} |"
    )
    print(sep)
    print(
        "*Duplicates column = images in that class sharing a SHA-256 hash with at least one other image "
        "(within-class or cross-class)."
    )

    # 2. Corrupted / Unreadable Images
    print("\n=== Corrupted or Unreadable Images ===")
    corrupted_entries = [
        (class_name, path, reason)
        for class_name in TOMATO_CLASSES
        for path, reason in class_stats[class_name].corrupted_images
    ]
    if not corrupted_entries and not hash_errors:
        print("None found. All scanned images opened and decoded cleanly.")
    else:
        for _, path, reason in corrupted_entries:
            rel_path = path.relative_to(project_root) if path.is_relative_to(project_root) else path
            print(f"- {rel_path} -> {reason}")
        for path, reason in hash_errors:
            rel_path = path.relative_to(project_root) if path.is_relative_to(project_root) else path
            print(f"- {rel_path} (hash read error) -> {reason}")

    # 3. Image Dimension Statistics
    print("\n=== Image Dimension Statistics (Valid Images) ===")
    if all_widths and all_heights:
        print(
            f"Width  (px): min={min(all_widths)}, max={max(all_widths)}, "
            f"mean={statistics.mean(all_widths):.2f}, median={statistics.median(all_widths):.1f}"
        )
        print(
            f"Height (px): min={min(all_heights)}, max={max(all_heights)}, "
            f"mean={statistics.mean(all_heights):.2f}, median={statistics.median(all_heights):.1f}"
        )
        print(f"Unique (Width x Height) resolutions ({len(global_dimensions)}):")
        for (w, h), count in global_dimensions.most_common(15):
            pct = (count / total_valid) * 100
            print(f"  - {w} x {h}: {count:,} ({pct:.2f}%)")
        if len(global_dimensions) > 15:
            print(f"  ... and {len(global_dimensions) - 15} more unique resolution(s).")
    else:
        print("No valid images available for dimension statistics.")

    # 4. File Format Distribution
    print("\n=== Image Format Distribution (Pillow) ===")
    if global_formats:
        for fmt, count in global_formats.most_common():
            pct = (count / total_valid) * 100
            print(f"  - {fmt}: {count:,} ({pct:.2f}%)")
    else:
        print("No valid images available for format distribution.")

    # 5. Exact Duplicate Check (SHA-256)
    print("\n=== Exact Duplicate Check (SHA-256) ===")
    total_hashed = sum(len(locs) for locs in hash_locations.values())
    within_class_groups = 0
    cross_class_groups = 0
    for locs in duplicate_groups.values():
        distinct_classes = {cls for cls, _ in locs}
        if len(distinct_classes) == 1:
            within_class_groups += 1
        else:
            cross_class_groups += 1

    print(f"Total hashed images      : {total_hashed:,}")
    print(f"Unique SHA-256 hashes    : {len(hash_locations):,}")
    print(f"Duplicate hash groups    : {len(duplicate_groups):,}")
    print(f"  - Within same class    : {within_class_groups:,}")
    print(f"  - Across classes       : {cross_class_groups:,}")
    print(f"Redundant duplicate files: {total_redundant_copies:,}")

    if duplicate_groups:
        print(
            f"\nDuplicate groups (showing up to {MAX_DUPLICATE_GROUPS_TO_PRINT}):"
        )
        sorted_groups = sorted(
            duplicate_groups.items(), key=lambda item: len(item[1]), reverse=True
        )
        for idx, (digest, locs) in enumerate(
            sorted_groups[:MAX_DUPLICATE_GROUPS_TO_PRINT], start=1
        ):
            print(f"  {idx}. SHA-256 {digest[:12]}... ({len(locs)} files):")
            for _, path in locs:
                rel_path = path.relative_to(project_root) if path.is_relative_to(project_root) else path
                print(f"     - {rel_path}")
        if len(sorted_groups) > MAX_DUPLICATE_GROUPS_TO_PRINT:
            remaining = len(sorted_groups) - MAX_DUPLICATE_GROUPS_TO_PRINT
            print(f"  ... and {remaining} more duplicate group(s).")


def main() -> int:
    """Run the read-only dataset verification script."""
    project_root = Path(__file__).resolve().parent
    dataset_root = project_root / DATASET_DIR

    try:
        results = scan_dataset(dataset_root)
    except (FileNotFoundError, NotADirectoryError, RuntimeError, OSError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print_report(results, project_root)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
