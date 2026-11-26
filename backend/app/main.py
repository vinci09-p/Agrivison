"""Entry point for the AgriVision FastAPI backend."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.chat import router as chat_router
from app.api.predict import router as predict_router
from app.core.config import load_settings, settings
from app.models.schemas import HealthResponse
from app.services.prediction import prediction_service


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Load the trained MobileNetV2 model and class names once on startup."""
    prediction_service.load()
    yield


# Initialize the main FastAPI application instance.
app = FastAPI(
    title="AgriVision API",
    description=(
        "Backend API for tomato plant disease detection, MobileNetV2 inference, "
        "and AgriBot agricultural guidance."
    ),
    version="0.2.0",
    lifespan=lifespan,
)

# Configure CORS from environment settings (supports both development and production origins).
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

# Register API routers (/predict remains unchanged; /chat adds AgriBot).
app.include_router(predict_router)
app.include_router(chat_router)


@app.get("/", tags=["Root"])
def read_root() -> dict[str, str]:
    """Return a simple welcome message confirming the API is reachable."""
    return {"message": "AgriVision API is running"}


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check() -> HealthResponse:
    """Return the current health status of the API, model, and LLM configuration."""
    cfg = load_settings()
    return HealthResponse(
        status="ok",
        service="AgriVision API",
        message="API is running",
        model_loaded=prediction_service.is_loaded,
        llm_configured=cfg.has_llm_credentials,
        agribot_mode=cfg.agribot_mode,
    )
