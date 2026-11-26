# AgriVision Dataset Experiment Log

## Project Information

- **Project:** AgriVision – Tomato Plant Disease Detection and Treatment Recommendation using Deep Learning

## Dataset Source & Acquisition

- **Dataset:** PlantVillage Dataset
- **Repository:** https://github.com/spMohanty/PlantVillage-Dataset
- **Selected Directory:** `raw/color/`
- **Selected Classes:** 10 tomato categories
- **Download Destination:** `data/raw/color/`
- **Download Method:** Git sparse checkout with partial clone
- **Git Objects Received:** 271.37 MiB
- **Download Status:** Download completed successfully
- **Total Downloaded Images:** 18,160

> **Note:** These counts are pre-cleaning counts.

## Class-Wise Image Counts (Pre-Cleaning)

| Class Folder | Image Count |
| --- | ---: |
| `Tomato___Bacterial_spot` | 2,127 |
| `Tomato___Early_blight` | 1,000 |
| `Tomato___Late_blight` | 1,909 |
| `Tomato___Leaf_Mold` | 952 |
| `Tomato___Septoria_leaf_spot` | 1,771 |
| `Tomato___Spider_mites Two-spotted_spider_mite` | 1,676 |
| `Tomato___Target_Spot` | 1,404 |
| `Tomato___Tomato_Yellow_Leaf_Curl_Virus` | 5,357 |
| `Tomato___Tomato_mosaic_virus` | 373 |
| `Tomato___healthy` | 1,591 |
| **Total (10 classes)** | **18,160** |

## Cleaning & Stratified Split (70:15:15, Seed 42)

- **Raw Source (Preserved Untouched):** `data/raw/color/` (`18,160` images)
- **Cleaned Dataset Destination:** `data/processed/` (`train/`, `val/`, `test/` subdirectories across all 10 classes)
- **Preparation Script:** `prepare_dataset.py`
- **Excluded Redundant Duplicates (SHA-256):** `14` (`8` in `Tomato___Late_blight`, `6` in `Tomato___healthy`; 1 canonical copy retained per duplicate pair)
- **Cleaned Unique Images:** `18,146`
- **Split Method:** Stratified per-class split (`70%` train / `15%` val / `15%` test) with `random_seed = 42`
- **Split Manifest:** `data/processed/split_manifest.csv`
- **Excluded Duplicates Log:** `data/processed/excluded_duplicates.csv`
- **Post-Split Verification:**
  - Verified readable images (Pillow): `18,146 / 18,146` (`0` errors)
  - Unique SHA-256 hashes in `data/processed/`: `18,146`
  - Cross-split SHA-256 overlaps: `train/val = 0`, `train/test = 0`, `val/test = 0`

| Class Folder | Raw (Pre-Cleaning) | Excluded Duplicates | Cleaned Total | Train (~70%) | Val (~15%) | Test (~15%) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `Tomato___Bacterial_spot` | 2,127 | 0 | 2,127 | 1,489 | 319 | 319 |
| `Tomato___Early_blight` | 1,000 | 0 | 1,000 | 700 | 150 | 150 |
| `Tomato___Late_blight` | 1,909 | 8 | 1,901 | 1,331 | 285 | 285 |
| `Tomato___Leaf_Mold` | 952 | 0 | 952 | 666 | 143 | 143 |
| `Tomato___Septoria_leaf_spot` | 1,771 | 0 | 1,771 | 1,240 | 266 | 265 |
| `Tomato___Spider_mites Two-spotted_spider_mite` | 1,676 | 0 | 1,676 | 1,173 | 251 | 252 |
| `Tomato___Target_Spot` | 1,404 | 0 | 1,404 | 983 | 211 | 210 |
| `Tomato___Tomato_Yellow_Leaf_Curl_Virus` | 5,357 | 0 | 5,357 | 3,750 | 804 | 803 |
| `Tomato___Tomato_mosaic_virus` | 373 | 0 | 373 | 261 | 56 | 56 |
| `Tomato___healthy` | 1,591 | 6 | 1,585 | 1,110 | 238 | 237 |
| **Total (10 classes)** | **18,160** | **14** | **18,146** | **12,703** | **2,723** | **2,720** |

## Experiment Status

- **Dataset Verification & Cleaning Report:** Completed (`research/dataset_cleaning_report.md`)
- **Train / Validation / Test Split:** Completed (`data/processed/`, 70:15:15, seed `42`)
- **Model Training & Evaluation Results:** Pending
