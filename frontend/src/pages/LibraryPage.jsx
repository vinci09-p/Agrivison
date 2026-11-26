import { useEffect, useMemo, useState } from "react";
import { Bot, BookOpen, Search, X } from "lucide-react";
import {
  DISEASE_CATALOG,
  DISEASE_LIST,
  getSampleImageUrl,
} from "../data/diseases";
import TreatmentPanel from "../components/TreatmentPanel";

const CATEGORIES = [
  "All",
  "Bacterial",
  "Fungal",
  "Oomycete",
  "Viral",
  "Pest",
  "Healthy",
];

const SEVERITIES = ["All", "Critical", "High", "Moderate", "Healthy"];

export default function LibraryPage({
  initialDiseaseId,
  onClearInitialDisease,
  onAskAgriBotAboutDisease,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedSeverity, setSelectedSeverity] = useState("All");
  const [activeDisease, setActiveDisease] = useState(null);

  useEffect(() => {
    if (initialDiseaseId && DISEASE_CATALOG[initialDiseaseId]) {
      setActiveDisease(DISEASE_CATALOG[initialDiseaseId]);
      onClearInitialDisease?.();
    }
  }, [initialDiseaseId, onClearInitialDisease]);

  const filteredDiseases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DISEASE_LIST.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchesSeverity =
        selectedSeverity === "All" || item.severity === selectedSeverity;
      if (!matchesCategory || !matchesSeverity) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.pathogen.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.symptoms || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory, selectedSeverity]);

  return (
    <div className="library-stack fade-in">
      <section className="card library-controls">
        <div className="library-controls-top">
          <div className="search-input-wrap" style={{ flex: 1 }}>
            <Search size={16} className="search-icon" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tomato diseases, causal organisms, or leaf symptoms..."
              className="search-input"
              aria-label="Search tomato diseases"
            />
          </div>

          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="select-input"
            aria-label="Filter by risk severity"
          >
            {SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {sev === "All" ? "All Risk Levels" : sev === "Healthy" ? "Healthy / Low Risk" : `${sev} Risk`}
              </option>
            ))}
          </select>
        </div>

        <div className="library-controls-bottom">
          <div className="filter-pills" role="group" aria-label="Filter by category">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={`filter-pill ${
                  selectedCategory === category ? "active" : ""
                }`}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <span className="library-count mono">
            {filteredDiseases.length} / {DISEASE_LIST.length} classes
          </span>
        </div>
      </section>

      {filteredDiseases.length === 0 ? (
        <section className="card">
          <div className="empty-state compact">
            <h3>No Matching Tomato Conditions</h3>
            <p>
              No profiles matched "{searchQuery}" with current filters.
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setSelectedSeverity("All");
              }}
            >
              Reset Filters
            </button>
          </div>
        </section>
      ) : (
        <div className="library-grid">
          {filteredDiseases.map((disease) => {
            const sampleUrl = getSampleImageUrl(disease.id);
            return (
              <article key={disease.id} className="library-card">
                <div
                  className="library-media"
                  onClick={() => setActiveDisease(disease)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveDisease(disease);
                    }
                  }}
                >
                  {sampleUrl && (
                    <img
                      src={sampleUrl}
                      alt={`${disease.name} reference tomato leaf`}
                      className="library-img"
                      loading="lazy"
                    />
                  )}
                  <div className="library-media-scrim" />
                  <div className="library-media-badges">
                    <span
                      className={`badge ${
                        disease.isHealthy ? "badge-healthy" : "badge-category"
                      }`}
                    >
                      {disease.category}
                    </span>
                    <span
                      className={`badge ${
                        disease.severity === "Critical"
                          ? "badge-critical"
                          : disease.severity === "High"
                          ? "badge-high"
                          : disease.severity === "Healthy"
                          ? "badge-healthy"
                          : "badge-moderate"
                      }`}
                    >
                      {disease.severity === "Healthy"
                        ? "Healthy"
                        : `${disease.severity} Risk`}
                    </span>
                  </div>
                </div>

                <div className="library-body">
                  <h2 className="library-title">{disease.name}</h2>
                  <p className="library-pathogen">
                    <em>{disease.pathogen}</em>
                  </p>
                  <p className="library-summary">{disease.summary}</p>

                  {disease.symptoms?.[0] && (
                    <div className="library-symptom-preview">
                      <span className="symptom-key">Key sign:</span>{" "}
                      <span>{disease.symptoms[0]}</span>
                    </div>
                  )}

                  <div className="library-card-footer">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveDisease(disease)}
                    >
                      <BookOpen size={14} />
                      <span>Full Guide</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onAskAgriBotAboutDisease?.(disease)}
                      title={`Ask AgriBot about ${disease.name}`}
                    >
                      <Bot size={14} />
                      <span>Ask AgriBot</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeDisease && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="library-modal-title"
          onClick={() => setActiveDisease(null)}
        >
          <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 id="library-modal-title" className="modal-title">
                  {activeDisease.name}
                </h2>
                <p className="modal-subtitle mono">{activeDisease.id}</p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setActiveDisease(null)}
                aria-label="Close disease guide"
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="library-modal-hero">
                {getSampleImageUrl(activeDisease.id) && (
                  <div className="library-modal-sample">
                    <img
                      src={getSampleImageUrl(activeDisease.id)}
                      alt={`${activeDisease.name} leaf specimen`}
                      className="library-modal-img"
                    />
                    <span className="sample-caption">
                      PlantVillage held-out test specimen
                    </span>
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <TreatmentPanel
                    classId={activeDisease.id}
                    onSelectRelated={(relId) => {
                      if (DISEASE_CATALOG[relId]) {
                        setActiveDisease(DISEASE_CATALOG[relId]);
                      }
                    }}
                    onAskAgriBot={(info) => {
                      setActiveDisease(null);
                      onAskAgriBotAboutDisease?.(info);
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <div />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveDisease(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
