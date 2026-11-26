const STORAGE_KEY = "agrivision_scan_history_v1";
const CHAT_STORAGE_KEY = "agrivision_agribot_chat_v1";
const MAX_HISTORY_ITEMS = 100;
const MAX_CHAT_ITEMS = 40;

/**
 * Load stored scan history entries from browser localStorage.
 */
export function loadScanHistory() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persist scan history entries safely to browser localStorage.
 */
export function saveScanHistory(entries) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    try {
      const compact = entries.slice(0, MAX_HISTORY_ITEMS).map((item) => ({
        ...item,
        thumbnail: null,
      }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore unrecoverable storage failures.
    }
  }
}

/**
 * Load saved AgriBot conversation messages from browser localStorage.
 */
export function loadChatMessages() {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persist AgriBot conversation messages safely to browser localStorage.
 */
export function saveChatMessages(messages) {
  try {
    window.localStorage.setItem(
      CHAT_STORAGE_KEY,
      JSON.stringify(messages.slice(-MAX_CHAT_ITEMS))
    );
  } catch {
    // Ignore storage quota issues.
  }
}

/**
 * Create a small JPEG thumbnail data URL so scan history stays fast and lightweight.
 */
export function createThumbnailDataUrl(file, maxSize = 144) {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };

    img.src = objectUrl;
  });
}

/**
 * Export scan history as a downloadable CSV file.
 */
export function exportHistoryAsCsv(entries) {
  const headers = [
    "id",
    "timestamp",
    "filename",
    "predicted_class",
    "confidence_percentage",
  ];
  const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const rows = entries.map((entry) =>
    [
      entry.id,
      entry.timestamp,
      entry.filename,
      entry.predicted_class,
      entry.confidence_percentage,
    ]
      .map(escapeCsv)
      .join(",")
  );

  const csvContent = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `agrivision_scan_history_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
