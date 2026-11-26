# AgriVision Dataset Verification & Cleaning Report

## Overview

- **Project:** AgriVision – Tomato Plant Disease Detection and Treatment Recommendation using Deep Learning
- **Raw Dataset Location:** `data/raw/color/` (preserved unmodified)
- **Verification Script:** `verify_dataset.py` (read-only Pillow integrity + SHA-256 duplicate scan)
- **Pre-Cleaning Log Reference:** `research/dataset_experiment_log.md`
- **Action Taken:** Verification only — **no original dataset images were modified, resized, moved, or deleted**, and **no train/validation/test split has been performed yet**.

---

## Executive Summary

| Metric | Count | Notes |
| --- | ---: | --- |
| **Downloaded Images (Raw)** | 18,160 | Matches pre-cleaning count in `dataset_experiment_log.md` |
| **Valid Images (Pillow Verified)** | 18,160 | 100.00% opened, verified, and decoded cleanly |
| **Corrupted / Unreadable Images** | 0 | No corrupted or unreadable files found |
| **Duplicate-Involved Files** | 28 | 14 exact SHA-256 pairs (2 files per group) |
| **Redundant Duplicate Copies** | 14 | Excess copies (`28 - 14`) if 1 copy per group is retained |
| **Usable Images (Unique & Valid)** | 18,146 | Exact unique SHA-256 hashes (`18,160 - 14`) |

- **Dimensions:** `256 x 256` pixels across all `18,160` valid images (`min=256`, `max=256`, `mean=256.00`, `median=256.0` for both width and height).
- **File Format:** `JPEG` across all `18,160` valid images (`100.00%`).
- **Duplicate Scope:** All `14` duplicate groups occur **within the same class** (`8` groups in `Tomato___Late_blight`, `6` groups in `Tomato___healthy`); **`0` cross-class duplicates** were found.

---

## Class-Wise Counts: Downloaded vs. Valid vs. Corrupted vs. Duplicate vs. Usable

| Class Folder | Downloaded | Valid | Corrupted | Duplicate-Involved Files | Redundant Copies | Usable (Unique Valid) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `Tomato___Bacterial_spot` | 2,127 | 2,127 | 0 | 0 | 0 | 2,127 |
| `Tomato___Early_blight` | 1,000 | 1,000 | 0 | 0 | 0 | 1,000 |
| `Tomato___Late_blight` | 1,909 | 1,909 | 0 | 16 | 8 | 1,901 |
| `Tomato___Leaf_Mold` | 952 | 952 | 0 | 0 | 0 | 952 |
| `Tomato___Septoria_leaf_spot` | 1,771 | 1,771 | 0 | 0 | 0 | 1,771 |
| `Tomato___Spider_mites Two-spotted_spider_mite` | 1,676 | 1,676 | 0 | 0 | 0 | 1,676 |
| `Tomato___Target_Spot` | 1,404 | 1,404 | 0 | 0 | 0 | 1,404 |
| `Tomato___Tomato_Yellow_Leaf_Curl_Virus` | 5,357 | 5,357 | 0 | 0 | 0 | 5,357 |
| `Tomato___Tomato_mosaic_virus` | 373 | 373 | 0 | 0 | 0 | 373 |
| `Tomato___healthy` | 1,591 | 1,591 | 0 | 12 | 6 | 1,585 |
| **Total (10 classes)** | **18,160** | **18,160** | **0** | **28** | **14** | **18,146** |

> **Definitions:**
> - **Downloaded / Valid:** Original files in `data/raw/color/` (`18,160`) that passed Pillow verification and full decoding (`18,160`).
> - **Corrupted:** Files failing Pillow `verify()` / `load()` (`0`).
> - **Duplicate-Involved Files:** Total files sharing a SHA-256 hash with at least one other image (`28`).
> - **Redundant Copies:** Extra copies beyond one retained canonical image per duplicate hash (`14`).
> - **Usable (Unique Valid):** `Valid - Redundant Copies` (`18,146`).

---

## Corrupted or Unreadable Images

- **Count:** `0` across all 10 classes.
- No files require removal or repair due to file corruption.

---

## Exact Duplicate Groups (SHA-256)

- **Total Hashed Images:** `18,160`
- **Unique SHA-256 Hashes:** `18,146`
- **Duplicate Hash Groups:** `14`
  - **Within-class duplicate groups:** `14` (`8` in `Tomato___Late_blight`, `6` in `Tomato___healthy`)
  - **Cross-class duplicate groups:** `0`

### 1. `Tomato___Late_blight` (8 Duplicate Groups — 16 Files, 8 Redundant)

1. **SHA-256 `7ff8410db407...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\1a69b38b-c4eb-42c4-9584-bcb14fb8db0c___GHLB2 Leaf 9011.JPG`
   - `data\raw\color\Tomato___Late_blight\2c47b891-3c97-48f1-a2cc-5aa53d3a1148___GHLB2 Leaf 9011.JPG`
2. **SHA-256 `4913a3835e69...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\3fae9c64-18f0-4a67-9f97-554248bb1bed___GHLB_PS Leaf 24 Day 16.jpg`
   - `data\raw\color\Tomato___Late_blight\5de6da85-f8c4-48c4-b463-3e6bd78884cc___GHLB_PS Leaf 24 Day 16.jpg`
3. **SHA-256 `375eee7b5da7...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\48c55974-9fe9-4f4b-94f7-c8cd127d1e05___GHLB_PS Leaf 23.7 Day 13.jpg`
   - `data\raw\color\Tomato___Late_blight\bd4f09bd-ee85-4ab1-bce0-8cde3fdd7f1b___GHLB_PS Leaf 23.7 Day 13.jpg`
