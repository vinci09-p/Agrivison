"""API route for the AgriBot conversational agricultural assistant."""

from fastapi import APIRouter, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool

from app.core.config import load_settings, settings
from app.core.rate_limit import SlidingWindowRateLimiter
from app.models.schemas import ChatRequest, ChatResponse
from app.services.agribot import generate_agribot_reply

router = APIRouter(tags=["AgriBot"])

chat_rate_limiter = SlidingWindowRateLimiter(
    max_requests=settings.chat_rate_limit_requests,
    window_seconds=settings.chat_rate_limit_window_seconds,
)


def _extract_client_ip(request: Request) -> str:
    """Resolve client IP address for per-client rate limiting."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        first_hop = forwarded.split(",")[0].strip()
        if first_hop:
            return first_hop
    return request.client.host if request.client else "unknown"


@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Chat with AgriBot using the agricultural KB and optional LLM",
)
async def chat_with_agribot(request: Request, body: ChatRequest) -> ChatResponse:
    """Answer tomato health and scan questions via LLM with automatic KB fallback."""
    cfg = load_settings()

    if len(body.message) > cfg.chat_max_message_length:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Message exceeds the maximum allowed length of "
                f"{cfg.chat_max_message_length} characters."
            ),
        )

    client_ip = _extract_client_ip(request)
    allowed, retry_after = chat_rate_limiter.check_allowed(client_ip)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                f"Rate limit exceeded for AgriBot. Please wait {retry_after} second(s) "
                "before sending another message."
            ),
            headers={"Retry-After": str(retry_after)},
        )

    history_payload = [
        {"role": item.role, "content": item.content}
        for item in body.history[-cfg.chat_max_history_messages :]
    ]
    scan_payload = body.scan_context.model_dump() if body.scan_context else None

    try:
        reply = await run_in_threadpool(
            generate_agribot_reply,
            body.message,
            history_payload,
            scan_payload,
            cfg,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AgriBot encountered an internal error while generating a response.",
        ) from exc

    return ChatResponse(**reply)
