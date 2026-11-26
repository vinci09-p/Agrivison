"""Prepare the deduplicated, stratified AgriVision tomato dataset in data/processed/."""

import csv
from dataclasses import dataclass
import hashlib
from pathlib import Path
import random
import shutil
import sys

from PIL import Image, UnidentifiedImageError

RAW_DATASET_DIR = Path("data") / "raw" / "color"
PROCESSED_DATASET_DIR = Path("data") / "processed"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
HASH_CHUNK_SIZE = 65536
RANDOM_SEED = 42
TRAIN_RATIO = 0.70
VAL_RATIO = 0.15
EXPECTED_RAW_TOTAL = 18160
EXPECTED_EXCLUDED_DUPLICATES = 14
EXPECTED_CLEANED_TOTAL = 18146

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

SPLITS = ("train", "val", "test")


@dataclass(frozen=True)
class ImageRecord:
    """Metadata for a single verified image file."""

    class_name: str
    source_path: Path
    sha256: str


@dataclass(frozen=True)
class DuplicateRecord:
    """Metadata for a redundant duplicate copy excluded during cleaning."""

    class_name: str
    excluded_path: Path
    kept_path: Path
    sha256: str


def compute_sha256(file_path: Path) -> str:
    """Compute the SHA-256 hex digest of a file in read-only mode."""
    digest = hashlib.sha256()
    with file_path.open("rb") as handle:
        while chunk := handle.read(HASH_CHUNK_SIZE):
            digest.update(chunk)
    return digest.hexdigest()


def verify_image_file(file_path: Path) -> None:
    """Verify and decode an image with Pillow without modifying it."""
    with Image.open(file_path) as img:
        img.verify()
    with Image.open(file_path) as img:
        img.load()


def collect_unique_images(
    raw_root: Path,
) -> tuple[dict[str, list[ImageRecord]], list[DuplicateRecord], int]:
    """Scan data/raw/color/ read-only and deduplicate exact SHA-256 copies."""
    if not raw_root.is_dir():
        raise FileNotFoundError(f"Raw dataset directory not found: {raw_root}")

    missing_classes = [c for c in TOMATO_CLASSES if not (raw_root / c).is_dir()]
    if missing_classes:
        raise FileNotFoundError(
            "Missing raw tomato class folder(s): " + ", ".join(missing_classes)
        )

    seen_hashes: dict[str, Path] = {}
    unique_by_class: dict[str, list[ImageRecord]] = {c: [] for c in TOMATO_CLASSES}
    excluded_duplicates: list[DuplicateRecord] = []
    raw_total = 0

    for class_name in TOMATO_CLASSES:
        class_dir = raw_root / class_name
        image_paths = sorted(
            (
                p
                for p in class_dir.iterdir()
                if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
            ),
            key=lambda p: p.name,
        )

        for img_path in image_paths:
            raw_total += 1
            file_hash = compute_sha256(img_path)
            if file_hash in seen_hashes:
                excluded_duplicates.append(
                    DuplicateRecord(
                        class_name=class_name,
                        excluded_path=img_path,
                        kept_path=seen_hashes[file_hash],
                        sha256=file_hash,
                    )
                )
                continue

            seen_hashes[file_hash] = img_path
            unique_by_class[class_name].append(
                ImageRecord(
                    class_name=class_name,
                    source_path=img_path,
                    sha256=file_hash,
                )
            )

    return unique_by_class, excluded_duplicates, raw_total


def split_class_records(
    records: list[ImageRecord], rng: random.Random
) -> dict[str, list[ImageRecord]]:
    """Deterministically shuffle and split one class into 70:15:15 train/val/test."""
    shuffled = list(records)
    rng.shuffle(shuffled)

    total = len(shuffled)
    n_train = round(total * TRAIN_RATIO)
    n_val = round(total * VAL_RATIO)
    n_test = total - n_train - n_val

    if n_train <= 0 or n_val <= 0 or n_test <= 0:
        raise ValueError(
            f"Invalid split counts for class size {total}: "
            f"train={n_train}, val={n_val}, test={n_test}"
        )

    return {
        "train": shuffled[:n_train],
        "val": shuffled[n_train : n_train + n_val],
        "test": shuffled[n_train + n_val :],
    }


