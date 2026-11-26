"""Count tomato leaf disease images in the PlantVillage GitHub repository."""

from datetime import datetime, timezone
import os
import sys
from typing import Any

import requests

REPO_OWNER = "spMohanty"
REPO_NAME = "PlantVillage-Dataset"
TARGET_PATH_PARTS = ("raw", "color")
TOMATO_PREFIX = "Tomato___"
EXPECTED_CLASS_COUNT = 10
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
REQUEST_TIMEOUT_SECONDS = 30

REPO_API_URL = f"https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}"
GIT_TREES_API_URL = f"https://api.github.com/repos/{REPO_OWNER}/{REPO_NAME}/git/trees"


def build_headers() -> dict[str, str]:
    """Build HTTP headers for GitHub API requests."""
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "AgriVision-Dataset-Counter",
    }
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def fetch_json(url: str, headers: dict[str, str]) -> dict[str, Any]:
    """Perform a GET request to the GitHub API and return the parsed JSON object."""
    try:
        response = requests.get(url, headers=headers, timeout=REQUEST_TIMEOUT_SECONDS)
    except requests.exceptions.Timeout as exc:
        raise RuntimeError(f"Request timed out while accessing {url}") from exc
    except requests.exceptions.RequestException as exc:
        raise RuntimeError(f"Network error while accessing {url}: {exc}") from exc

    if response.status_code in (403, 429) and response.headers.get("X-RateLimit-Remaining") == "0":
        reset_epoch = response.headers.get("X-RateLimit-Reset")
        reset_info = ""
        if reset_epoch and reset_epoch.isdigit():
            reset_dt = datetime.fromtimestamp(int(reset_epoch), tz=timezone.utc)
            reset_info = f" Rate limit resets at {reset_dt.isoformat()}."
        raise RuntimeError(
            "GitHub API rate limit exceeded."
            f"{reset_info} Set the GITHUB_TOKEN environment variable to increase your limit."
        )

    if response.status_code != 200:
        detail = response.text
        try:
            payload = response.json()
            if isinstance(payload, dict) and "message" in payload:
                detail = payload["message"]
        except ValueError:
            pass
        raise RuntimeError(
            f"GitHub API returned status {response.status_code} for {url}: {detail}"
        )

    try:
        data = response.json()
    except ValueError as exc:
        raise RuntimeError(f"Invalid JSON response from {url}") from exc

    if not isinstance(data, dict):
        raise RuntimeError(
            f"Expected a JSON object from {url}, got {type(data).__name__}."
        )

    return data


def get_default_branch(headers: dict[str, str]) -> str:
    """Fetch the repository's default branch name from the GitHub API."""
    repo_data = fetch_json(REPO_API_URL, headers)
    default_branch = repo_data.get("default_branch")
    if not default_branch or not isinstance(default_branch, str):
        raise RuntimeError("Could not determine the repository's default_branch.")
    return default_branch


def get_tree(
    tree_ref: str, headers: dict[str, str], recursive: bool = False
) -> dict[str, Any]:
    """Fetch a Git tree object from the GitHub Git Trees API."""
    url = f"{GIT_TREES_API_URL}/{tree_ref}"
    if recursive:
        url = f"{url}?recursive=1"
    tree_data = fetch_json(url, headers)
    if not isinstance(tree_data.get("tree"), list):
        raise RuntimeError(f"Unexpected tree format returned from {url}.")
    return tree_data


def resolve_subtree_sha(
    root_ref: str, path_parts: tuple[str, ...], headers: dict[str, str]
) -> str:
    """Walk non-recursive Git trees from root_ref to resolve the SHA for path_parts."""
    current_sha = root_ref
    traversed: list[str] = []

    for part in path_parts:
        traversed.append(part)
        tree_data = get_tree(current_sha, headers, recursive=False)
        match = next(
            (
                entry
                for entry in tree_data["tree"]
                if entry.get("type") == "tree" and entry.get("path") == part
            ),
            None,
        )
        if not match or not match.get("sha"):
            raise RuntimeError(
                f"Directory '{'/'.join(traversed)}' not found in repository tree."
            )
        current_sha = match["sha"]

    return current_sha


