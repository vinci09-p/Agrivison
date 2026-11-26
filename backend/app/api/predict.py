"""API route for tomato leaf disease prediction."""

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool

from app.models.schemas import PredictionResponse
from app.services.prediction import (
    InvalidImageError,
    ModelNotLoadedError,
    prediction_service,
)

router = APIRouter(tags=["Prediction"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


@router.post(
    "/predict",
    response_model=PredictionResponse,
    summary="Predict tomato leaf disease from an uploaded image",
)
async def predict_disease(file: UploadFile = File(...)) -> PredictionResponse:
    """Accept a leaf image via multipart/form-data and return model predictions."""
    filename = file.filename or ""
    if not filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image file was provided.",
        )

    # Reject clearly unsupported MIME types early (allow application/octet-stream from CLI tools).
    if (
        file.content_type
        and not file.content_type.startswith("image/")
        and file.content_type != "application/octet-stream"
    ):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                f"Unsupported media type '{file.content_type}'. "
                "Please upload a valid image file (JPG, JPEG, PNG, WEBP, or BMP)."
            ),
        )

    # Check extension if one is present; Pillow still validates actual file bytes below.
    if "." in filename:
        ext = "." + filename.rsplit(".", 1)[-1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=(
                    f"Unsupported file extension '{ext}'. "
                    f"Allowed extensions: {', '.join(sorted(ALLOWED_EXTENSIONS))}."
                ),
            )

    try:
        image_bytes = await file.read()
        # Run CPU-bound Pillow preprocessing and TensorFlow inference off the async event loop.
        result = await run_in_threadpool(prediction_service.predict, image_bytes)
    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except ModelNotLoadedError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction failed due to an internal error: {exc}",
        ) from exc
    finally:
        await file.close()

    return PredictionResponse(
        filename=filename,
        predicted_class=result["predicted_class"],
        confidence_percentage=result["confidence_percentage"],
        class_probabilities=result["class_probabilities"],
    )
