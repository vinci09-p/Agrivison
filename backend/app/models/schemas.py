"""Pydantic request and response schemas for the AgriVision API."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    """Schema returned by the /health endpoint."""

    status: str = Field(..., example="ok")
    service: str = Field(..., example="AgriVision API")
    message: str = Field(..., example="API is running")
    model_loaded: bool = Field(..., example=True)
    llm_configured: bool = Field(default=False, example=False)
    # Reports the current AgriBot operating mode: "knowledge_base" or "llm".
    agribot_mode: str = Field(default="knowledge_base", example="knowledge_base")


class PredictionResponse(BaseModel):
    """Schema returned by the /predict endpoint."""

    filename: str = Field(..., example="tomato_leaf.jpg")
    predicted_class: str = Field(..., example="Tomato___Early_blight")
    confidence_percentage: float = Field(..., example=97.84)
    class_probabilities: dict[str, float] = Field(
        ...,
        description="Predicted probability (0.0 to 1.0) for each of the 10 tomato classes.",
    )


class ChatHistoryMessage(BaseModel):
    """Single turn in prior AgriBot conversation history."""

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2500)

    @field_validator("content")
    @classmethod
    def validate_non_empty_content(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("History message content cannot be blank.")
        return stripped


class ScanContextInput(BaseModel):
    """Optional AgriVision leaf scan context attached to an AgriBot query."""

    filename: str = Field(default="uploaded_leaf.jpg", max_length=255)
    predicted_class: str = Field(..., min_length=1, max_length=120)
    confidence_percentage: float = Field(..., ge=0.0, le=100.0)
    class_probabilities: dict[str, float] = Field(default_factory=dict)

    @field_validator("class_probabilities")
    @classmethod
    def validate_probability_bounds(cls, probs: dict[str, float]) -> dict[str, float]:
        if len(probs) > 20:
            raise ValueError("Too many class probability entries.")
        cleaned: dict[str, float] = {}
        for key, val in probs.items():
            if not (0.0 <= float(val) <= 1.0):
                raise ValueError(f"Probability for '{key}' must be between 0.0 and 1.0.")
            cleaned[str(key)] = float(val)
        return cleaned


class ChatRequest(BaseModel):
    """Request body for POST /chat."""

    message: str = Field(..., min_length=1, max_length=1500)
    history: list[ChatHistoryMessage] = Field(default_factory=list, max_length=20)
    scan_context: ScanContextInput | None = None

    @field_validator("message")
    @classmethod
    def validate_message_not_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Message cannot be empty or whitespace only.")
        return stripped


class ReferenceLink(BaseModel):
    """Single extension or university source link."""

    label: str
    url: str


class KnowledgeReference(BaseModel):
    """Knowledge-base entry reference returned alongside an AgriBot answer."""

    class_id: str | None = None
    title: str
    category: str
    sources: list[ReferenceLink] = Field(default_factory=list)


class ChatResponse(BaseModel):
    """Response body returned by POST /chat."""

    response: str
    source_type: Literal["llm", "knowledge_base"]
    fallback_reason: str | None = None
    references: list[KnowledgeReference] = Field(default_factory=list)
    disclaimer: str
