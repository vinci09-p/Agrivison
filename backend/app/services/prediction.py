"""MobileNetV2 inference service for AgriVision plant disease detection."""

from io import BytesIO
import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, UnidentifiedImageError

# Resolve paths relative to this file so startup works from any working directory.
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
DEFAULT_MODEL_PATH = MODELS_DIR / "mobilenetv2_best.keras"
DEFAULT_CLASS_NAMES_PATH = MODELS_DIR / "class_names.json"

# MobileNetV2 expects 224x224 RGB images.
MODEL_INPUT_SIZE: tuple[int, int] = (224, 224)

# Supported image formats detected by Pillow.
SUPPORTED_IMAGE_FORMATS: set[str] = {"JPEG", "PNG", "WEBP", "BMP"}


class InvalidImageError(ValueError):
    """Raised when an uploaded file is empty, unreadable, or unsupported."""


class ModelNotLoadedError(RuntimeError):
    """Raised when inference is requested before the model has been loaded."""


class PredictionService:
    """Loads the trained MobileNetV2 model once and runs inference on leaf images."""

    def __init__(
        self,
        model_path: Path = DEFAULT_MODEL_PATH,
        class_names_path: Path = DEFAULT_CLASS_NAMES_PATH,
    ) -> None:
        self.model_path = model_path
        self.class_names_path = class_names_path
        self.model: Any = None
        self.class_names: list[str] = []

    @property
    def is_loaded(self) -> bool:
        """Return True if both the Keras model and class labels are loaded."""
        return self.model is not None and len(self.class_names) > 0

    def load(self) -> None:
        """Load class labels and the Keras model into memory at startup."""
        self.class_names = self._load_class_names()
        self.model = self._load_keras_model()

    def _load_class_names(self) -> list[str]:
        """Read class_names.json while preserving the exact label order."""
        if not self.class_names_path.is_file():
            raise FileNotFoundError(
                f"Class names file not found: {self.class_names_path}"
            )

        with self.class_names_path.open("r", encoding="utf-8") as handle:
            labels = json.load(handle)

        if not isinstance(labels, list) or not all(
            isinstance(item, str) for item in labels
        ):
            raise ValueError(
                f"Expected a JSON list of class names in {self.class_names_path}."
            )
        if not labels:
            raise ValueError(f"Class names list is empty in {self.class_names_path}.")

        return labels

    def _load_keras_model(self) -> Any:
        """Load the trained .keras MobileNetV2 model using TensorFlow/Keras."""
        if not self.model_path.is_file():
            raise FileNotFoundError(f"Model file not found: {self.model_path}")

        try:
            import tensorflow as tf
        except ImportError as exc:
            raise RuntimeError(
                "TensorFlow is not installed. Install backend dependencies with: "
                "pip install -r backend/requirements.txt"
            ) from exc

        # compile=False speeds up loading since we only need forward inference.
        return tf.keras.models.load_model(self.model_path, compile=False)

    def preprocess_image(self, image_bytes: bytes) -> np.ndarray:
        """Validate raw bytes, convert to RGB 224x224, and return a float32 batch array."""
        if not image_bytes:
            raise InvalidImageError("Uploaded file is empty.")

        try:
            # First pass verifies image headers/structure without decoding all pixels.
            with Image.open(BytesIO(image_bytes)) as img:
                img.verify()

            # Reopen because Pillow invalidates the image object after verify().
            with Image.open(BytesIO(image_bytes)) as img:
                img_format = (img.format or "").upper()
                if img_format not in SUPPORTED_IMAGE_FORMATS:
                    supported = ", ".join(sorted(SUPPORTED_IMAGE_FORMATS))
                    raise InvalidImageError(
                        f"Unsupported image format '{img_format or 'UNKNOWN'}'. "
                        f"Supported formats: {supported}."
                    )

                img.load()
                rgb_image = img.convert("RGB")
                resized_image = rgb_image.resize(
                    MODEL_INPUT_SIZE, Image.Resampling.BILINEAR
                )
        except InvalidImageError:
            raise
        except (UnidentifiedImageError, OSError, ValueError, SyntaxError, EOFError) as exc:
            raise InvalidImageError(
                f"Invalid or corrupted image file: {exc}"
            ) from exc

        # Keep pixel values in 0-255 float32 because the saved Keras model
        # already includes its own Rescaling layer (0-255 -> -1 to 1).
        image_array = np.asarray(resized_image, dtype=np.float32)
        return np.expand_dims(image_array, axis=0)

    def predict(self, image_bytes: bytes) -> dict[str, Any]:
        """Preprocess an image and return top prediction plus all class probabilities."""
        if not self.is_loaded:
            raise ModelNotLoadedError(
                "Prediction model is not loaded. Ensure startup initialization succeeded."
            )

        input_batch = self.preprocess_image(image_bytes)

        # Run a single forward pass with the preloaded MobileNetV2 model.
        raw_predictions = self.model.predict(input_batch, verbose=0)
        probabilities = np.asarray(raw_predictions[0], dtype=np.float64)

        if len(probabilities) != len(self.class_names):
            raise RuntimeError(
                f"Model output size ({len(probabilities)}) does not match "
                f"number of class labels ({len(self.class_names)})."
            )

        best_index = int(np.argmax(probabilities))
        predicted_class = self.class_names[best_index]
        confidence_percentage = round(float(probabilities[best_index]) * 100.0, 2)

        # Preserve the exact class order from class_names.json.
        class_probabilities = {
            class_name: round(float(prob), 6)
            for class_name, prob in zip(self.class_names, probabilities)
        }

        return {
            "predicted_class": predicted_class,
            "confidence_percentage": confidence_percentage,
            "class_probabilities": class_probabilities,
        }


# Single shared service instance loaded once when FastAPI starts.
prediction_service = PredictionService()
