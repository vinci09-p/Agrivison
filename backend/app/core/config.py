"""Application configuration loaded from backend environment variables."""

from dataclasses import dataclass
import os
from pathlib import Path

from dotenv import load_dotenv

# Load backend/.env if present (never commit real secrets).
BACKEND_ROOT = Path(__file__).resolve().parent.parent.parent
load_dotenv(BACKEND_ROOT / ".env")

DEFAULT_DEV_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]


def _parse_cors_origins(raw_value: str | None) -> list[str]:
    """Parse comma-separated CORS origins from the environment."""
    if not raw_value or not raw_value.strip():
        return list(DEFAULT_DEV_ORIGINS)
    origins = [item.strip().rstrip("/") for item in raw_value.split(",") if item.strip()]
    return origins or list(DEFAULT_DEV_ORIGINS)


def _safe_int(raw_value: str | None, default: int, minimum: int = 1) -> int:
    """Parse an integer environment setting safely with a lower bound."""
    try:
        parsed = int(raw_value) if raw_value is not None else default
        return max(minimum, parsed)
    except ValueError:
        return default


def _safe_float(raw_value: str | None, default: float, minimum: float = 1.0) -> float:
    """Parse a float environment setting safely with a lower bound."""
    try:
        parsed = float(raw_value) if raw_value is not None else default
        return max(minimum, parsed)
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    """Runtime settings for AgriVision API, CORS, rate limiting, and LLM access."""

    cors_origins: list[str]
    llm_api_key: str
    llm_base_url: str
    llm_model: str
    llm_timeout_seconds: float
    chat_max_message_length: int
    chat_max_history_messages: int
    chat_rate_limit_requests: int
    chat_rate_limit_window_seconds: int
    # AgriBot operating mode: "knowledge_base" (default, offline) or "llm" (requires LLM_API_KEY).
    agribot_mode: str

    @property
    def has_llm_credentials(self) -> bool:
        """Return True only when AGRIBOT_MODE=llm and a valid API key is configured.

        When agribot_mode is "knowledge_base" (the default), no external LLM calls
        are attempted regardless of whether an API key is present.
        """
        # Short-circuit: KB mode means no external calls, ever.
        if self.agribot_mode != "llm":
            return False
        key = self.llm_api_key.strip()
        if not key:
            return False
        placeholders = {
            "your_api_key_here",
            "your_openai_compatible_api_key_here",
            "sk-your-key-here",
            "changeme",
        }
        return key.lower() not in placeholders and bool(self.llm_base_url.strip())


def load_settings() -> Settings:
    """Read current environment variables into a Settings object."""
    # AGRIBOT_MODE defaults to "knowledge_base" (fully offline).
    # Set AGRIBOT_MODE=llm in backend/.env only if you have a valid LLM_API_KEY.
    raw_mode = os.getenv("AGRIBOT_MODE", "knowledge_base").strip().lower()
    agribot_mode = raw_mode if raw_mode in {"knowledge_base", "llm"} else "knowledge_base"

    return Settings(
        cors_origins=_parse_cors_origins(os.getenv("CORS_ORIGINS")),
        llm_api_key=os.getenv("LLM_API_KEY", "").strip(),
        llm_base_url=os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").strip().rstrip("/"),
        llm_model=os.getenv("LLM_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini",
        llm_timeout_seconds=_safe_float(os.getenv("LLM_TIMEOUT_SECONDS"), 25.0, minimum=3.0),
        chat_max_message_length=_safe_int(os.getenv("CHAT_MAX_MESSAGE_LENGTH"), 1500, minimum=100),
        chat_max_history_messages=_safe_int(os.getenv("CHAT_MAX_HISTORY_MESSAGES"), 12, minimum=2),
        chat_rate_limit_requests=_safe_int(os.getenv("CHAT_RATE_LIMIT_REQUESTS"), 20, minimum=1),
        chat_rate_limit_window_seconds=_safe_int(
            os.getenv("CHAT_RATE_LIMIT_WINDOW_SECONDS"), 60, minimum=1
        ),
        agribot_mode=agribot_mode,
    )


settings = load_settings()