def is_image_blob(entry: dict[str, Any]) -> bool:
    """Return True if a Git tree entry is a blob with a supported image extension."""
    if entry.get("type") != "blob":
        return False
    path = entry.get("path", "")
    _, ext = os.path.splitext(path)
    return ext.lower() in IMAGE_EXTENSIONS


def count_tomato_images() -> tuple[dict[str, int], list[str]]:
    """Retrieve tomato class image counts using the GitHub Git Trees API."""
    headers = build_headers()
    warnings: list[str] = []

    default_branch = get_default_branch(headers)
    color_tree_sha = resolve_subtree_sha(default_branch, TARGET_PATH_PARTS, headers)

    # Identify unique Tomato___ folders directly under raw/color.
    color_level_tree = get_tree(color_tree_sha, headers, recursive=False)
    tomato_folder_shas: dict[str, str] = {}
    for entry in color_level_tree["tree"]:
        if entry.get("type") == "tree":
            folder_name = str(entry.get("path", ""))
            if folder_name.startswith(TOMATO_PREFIX) and entry.get("sha"):
                tomato_folder_shas[folder_name] = entry["sha"]

    if not tomato_folder_shas:
        raise RuntimeError(
            f"No folders starting with '{TOMATO_PREFIX}' were found under '{'/'.join(TARGET_PATH_PARTS)}'."
        )

    counts: dict[str, int] = {name: 0 for name in sorted(tomato_folder_shas)}

    # Try fetching raw/color recursively in one Git Trees API call.
    recursive_color_tree = get_tree(color_tree_sha, headers, recursive=True)
    if recursive_color_tree.get("truncated"):
        warnings.append(
            "Warning: The GitHub Git Trees API response for 'raw/color' was truncated "
            "(truncated=true). Falling back to per-class recursive tree queries for accurate counts."
        )
        for folder_name in sorted(tomato_folder_shas):
            folder_tree = get_tree(
                tomato_folder_shas[folder_name], headers, recursive=True
            )
            if folder_tree.get("truncated"):
                warnings.append(
                    f"Warning: The GitHub tree response for '{folder_name}' was also truncated; "
                    "its count may be incomplete."
                )
            counts[folder_name] = sum(
                1 for entry in folder_tree["tree"] if is_image_blob(entry)
            )
    else:
        for entry in recursive_color_tree["tree"]:
            if not is_image_blob(entry):
                continue
            rel_path = str(entry.get("path", ""))
            folder_name, sep, _ = rel_path.partition("/")
            if sep and folder_name in counts:
                counts[folder_name] += 1

    if len(counts) != EXPECTED_CLASS_COUNT:
        warnings.append(
            f"Warning: Expected {EXPECTED_CLASS_COUNT} unique '{TOMATO_PREFIX}*' folders, "
            f"but found {len(counts)}."
        )

    return counts, warnings


def print_summary(counts: dict[str, int], warnings: list[str]) -> None:
    """Print a clean alphabetical table of unique tomato classes and totals."""
    sorted_classes = sorted(counts)
    total_images = sum(counts.values())

    col_class = "Tomato Class Folder"
    col_count = "Image Count"
    class_width = max(len(col_class), *(len(name) for name in sorted_classes))
    count_width = max(len(col_count), len(f"{total_images:,}"))

    separator = f"+-{'-' * class_width}-+-{'-' * count_width}-+"
    print(separator)
    print(f"| {col_class:<{class_width}} | {col_count:>{count_width}} |")
    print(separator)

    for class_name in sorted_classes:
        print(f"| {class_name:<{class_width}} | {counts[class_name]:>{count_width},} |")

    print(separator)
    print(f"Total tomato classes : {len(sorted_classes)}")
    print(f"Total tomato images  : {total_images:,}")

    for warning in warnings:
        print(f"\n{warning}", file=sys.stderr)


def main() -> int:
    """Run the PlantVillage tomato dataset image counter."""
    try:
        counts, warnings = count_tomato_images()
    except RuntimeError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print_summary(counts, warnings)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
