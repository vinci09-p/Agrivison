const ENV_API_URL = (import.meta.env.VITE_API_BASE_URL || "").trim();
const DEV_DEFAULT_API_URL = "http://127.0.0.1:8000";

export const API_BASE_URL = (
  ENV_API_URL || (import.meta.env.DEV ? DEV_DEFAULT_API_URL : "")
).replace(/\/+$/, "");

export const SUPPORTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".bmp"];

function ensureApiBaseUrl() {
  if (!API_BASE_URL) {
    throw new Error(
      "VITE_API_BASE_URL is not configured for this production build."
    );
  }
  return API_BASE_URL;
}

/**
 * Validate a selected File client-side before sending to FastAPI.
 */
export function validateImageFile(file) {
  if (!file) {
    return "Please select an image file first.";
  }
  if (file.size === 0) {
    return "The selected file is empty (0 bytes).";
  }
  const lowerName = (file.name || "").toLowerCase();
  const hasValidExt = SUPPORTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasImageMime = file.type ? file.type.startsWith("image/") : false;

  if (!hasValidExt && !hasImageMime) {
    return "Unsupported file type. Upload a JPG, JPEG, PNG, WEBP, or BMP image.";
  }
  if (file.name && file.name.includes(".") && !hasValidExt) {
    return `Unsupported file extension on "${file.name}". Allowed: ${SUPPORTED_EXTENSIONS.join(", ")}.`;
  }
  return null;
}

/**
 * Check backend health, model readiness, and whether external LLM credentials exist.
 */
export async function checkApiHealth() {
  const baseUrl = ensureApiBaseUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${baseUrl}/health`, {
      method: "GET",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Health check failed with HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Send a leaf image file to POST /predict using multipart/form-data ("file").
 */
export async function predictLeafDisease(file) {
  const baseUrl = ensureApiBaseUrl();
  const formData = new FormData();
  formData.append("file", file);

  let response;
  try {
    response = await fetch(`${baseUrl}/predict`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      `Unable to reach the AgriVision API at ${baseUrl}. Confirm the FastAPI server is running.`
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detail =
      payload && typeof payload.detail === "string"
        ? payload.detail
        : `Prediction request failed (HTTP ${response.status}).`;
    throw new Error(detail);
  }

  if (
    !payload ||
    typeof payload.predicted_class !== "string" ||
    typeof payload.confidence_percentage !== "number" ||
    !payload.class_probabilities ||
    typeof payload.class_probabilities !== "object"
  ) {
    throw new Error("Unexpected response format returned by /predict.");
  }

  return payload;
}

/**
 * Send a user message, optional history, and optional scan context to POST /chat.
 */
export async function sendChatMessage({ message, history = [], scanContext = null }) {
  const baseUrl = ensureApiBaseUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 32000);

  const requestBody = {
    message,
    history: history.map((item) => ({
      role: item.role,
      content: item.content,
    })),
    scan_context: scanContext
      ? {
          filename: scanContext.filename || "uploaded_leaf.jpg",
          predicted_class: scanContext.predicted_class,
          confidence_percentage: Number(scanContext.confidence_percentage),
          class_probabilities: scanContext.class_probabilities || {},
        }
      : null,
  };

  let response;
  try {
    response = await fetch(`${baseUrl}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("AgriBot request timed out. Please try again.");
    }
    throw new Error(
      `Unable to reach AgriBot at ${baseUrl}. Confirm the FastAPI backend is running.`
    );
  } finally {
    clearTimeout(timer);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    let detail = `AgriBot request failed (HTTP ${response.status}).`;
    if (payload && typeof payload.detail === "string") {
      detail = payload.detail;
    } else if (payload && Array.isArray(payload.detail) && payload.detail[0]?.msg) {
      detail = payload.detail[0].msg;
    }
    throw new Error(detail);
  }

  return payload;
}
