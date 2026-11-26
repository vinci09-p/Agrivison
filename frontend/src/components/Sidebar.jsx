import {
  Activity,
  BookOpen,
  Bot,
  Info,
  LayoutDashboard,
  RefreshCw,
  ScanSearch,
  Sprout,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Farm Overview", icon: LayoutDashboard },
  { id: "scanner", label: "AI Scanner", icon: ScanSearch },
  { id: "library", label: "Disease Library", icon: BookOpen },
  { id: "analytics", label: "Analytics & Logs", icon: Activity },
  { id: "agribot", label: "AgriBot Advisor", icon: Bot },
  { id: "about", label: "Methodology", icon: Info },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  scanCount,
  apiHealth,
  checkingHealth,
  onRefreshHealth,
  mobileOpen,
  onCloseMobile,
}) {
  const isOnline = apiHealth?.status === "ok";
  const modelReady = Boolean(apiHealth?.model_loaded);
  const agribotMode =
    apiHealth?.agribot_mode ??
    (apiHealth?.llm_configured ? "llm" : "knowledge_base");
  const llmReady = agribotMode === "llm";

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-mark">
              <Sprout size={20} strokeWidth={2.2} />
            </div>
            <div>
              <div className="brand-title">AgriVision</div>
              <div className="brand-subtitle">Crop Pathology Lab</div>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn mobile-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={19} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <div className="nav-section-label">Field Diagnostics</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? "active" : ""}`}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={17} strokeWidth={active ? 2.1 : 1.8} />
                <span>{item.label}</span>
                {item.id === "analytics" && scanCount > 0 && (
                  <span className="nav-badge mono">{scanCount}</span>
                )}
                {item.id === "agribot" && (
                  <span className="nav-tag">
                    {isOnline ? (llmReady ? "LLM" : "KB") : "KB"}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="api-status-card">
            <div className="api-status-top">
              <div className="api-status-indicator">
                <span
                  className={`status-dot ${
                    isOnline ? (modelReady ? "online" : "warning") : "offline"
                  }`}
                />
                <span className="api-status-title">
                  {checkingHealth
                    ? "Checking Backend..."
                    : isOnline
                    ? modelReady
                      ? "Inference Engine Ready"
                      : "API Online (Loading)"
                    : "Backend Offline"}
                </span>
              </div>
              <button
                type="button"
                className="refresh-health-btn"
                onClick={onRefreshHealth}
                disabled={checkingHealth}
                title="Recheck backend health"
                aria-label="Recheck backend health"
              >
                <RefreshCw
                  size={13}
                  className={checkingHealth ? "spin" : ""}
                />
              </button>
            </div>
            <p className="api-status-meta">
              {isOnline
                ? llmReady
                  ? "MobileNetV2 · External LLM + KB"
                  : "MobileNetV2 · Offline KB Mode"
                : "Start FastAPI on port 8000"}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