def prepare_processed_dataset(project_root: Path) -> None:
    """Copy deduplicated images into stratified train/val/test folders and verify."""
    raw_root = project_root / RAW_DATASET_DIR
    processed_root = project_root / PROCESSED_DATASET_DIR

    unique_by_class, excluded_duplicates, raw_total = collect_unique_images(raw_root)
    cleaned_total = sum(len(v) for v in unique_by_class.values())

    if raw_total != EXPECTED_RAW_TOTAL:
        raise RuntimeError(
            f"Expected {EXPECTED_RAW_TOTAL} raw images, found {raw_total}."
        )
    if len(excluded_duplicates) != EXPECTED_EXCLUDED_DUPLICATES:
        raise RuntimeError(
            f"Expected {EXPECTED_EXCLUDED_DUPLICATES} excluded duplicates, "
            f"found {len(excluded_duplicates)}."
        )
    if cleaned_total != EXPECTED_CLEANED_TOTAL:
        raise RuntimeError(
            f"Expected {EXPECTED_CLEANED_TOTAL} unique cleaned images, found {cleaned_total}."
        )

    # Reset only data/processed/ if regenerating; never touch data/raw/color/.
    for split_name in SPLITS:
        split_dir = processed_root / split_name
        if split_dir.exists():
            shutil.rmtree(split_dir)
        for class_name in TOMATO_CLASSES:
            (split_dir / class_name).mkdir(parents=True, exist_ok=True)

    processed_root.mkdir(parents=True, exist_ok=True)
    rng = random.Random(RANDOM_SEED)

    manifest_rows: list[dict[str, str]] = []
    split_counts: dict[str, dict[str, int]] = {c: {} for c in TOMATO_CLASSES}

    for class_name in TOMATO_CLASSES:
        class_splits = split_class_records(unique_by_class[class_name], rng)
        for split_name in SPLITS:
            items = class_splits[split_name]
            split_counts[class_name][split_name] = len(items)
            for rec in items:
                dest_path = processed_root / split_name / class_name / rec.source_path.name
                shutil.copy2(rec.source_path, dest_path)
                manifest_rows.append(
                    {
                        "split": split_name,
                        "class_name": class_name,
                        "filename": rec.source_path.name,
                        "sha256": rec.sha256,
                        "source_path": rec.source_path.relative_to(project_root).as_posix(),
                        "dest_path": dest_path.relative_to(project_root).as_posix(),
                    }
                )

    manifest_path = processed_root / "split_manifest.csv"
    with manifest_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=[
                "split",
                "class_name",
                "filename",
                "sha256",
                "source_path",
                "dest_path",
            ],
        )
        writer.writeheader()
        writer.writerows(manifest_rows)

    excluded_path = processed_root / "excluded_duplicates.csv"
    with excluded_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=["class_name", "excluded_path", "kept_path", "sha256"],
        )
        writer.writeheader()
        for dup in excluded_duplicates:
            writer.writerow(
                {
                    "class_name": dup.class_name,
                    "excluded_path": dup.excluded_path.relative_to(project_root).as_posix(),
                    "kept_path": dup.kept_path.relative_to(project_root).as_posix(),
                    "sha256": dup.sha256,
                }
            )

    # Post-creation verification on data/processed/
    verified_total = 0
    verification_errors: list[str] = []
    split_hashes: dict[str, set[str]] = {s: set() for s in SPLITS}
    all_processed_hashes: set[str] = set()

    for split_name in SPLITS:
        for class_name in TOMATO_CLASSES:
            folder = processed_root / split_name / class_name
            files = sorted(
                (
                    p
                    for p in folder.iterdir()
                    if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
                ),
                key=lambda p: p.name,
            )
            if len(files) != split_counts[class_name][split_name]:
                verification_errors.append(
                    f"Count mismatch in {split_name}/{class_name}: "
                    f"expected {split_counts[class_name][split_name]}, found {len(files)}"
                )
            for file_path in files:
                try:
                    verify_image_file(file_path)
                    digest = compute_sha256(file_path)
                except (UnidentifiedImageError, OSError, ValueError, SyntaxError, EOFError) as exc:
                    verification_errors.append(f"{file_path}: {type(exc).__name__}: {exc}")
                    continue

                if digest in all_processed_hashes:
                    verification_errors.append(
                        f"Duplicate SHA-256 found inside processed dataset: {file_path} ({digest})"
                    )
                all_processed_hashes.add(digest)
                split_hashes[split_name].add(digest)
                verified_total += 1

    # Confirm zero overlap across any two splits.
    overlap_train_val = split_hashes["train"] & split_hashes["val"]
    overlap_train_test = split_hashes["train"] & split_hashes["test"]
    overlap_val_test = split_hashes["val"] & split_hashes["test"]
    if overlap_train_val or overlap_train_test or overlap_val_test:
        verification_errors.append(
            "Cross-split duplicate hashes detected: "
            f"train&val={len(overlap_train_val)}, "
            f"train&test={len(overlap_train_test)}, "
            f"val&test={len(overlap_val_test)}"
        )

    # Confirm raw dataset remains untouched.
    raw_after_count = sum(
        1
        for c in TOMATO_CLASSES
        for p in (raw_root / c).iterdir()
        if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
    )
    if raw_after_count != EXPECTED_RAW_TOTAL:
        verification_errors.append(
            f"Raw dataset count changed! Expected {EXPECTED_RAW_TOTAL}, found {raw_after_count}"
        )

    if verified_total != cleaned_total:
        verification_errors.append(
            f"Verified split total ({verified_total}) != cleaned total ({cleaned_total})"
        )

    # Print class-wise report.
    col_class = "Tomato Class"
    class_w = max(len(col_class), *(len(c) for c in TOMATO_CLASSES))
    num_w = 8
    sep = (
        f"+-{'-' * class_w}-+-{'-' * num_w}-+-{'-' * num_w}-"
        f"+-{'-' * num_w}-+-{'-' * num_w}-+"
    )
    print("\n=== Stratified Split Report (70:15:15, seed=42) ===")
    print(sep)
    print(
        f"| {col_class:<{class_w}} | {'Cleaned':>{num_w}} | {'Train':>{num_w}} | "
        f"{'Val':>{num_w}} | {'Test':>{num_w}} |"
    )
    print(sep)

    tot_clean = tot_train = tot_val = tot_test = 0
    for class_name in TOMATO_CLASSES:
        c_train = split_counts[class_name]["train"]
        c_val = split_counts[class_name]["val"]
        c_test = split_counts[class_name]["test"]
        c_clean = c_train + c_val + c_test
        tot_clean += c_clean
        tot_train += c_train
        tot_val += c_val
        tot_test += c_test
        print(
            f"| {class_name:<{class_w}} | {c_clean:>{num_w},} | {c_train:>{num_w},} | "
            f"{c_val:>{num_w},} | {c_test:>{num_w},} |"
        )
    print(sep)
    print(
        f"| {'TOTAL (10 classes)':<{class_w}} | {tot_clean:>{num_w},} | {tot_train:>{num_w},} | "
        f"{tot_val:>{num_w},} | {tot_test:>{num_w},} |"
    )
    print(sep)

    print(f"\nRaw images (untouched)   : {raw_after_count:,}")
    print(f"Excluded duplicates      : {len(excluded_duplicates):,}")
    print(f"Cleaned unique images    : {cleaned_total:,}")
    print(f"Verified processed images: {verified_total:,}")
    print(f"Unique processed hashes  : {len(all_processed_hashes):,}")
    print(
        "Cross-split overlaps     : "
        f"train/val={len(overlap_train_val)}, train/test={len(overlap_train_test)}, val/test={len(overlap_val_test)}"
    )
    print(f"Split manifest saved     : {manifest_path.relative_to(project_root).as_posix()}")
    print(f"Excluded list saved      : {excluded_path.relative_to(project_root).as_posix()}")
    print(f"Verification errors      : {len(verification_errors)}")

    if verification_errors:
        print("\nErrors detected:", file=sys.stderr)
        for err in verification_errors:
            print(f"  - {err}", file=sys.stderr)
        raise RuntimeError("Dataset verification failed after splitting.")


def main() -> int:
    """Run dataset cleaning, stratified splitting, and verification."""
    project_root = Path(__file__).resolve().parent
    try:
        prepare_processed_dataset(project_root)
    except (FileNotFoundError, RuntimeError, ValueError, OSError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
