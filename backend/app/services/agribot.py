"""AgriBot conversational AI service combining the KB and an OpenAI-compatible LLM."""

import logging
import re
from typing import Any
import requests

from app.core.config import Settings, load_settings
from app.services.knowledge_base import (
    KNOWLEDGE_BASE,
    DiseaseKnowledgeEntry,
    find_matching_entries,
    find_matching_general_topics,
)

logger = logging.getLogger("agrivision.agribot")
if not logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(logging.Formatter("%(levelname)s [%(name)s] %(message)s"))
    logger.addHandler(_handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False

AGRIBOT_DISCLAIMER = (
    "Decision-support note: Automated leaf image classification and AI guidance are "
    "diagnostic aids, not a substitute for field inspection or laboratory confirmation by an agronomist."
)


def _sanitize_error_text(text: str, secret: str = "") -> str:
    """Redact API keys or Bearer tokens from error messages before logging."""
    cleaned = str(text or "")
    if secret:
        cleaned = cleaned.replace(secret, "[REDACTED]")
    cleaned = re.sub(r"Bearer\s+[A-Za-z0-9._\-]+", "Bearer [REDACTED]", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\bsk-[A-Za-z0-9_\-]{8,}", "[REDACTED]", cleaned)
    cleaned = " ".join(cleaned.split())
    return cleaned[:300]


def _extract_provider_error(
    resp: requests.Response, secret: str
) -> tuple[str | None, str | None, str]:
    """Safely extract (error_code, error_type, safe_message) from an HTTP error response."""
    error_code: str | None = None
    error_type: str | None = None
    raw_message = ""

    try:
        payload = resp.json()
    except ValueError:
        payload = None

    if isinstance(payload, dict):
        err_obj = payload.get("error")
        if isinstance(err_obj, dict):
            error_code = str(err_obj["code"]) if err_obj.get("code") is not None else None
            error_type = str(err_obj["type"]) if err_obj.get("type") is not None else None
            raw_message = str(err_obj.get("message") or "")
        elif err_obj is not None:
            raw_message = str(err_obj)
        else:
            raw_message = str(payload.get("message") or payload.get("detail") or "")

    if not raw_message:
        raw_message = resp.text or resp.reason or "No error details provided"

    return error_code, error_type, _sanitize_error_text(raw_message, secret)


def _classify_http_error(
    status_code: int,
    error_code: str | None,
    error_type: str | None,
    safe_message: str,
) -> tuple[str, str]:
    """Classify an LLM HTTP error into a safe category and fallback reason."""
    lowered_code = (error_code or "").lower()
    lowered_type = (error_type or "").lower()
    lowered_msg = safe_message.lower()

    if status_code == 429:
        is_quota = (
            lowered_code == "insufficient_quota"
            or lowered_type == "insufficient_quota"
            or "insufficient_quota" in lowered_msg
            or "exceeded your current quota" in lowered_msg
            or "billing" in lowered_msg
            or "credit" in lowered_msg
        )
        if is_quota:
            return (
                "insufficient_quota",
                "LLM provider quota/billing limit exceeded (HTTP 429); answered from AgriVision knowledge base.",
            )
        return (
            "rate_limit",
            "LLM provider rate limit reached (HTTP 429); answered from AgriVision knowledge base.",
        )

    if status_code == 401:
        return (
            "authentication_error",
            "LLM authentication failed (HTTP 401); answered from AgriVision knowledge base.",
        )

    if status_code == 403:
        return (
            "authorization_error",
            "LLM access forbidden (HTTP 403); answered from AgriVision knowledge base.",
        )

    if status_code == 404:
        return (
            "model_or_endpoint_not_found",
            "Configured LLM model or endpoint not found (HTTP 404); answered from AgriVision knowledge base.",
        )

    return (
        "http_error",
        f"LLM provider returned HTTP {status_code}; answered from AgriVision knowledge base.",
    )


def _format_class_label(class_id: str) -> str:
    """Return a readable disease name for a PlantVillage class identifier."""
    if class_id in KNOWLEDGE_BASE:
        return KNOWLEDGE_BASE[class_id].common_name
    return class_id.replace("Tomato___", "").replace("_", " ")


def _extract_competing_classes(
    scan_context: dict[str, Any] | None, top_n: int = 3
) -> list[tuple[str, float]]:
    """Return top competing (class_id, probability) tuples sorted descending."""
    if not scan_context:
        return []
    probs = scan_context.get("class_probabilities")
    if not isinstance(probs, dict):
        return []

    sorted_items = sorted(
        ((str(k), float(v)) for k, v in probs.items()),
        key=lambda item: item[1],
        reverse=True,
    )
    return sorted_items[:top_n]


def _build_scan_context_block(scan_context: dict[str, Any] | None) -> str:
    """Summarize the attached scan result for the LLM system/context prompt."""
    if not scan_context:
        return "No active leaf scan attached."

    predicted_class = str(scan_context.get("predicted_class", ""))
    confidence = float(scan_context.get("confidence_percentage", 0.0))
    filename = str(scan_context.get("filename", "uploaded image"))
    top_classes = _extract_competing_classes(scan_context, top_n=3)

    lines = [
        f"Active AgriVision Scan Context (file: {filename}):",
        f"- Top predicted class: {_format_class_label(predicted_class)} ({predicted_class})",
        (
            f"- Model raw softmax confidence score: {confidence:.2f}% "
            "(Note: raw softmax output from MobileNetV2, NOT a calibrated statistical probability)"
        ),
    ]

    if len(top_classes) > 1:
        runner_ups = ", ".join(
            f"{_format_class_label(cid)} ({prob * 100:.2f}%)"
            for cid, prob in top_classes[1:]
        )
        margin = (top_classes[0][1] - top_classes[1][1]) * 100
        lines.append(f"- Top competing predictions: {runner_ups}")
        lines.append(f"- Top-1 vs Top-2 margin: {margin:.2f} percentage points")

    return "\n".join(lines)


def _build_kb_prompt_excerpt(entries: list[DiseaseKnowledgeEntry]) -> str:
    """Format matched knowledge-base entries as concise grounding context for the LLM."""
    if not entries:
        return "No specific class matched yet; rely on general tomato pathology and IPM principles."

    blocks: list[str] = []
    for entry in entries[:3]:
        blocks.append(
            "\n".join(
                [
                    f"### {entry.common_name} ({entry.class_id})",
                    f"- Category: {entry.category} | Causal Agent: {entry.scientific_name}",
                    f"- Risk Level: {entry.risk_level} — {entry.risk_explanation}",
                    f"- Symptoms: {'; '.join(entry.symptoms)}",
                    f"- Favorable Conditions: {'; '.join(entry.favorable_conditions)}",
                    f"- Immediate Management: {'; '.join(entry.immediate_management)}",
                    f"- Long-term Prevention: {'; '.join(entry.long_term_prevention)}",
                    f"- IPM Guidance: {'; '.join(entry.ipm_guidance)}",
                    f"- When to Contact Expert: {entry.when_to_contact_expert}",
                ]
            )
        )
    return "\n\n".join(blocks)


def _collect_references(
    entries: list[DiseaseKnowledgeEntry],
    general_topics: list[dict[str, object]],
) -> list[dict[str, Any]]:
    """Build structured reference objects returned to the frontend."""
    refs: list[dict[str, Any]] = []
    for entry in entries[:3]:
        refs.append(
            {
                "class_id": entry.class_id,
                "title": entry.common_name,
                "category": entry.category,
                "sources": [
                    {"label": src.label, "url": src.url} for src in entry.references
                ],
            }
        )
    for topic in general_topics[:2]:
        sources = topic.get("references", [])
        refs.append(
            {
                "class_id": None,
                "title": str(topic["title"]),
                "category": "General Agronomy / IPM",
                "sources": [
                    {"label": src.label, "url": src.url} for src in sources  # type: ignore[attr-defined]
                ],
            }
        )
    return refs


def _build_kb_fallback_response(
    message: str,
    scan_context: dict[str, Any] | None,
    entries: list[DiseaseKnowledgeEntry],
    general_topics: list[dict[str, object]],
) -> str:
    """Generate a structured, context-aware answer strictly from the verified KB."""
    parts: list[str] = []
    lowered = message.lower()

    # 1. Explain active scan context when present or requested.
    if scan_context:
        predicted_class = str(scan_context.get("predicted_class", ""))
        confidence = float(scan_context.get("confidence_percentage", 0.0))
        top_classes = _extract_competing_classes(scan_context, top_n=3)
        predicted_label = _format_class_label(predicted_class)

        scan_lines = [
            f"**Your Latest Scan Result:** **{predicted_label}** (`{predicted_class}`)",
            (
                f"- **Model Softmax Confidence:** {confidence:.2f}% "
                "*(note: this reflects the neural network's raw softmax score, not a calibrated probability)*."
            ),
        ]
        if len(top_classes) > 1:
            comp_str = ", ".join(
                f"{_format_class_label(cid)} ({prob * 100:.2f}%)"
                for cid, prob in top_classes[1:]
            )
            margin = (top_classes[0][1] - top_classes[1][1]) * 100
            scan_lines.append(f"- **Competing Predictions:** {comp_str}.")
            if confidence < 75.0 or margin < 15.0:
                scan_lines.append(
                    f"- **Uncertainty Note:** Because the margin to the runner-up class is {margin:.1f} percentage points, "
                    "visual features overlap with similar leaf conditions. Consider taking another sharp photo in diffuse daylight "
                    "showing both sides of the leaf."
                )
        parts.append("\n".join(scan_lines))

    # 2. Answer using matched general cultivation / IPM topics if relevant.
    if general_topics:
        for topic in general_topics[:2]:
            parts.append(f"**{topic['title']}**\n{topic['body']}")

    # 3. Answer using matched 10-class disease knowledge entries.
    if entries:
        primary = entries[0]
        details = [
            f"**{primary.common_name}** ({primary.category} — *{primary.scientific_name}*)",
            f"**Risk Level:** {primary.risk_level} — {primary.risk_explanation}",
            primary.summary,
            "**Key Symptoms:**\n" + "\n".join(f"- {s}" for s in primary.symptoms),
            "**Favorable Conditions:**\n"
            + "\n".join(f"- {c}" for c in primary.favorable_conditions),
            "**Cautious Immediate Management:**\n"
            + "\n".join(f"- {m}" for m in primary.immediate_management),
            "**Long-Term Prevention & IPM:**\n"
            + "\n".join(f"- {p}" for p in primary.long_term_prevention)
            + "\n"
            + "\n".join(f"- *IPM:* {g}" for g in primary.ipm_guidance),
            f"**When to Contact an Expert:** {primary.when_to_contact_expert}",
        ]
        parts.append("\n\n".join(details))

        if len(entries) > 1 and ("difference" in lowered or "compare" in lowered or scan_context):
            secondary_names = ", ".join(e.common_name for e in entries[1:3])
            parts.append(
                f"**Related / Competing Classes to Compare:** {secondary_names}. "
                "Ask me to compare symptoms between any two classes if you want a side-by-side breakdown."
            )

    # 4. Clarifying questions when user prompt is short or general without matches.
    if not parts:
        supported_names = ", ".join(entry.common_name for entry in KNOWLEDGE_BASE.values())
        parts.append(
            "I am currently answering directly from the **AgriVision Agricultural Knowledge Base** "
            "(no external LLM key is active). I can help with tomato cultivation, Integrated Pest Management (IPM), "
            f"interpreting your MobileNetV2 leaf scans, and all 10 covered tomato classes:\n{supported_names}."
        )
        parts.append(
            "**To narrow down what you're seeing, could you share:**\n"
            "- Are symptoms starting on older lower leaves or young upper growth?\n"
            "- What do the spots look like (concentric rings, gray centers with black specks, water-soaked blotches, or leaf curling)?\n"
            "- Are you growing outdoors or inside a greenhouse/polyhouse, and have you noticed whiteflies or webbing under leaves?"
        )
    elif len(message.strip()) < 35 and not scan_context:
        parts.append(
            "**Clarifying question:** Are these symptoms appearing mainly on lower older leaves or new upper shoots, "
            "and is the crop in an open field or a greenhouse?"
        )

    parts.append(f"*{AGRIBOT_DISCLAIMER}*")
    return "\n\n".join(parts)


def generate_agribot_reply(
    message: str,
    history: list[dict[str, str]] | None = None,
    scan_context: dict[str, Any] | None = None,
    settings_override: Settings | None = None,
) -> dict[str, Any]:
    """Generate an AgriBot reply using an OpenAI-compatible LLM with KB fallback."""
    cfg = settings_override or load_settings()

    predicted_class = (
        str(scan_context.get("predicted_class"))
        if scan_context and scan_context.get("predicted_class")
        else None
    )
    competing = [cid for cid, _ in _extract_competing_classes(scan_context, top_n=3)]
    matched_entries = find_matching_entries(
        message,
        predicted_class=predicted_class,
        competing_classes=competing,
    )
    general_topics = find_matching_general_topics(message)
    references = _collect_references(matched_entries, general_topics)

    if not cfg.has_llm_credentials:
        return {
            "response": _build_kb_fallback_response(
                message, scan_context, matched_entries, general_topics
            ),
            "source_type": "knowledge_base",
            "fallback_reason": "External LLM credentials are not configured on the backend.",
            "references": references,
            "disclaimer": AGRIBOT_DISCLAIMER,
        }

    system_prompt = (
        "You are AgriBot, an agricultural plant-health assistant built into AgriVision for tomato crops.\n"
        "Strict rules:\n"
        "1. Ground disease-specific answers in the Verified Knowledge Base Excerpts below.\n"
        "2. Clearly distinguish bacterial, fungal, oomycete, viral, and arthropod pest conditions.\n"
        "3. NEVER invent chemical dosages, pesticide mixing rates, or guaranteed cures.\n"
        "4. NEVER describe viral diseases (TYLCV or ToMV) as curable by ordinary fungicides; emphasize roguing, sanitation, vector control, resistant varieties, and extension confirmation.\n"
        "5. Never describe MobileNetV2's raw softmax confidence percentage as a calibrated statistical probability.\n"
        "6. Remind users that image classification and AI guidance are decision-support aids, not a substitute for field inspection or lab diagnosis.\n"
        "7. Ask 1-2 concise clarifying questions when field details are missing.\n\n"
        f"{_build_scan_context_block(scan_context)}\n\n"
        f"Verified Knowledge Base Excerpts:\n{_build_kb_prompt_excerpt(matched_entries)}"
    )

    messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for item in (history or [])[-cfg.chat_max_history_messages :]:
        role = item.get("role")
        content = str(item.get("content", "")).strip()
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": message.strip()})

    endpoint = f"{cfg.llm_base_url}/chat/completions"
    headers = {
        "Authorization": f"Bearer {cfg.llm_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": cfg.llm_model,
        "messages": messages,
        "temperature": 0.3,
        "max_tokens": 700,
    }

    fallback_reason: str | None = None
    resp: requests.Response | None = None
    try:
        resp = requests.post(
            endpoint,
            headers=headers,
            json=payload,
            timeout=cfg.llm_timeout_seconds,
        )
        if resp.status_code >= 400:
            err_code, err_type, safe_msg = _extract_provider_error(resp, cfg.llm_api_key)
            category, fallback_reason = _classify_http_error(
                resp.status_code, err_code, err_type, safe_msg
            )
            logger.warning(
                "AgriBot LLM HTTP error | category=%s status=%s code=%s type=%s model=%s message=%s",
                category,
                resp.status_code,
                err_code or "none",
                err_type or "none",
                cfg.llm_model,
                safe_msg,
            )
        else:
            data = resp.json()
            choices = data.get("choices") or []
            reply_text = (
                choices[0].get("message", {}).get("content", "").strip()
                if choices
                else ""
            )
            if reply_text:
                return {
                    "response": reply_text,
                    "source_type": "llm",
                    "fallback_reason": None,
                    "references": references,
                    "disclaimer": AGRIBOT_DISCLAIMER,
                }
            fallback_reason = "LLM returned an empty response; answered from AgriVision knowledge base."
            logger.warning(
                "AgriBot LLM empty response | status=%s model=%s",
                resp.status_code,
                cfg.llm_model,
            )
    except requests.exceptions.Timeout as exc:
        safe_exc = _sanitize_error_text(str(exc), cfg.llm_api_key)
        fallback_reason = "LLM request timed out; answered from AgriVision knowledge base."
        logger.warning(
            "AgriBot LLM request error | exception=%s status=None model=%s message=%s",
            type(exc).__name__,
            cfg.llm_model,
            safe_exc,
        )
    except requests.exceptions.ConnectionError as exc:
        safe_exc = _sanitize_error_text(str(exc), cfg.llm_api_key)
        fallback_reason = "Unable to connect to LLM provider; answered from AgriVision knowledge base."
        logger.warning(
            "AgriBot LLM request error | exception=%s status=None model=%s message=%s",
            type(exc).__name__,
            cfg.llm_model,
            safe_exc,
        )
    except requests.exceptions.RequestException as exc:
        safe_exc = _sanitize_error_text(str(exc), cfg.llm_api_key)
        fallback_reason = "LLM HTTP request failed; answered from AgriVision knowledge base."
        logger.warning(
            "AgriBot LLM request error | exception=%s status=None model=%s message=%s",
            type(exc).__name__,
            cfg.llm_model,
            safe_exc,
        )
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        safe_exc = _sanitize_error_text(str(exc), cfg.llm_api_key)
        status_code = resp.status_code if resp is not None else None
        fallback_reason = "LLM response could not be parsed; answered from AgriVision knowledge base."
        logger.warning(
            "AgriBot LLM parse error | exception=%s status=%s model=%s message=%s",
            type(exc).__name__,
            status_code,
            cfg.llm_model,
            safe_exc,
        )

    return {
        "response": _build_kb_fallback_response(
            message, scan_context, matched_entries, general_topics
        ),
        "source_type": "knowledge_base",
        "fallback_reason": fallback_reason,
        "references": references,
        "disclaimer": AGRIBOT_DISCLAIMER,
    }