4. **SHA-256 `6e1610d4e0f6...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\5688ea99-c949-41d0-bbab-9cbf0ffb8bcd___GHLB2 Leaf 8677.JPG`
   - `data\raw\color\Tomato___Late_blight\e20107e7-137f-400e-817f-5dc4c58e5d70___GHLB2 Leaf 8677.JPG`
5. **SHA-256 `2aeb7479e975...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\5f21282c-e2ef-4c4a-ace1-b5701fe7effc___GHLB2 Leaf 8999.JPG`
   - `data\raw\color\Tomato___Late_blight\e5d707cd-077c-43af-bda9-6138e516ff51___GHLB2 Leaf 8999.JPG`
6. **SHA-256 `3a60a7b6f3a2...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\861d8b00-57a4-46b0-b51a-09d102dbe119___GHLB_PS Leaf 24 Day 13.jpg`
   - `data\raw\color\Tomato___Late_blight\d82b634e-9a19-497b-b698-aaf100d622a1___GHLB_PS Leaf 24 Day 13.jpg`
7. **SHA-256 `90220c67ab2c...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\98586693-fe1f-4ea0-8e27-4501b61cf09b___GHLB_PS Leaf 23.5 Day 13.jpg`
   - `data\raw\color\Tomato___Late_blight\c1775bad-7c02-41fb-bb7d-f8df91d60ac3___GHLB_PS Leaf 23.5 Day 13.jpg`
8. **SHA-256 `a05e573ae6c4...`** (2 files)
   - `data\raw\color\Tomato___Late_blight\d6e6897a-5083-4914-9903-804c5684a956___GHLB2 Leaf 102.JPG`
   - `data\raw\color\Tomato___Late_blight\d81682aa-746b-4e07-af2b-52ebb6f4c017___GHLB2 Leaf 102.JPG`

### 2. `Tomato___healthy` (6 Duplicate Groups — 12 Files, 6 Redundant)

9. **SHA-256 `2a05a74db3a2...`** (2 files)
   - `data\raw\color\Tomato___healthy\068e324c-faf6-40d6-8f83-578907f1cac5___GH_HL Leaf 466.1.JPG`
   - `data\raw\color\Tomato___healthy\34c81c57-e1fa-49dd-a49d-34fe8b2385fe___GH_HL Leaf 466.1.JPG`
10. **SHA-256 `61f6fa6195ef...`** (2 files)
    - `data\raw\color\Tomato___healthy\1af0bfe1-4bcf-4b8b-be66-5d0953eb647e___GH_HL Leaf 482.2.JPG`
    - `data\raw\color\Tomato___healthy\cfd491d6-4af5-4728-8f0e-0d330a07174a___GH_HL Leaf 482.2.JPG`
11. **SHA-256 `addddf5cb2a7...`** (2 files)
    - `data\raw\color\Tomato___healthy\37203047-d8ba-43f7-b31e-d496c41c569c___GH_HL Leaf 389.JPG`
    - `data\raw\color\Tomato___healthy\505465db-407b-4e0a-8110-7479dad5261c___GH_HL Leaf 389.JPG`
12. **SHA-256 `68cda8c3ceca...`** (2 files)
    - `data\raw\color\Tomato___healthy\37aad83b-7ff8-4b35-b3ed-fb8e0f54910b___GH_HL Leaf 342.1.JPG`
    - `data\raw\color\Tomato___healthy\e786ac89-29fe-47e3-b49e-b9a9ee7edd9d___GH_HL Leaf 342.1.JPG`
13. **SHA-256 `12852b3616bc...`** (2 files)
    - `data\raw\color\Tomato___healthy\488feb1c-4b9f-44e7-8aa6-4103a9601f5f___GH_HL Leaf 434.JPG`
    - `data\raw\color\Tomato___healthy\a5de43e7-fc2f-4a14-a8e6-c0f2f94c84f1___GH_HL Leaf 434.JPG`
14. **SHA-256 `32e9ffabaa05...`** (2 files)
    - `data\raw\color\Tomato___healthy\9662364c-aaba-45e3-b907-10792d60578c___GH_HL Leaf 220.JPG`
    - `data\raw\color\Tomato___healthy\d2ce7896-6fa4-45e6-96c5-d162da0e3e1c___GH_HL Leaf 220.JPG`

---

## Cleaning & Preparation Plan (Next Steps — Not Yet Executed)

1. **Keep Raw Data Immutable:** Leave `data/raw/color/` (`18,160` images) untouched as the reproducible baseline source.
2. **Create a Clean Deduplicated Copy / Manifest:** When preparing the modeling dataset (e.g., into `data/processed/` or via a deterministic file manifest), retain the first sorted file from each of the `14` duplicate SHA-256 groups and exclude the `14` redundant copies. This yields `18,146` unique images and prevents identical images from appearing across training, validation, and test splits (data leakage).
3. **Plan for Class Imbalance:** Across the `18,146` usable images, class sizes range from `373` (`Tomato___Tomato_mosaic_virus`) to `5,357` (`Tomato___Tomato_Yellow_Leaf_Curl_Virus`). Future split and training scripts should use:
   - Stratified train/validation/test splitting so minority classes retain proportional representation.
   - Class weighting and/or training-set-only data augmentation during MobileNetV2 fine-tuning.
4. **Standardize Preprocessing for MobileNetV2:** All raw images are `256 x 256` JPEG, so the training and OpenCV inference pipelines will resize cleanly to `224 x 224` RGB and apply MobileNetV2 normalization consistently.
5. **Pending Steps:**
   - Deduplicated dataset export / manifest creation (pending approval).
   - Train / validation / test split (pending).
   - Google Colab MobileNetV2 model training and evaluation (pending).
