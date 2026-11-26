import { Bot, Menu, ScanSearch } from "lucide-react";

const PAGE_META = {
  dashboard: {
    title: "Greenhouse & Crop Health Overview",
    subtitle: "Tomato leaf diagnostics, field scan activity, and pathology indicators.",
  },
  scanner: {
    title: "Optical AI Leaf Scanner",
    subtitle: "10-class MobileNetV2 foliar inspection with confidence margin and IPM guidance.",
  },
  agribot: {
    title: "AgriBot Agricultural Advisor",
    subtitle: "Extension-grounded tomato disease decision support — offline knowledge-base ready.",
  },
  library: {
    title: "Tomato Pathology Atlas",
    subtitle: "Visual reference guide across all 10 PlantVillage tomato classes.",
  },
  analytics: {
    title: "Scan Analytics & Field Logs",
    subtitle: "Local browser scan telemetry, interactive charts, and CSV export.",
  },
  about: {
    title: "Methodology & Model Benchmarks",
    subtitle: "MobileNetV2 transfer learning, SHA-256 dataset curation, and responsible AI limits.",
  },
};

export default function TopBar({
  activeTab,
  onOpenMobile,
  onGoToScanner,
  onGoToAgriBot,
  apiHealth,
}) {
  const meta = PAGE_META[activeTab] || PAGE_META.dashboard;
  const isOnline = apiHealth?.status === "ok";
  const modelReady = Boolean(apiHealth?.model_loaded);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="topbar-titles">
          <h1 className="topbar-title">{meta.title}</h1>
          <p className="topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <span
          className={`api-pill ${
            isOnline ? (modelReady ? "pill-ok" : "pill-warn") : "pill-err"
          }`}
        >
          <span className="pill-dot" />
          {isOnline
            ? modelReady
              ? "FastAPI · Model Ready"
              : "API Initializing"
            : "API Offline"}
        </span>

        {activeTab !== "agribot" && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onGoToAgriBot}
          >
            <Bot size={15} />
            <span>AgriBot</span>
          </button>
        )}

        {activeTab !== "scanner" && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onGoToScanner}
          >
            <ScanSearch size={15} />
            <span>Scan Leaf</span>
          </button>
        )}
      </div>
    </header>
  );
}
