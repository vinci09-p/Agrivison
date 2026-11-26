import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  FileImage,
  Leaf,
  Microscope,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";
import { DISEASE_LIST, getDiseaseInfo } from "../data/diseases";
import {
  ConfidenceDistributionChart,
  DATE_FILTER_OPTIONS,
  DiseaseDistributionBars,
  filterScansByDateRange,
  HealthyRatioDonut,
} from "../components/SvgCharts";

export default function DashboardPage({
  scanHistory,
  onNavigate,
  onSelectScan,
  onOpenAgriBot,
}) {
  const [dateRange, setDateRange] = useState("all");

  const filteredScans = useMemo(
    () => filterScansByDateRange(scanHistory, dateRange),
    [scanHistory, dateRange]
  );

  const totalScans = filteredScans.length;
  const healthyScans = filteredScans.filter(
    (s) => s.predicted_class === "Tomato___healthy"
  ).length;
  const diseasedScans = totalScans - healthyScans;
  const healthyPct =
    totalScans > 0 ? Math.round((healthyScans / totalScans) * 100) : null;
  const avgConfidence =
    totalScans > 0
      ? filteredScans.reduce(
          (sum, s) => sum + Number(s.confidence_percentage || 0),
          0
        ) / totalScans
      : null;

  const classCounts = useMemo(
    () =>
      filteredScans.reduce((acc, item) => {
        acc[item.predicted_class] = (acc[item.predicted_class] || 0) + 1;
        return acc;
      }, {}),
    [filteredScans]
  );

  const criticalDetections = useMemo(
    () =>
      filteredScans.filter((s) => {
        const info = getDiseaseInfo(s.predicted_class);
        return info.severity === "Critical" || info.severity === "High";
      }).length,
    [filteredScans]
  );

  const recentScans = filteredScans.slice(0, 6);

  return (
    <div className="dashboard-stack fade-in">
      {/* Editorial Greenhouse Farm Overview Hero */}
      <section className="farm-hero">
        <div className="farm-hero-media">
          <img
            src="/images/greenhouse-hero.jpg"
            alt="Sunlit tomato greenhouse cultivation rows"
            className="farm-hero-img"
          />
          <div className="farm-hero-scrim" />
        </div>

        <div className="farm-hero-inner">
          <div className="farm-hero-copy">
            <div className="farm-eyebrow">
              <Leaf size={13} />
              <span>Smart Greenhouse Pathology Intelligence</span>
            </div>
            <h2 className="farm-hero-title">
              Precision tomato leaf diagnostics grounded in plant pathology.
            </h2>
            <p className="farm-hero-text">
              Inspect greenhouse foliage across 10 tomato conditions with
              MobileNetV2 inference, monitor real scan outcomes in your local
              field log, and consult AgriBot for extension-backed management.
            </p>

            <div className="farm-hero-actions">
              <button
                type="button"
                className="btn btn-hero-primary"
                onClick={() => onNavigate("scanner")}
              >
                <ScanSearch size={16} />
                <span>Launch AI Scanner</span>
              </button>
              <button
                type="button"
                className="btn btn-hero-secondary"
                onClick={() => onOpenAgriBot?.(scanHistory[0] || null)}
              >
                <Bot size={16} />
                <span>Ask AgriBot</span>
              </button>
              <button
                type="button"
                className="btn btn-hero-ghost"
                onClick={() => onNavigate("library")}
              >
                <BookOpen size={16} />
                <span>Disease Atlas</span>
              </button>
            </div>
          </div>

          {/* Live Crop Health Indicator Panel */}
          <aside className="crop-status-panel" aria-label="Crop health summary">
            <div className="crop-status-head">
              <span className="crop-status-kicker">Field Inspection Status</span>
              <span
                className={`crop-status-pill ${
                  totalScans === 0
                    ? "neutral"
                    : diseasedScans === 0
                    ? "healthy"
                    : criticalDetections > 0
                    ? "alert"
                    : "watch"
                }`}
              >
                {totalScans === 0
                  ? "Awaiting Scans"
                  : diseasedScans === 0
                  ? "Canopy Clear"
                  : criticalDetections > 0
                  ? "Priority Attention"
                  : "Monitoring"}
              </span>
            </div>

            {totalScans === 0 ? (
              <div className="crop-status-empty">
                <p>
                  No local leaf scans recorded yet. Upload a tomato leaf photo
                  in the AI Scanner to compute real crop-health indicators.
                </p>
              </div>
            ) : (
              <div className="crop-status-metrics">
                <div className="crop-status-stat">
                  <span className="crop-status-num">{healthyPct}%</span>
                  <span className="crop-status-desc">
                    Healthy Foliage Rate ({healthyScans}/{totalScans})
                  </span>
                </div>
                <div className="crop-health-meter">
                  <div
                    className="crop-health-fill"
                    style={{ width: `${healthyPct}%` }}
                  />
                </div>
                <div className="crop-status-foot">
                  <span>
                    {diseasedScans} disease flag{diseasedScans === 1 ? "" : "s"}
                  </span>
                  <span>
                    {criticalDetections} high/critical risk
                  </span>
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* Date Filter Bar */}
      <div className="filter-bar-row">
        <div className="filter-bar-label">
          <Calendar size={14} />
          <span>Inspection Window:</span>
        </div>
        <div
          className="filter-pills"
          role="group"
          aria-label="Filter dashboard by date"
        >
          {DATE_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`filter-pill ${dateRange === opt.id ? "active" : ""}`}
              onClick={() => setDateRange(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Unified Architectural KPI Strip */}
      <section className="kpi-strip" aria-label="Scan summary statistics">
        <article className="kpi-cell">
          <div className="kpi-label">Local Scans Logged</div>
          <div className="kpi-value">{totalScans}</div>
          <div className="kpi-note">
            {dateRange === "all"
              ? "Stored in browser history"
              : "In selected timeframe"}
          </div>
        </article>

        <article className="kpi-cell">
          <div className="kpi-label">Healthy Leaves</div>
          <div className="kpi-value text-green">{healthyScans}</div>
          <div className="kpi-note">
            {totalScans > 0
              ? `${healthyPct}% of inspected foliage`
              : "No scans in window"}
          </div>
        </article>

        <article className="kpi-cell">
          <div className="kpi-label">Pathology Alerts</div>
          <div className="kpi-value text-amber">{diseasedScans}</div>
          <div className="kpi-note">
            {totalScans > 0
              ? `${100 - healthyPct}% symptomatic detections`
              : "No scans in window"}
          </div>
        </article>

        <article className="kpi-cell">
          <div className="kpi-label">Mean Softmax Score</div>
          <div className="kpi-value">
            {avgConfidence !== null ? `${avgConfidence.toFixed(1)}%` : "—"}
          </div>
          <div className="kpi-note">Uncalibrated model top score</div>
        </article>
      </section>

      {/* Interactive Crop-Health Watchlist (All 10 PlantVillage Classes) */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">10-Class Greenhouse Watchlist</h2>
            <p className="card-subtitle">
              Click any tomato condition to inspect symptoms, risk profile, and
              management guidelines in the Disease Atlas.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate("library")}
          >
            <span>Open Full Atlas</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="watchlist-grid">
          {DISEASE_LIST.map((item) => {
            const count = classCounts[item.id] || 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`watchlist-chip ${count > 0 ? "has-hits" : ""}`}
                onClick={() => onNavigate("library")}
              >
                <span
                  className={`watchlist-dot ${
                    item.isHealthy
                      ? "dot-healthy"
                      : item.severity === "Critical"
                      ? "dot-critical"
                      : item.severity === "High"
                      ? "dot-high"
                      : "dot-moderate"
                  }`}
                />
                <span className="watchlist-name">{item.name}</span>
                <span className="watchlist-count mono">{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Charts Row */}
      <div className="dashboard-charts-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Healthy vs. Symptomatic Split</h2>
              <p className="card-subtitle">
                Hover segments to inspect exact proportions from your scans
              </p>
            </div>
          </div>
          {totalScans === 0 ? (
            <div className="empty-state compact">
              <p>Scan a tomato leaf to populate healthy vs. diseased ratios.</p>
            </div>
          ) : (
            <HealthyRatioDonut
              healthyCount={healthyScans}
              diseasedCount={diseasedScans}
            />
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Confidence Score Brackets</h2>
              <p className="card-subtitle">
                Distribution of raw MobileNetV2 softmax confidence across scans
              </p>
            </div>
          </div>
          {totalScans === 0 ? (
            <div className="empty-state compact">
              <p>Score brackets will appear after your first leaf scan.</p>
            </div>
          ) : (
            <ConfidenceDistributionChart scans={filteredScans} />
          )}
        </section>
      </div>

      {/* Main Two-Column Grid */}
      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Field Inspections</h2>
              <p className="card-subtitle">
                Select any scan to review class scores, guidance, or ask AgriBot.
              </p>
            </div>
            {scanHistory.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate("analytics")}
              >
                <span>View All Logs</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {recentScans.length === 0 ? (
            <div className="empty-state compact">
              <div className="empty-icon">
                <ScanSearch size={24} />
              </div>
              <h3>
                {scanHistory.length === 0
                  ? "No Scan Records Yet"
                  : "No Scans in Selected Window"}
              </h3>
              <p>
                {scanHistory.length === 0
                  ? "Upload a tomato leaf image in the AI Scanner to begin logging crop diagnostics."
                  : "Switch the inspection window above to All Time or analyze a new leaf."}
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onNavigate("scanner")}
              >
                Scan Leaf Now
              </button>
            </div>
          ) : (
            <div className="activity-list">
              {recentScans.map((scan) => {
                const info = getDiseaseInfo(scan.predicted_class);
                return (
                  <button
                    key={scan.id}
                    type="button"
                    className="activity-item"
                    onClick={() => onSelectScan(scan)}
                  >
                    {scan.thumbnail ? (
                      <img
                        src={scan.thumbnail}
                        alt={scan.filename}
                        className="activity-thumb"
                      />
                    ) : (
                      <div className="activity-thumb-placeholder">
                        <FileImage size={17} />
                      </div>
                    )}

                    <div className="activity-info">
                      <div className="activity-title">{info.name}</div>
                      <div className="activity-sub">
                        <span className="activity-filename">{scan.filename}</span>
                        <span>·</span>
                        <span>
                          <Clock
                            size={11}
                            style={{ marginRight: 3, verticalAlign: "-1px" }}
                          />
                          {new Date(scan.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="activity-right">
                      <span
                        className={`badge ${
                          info.isHealthy ? "badge-healthy" : "badge-high"
                        }`}
                      >
                        {info.isHealthy ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <AlertTriangle size={12} />
                        )}
                        <span className="mono">
                          {Number(scan.confidence_percentage).toFixed(1)}%
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Observed Disease Frequency</h2>
              <p className="card-subtitle">
                Class breakdown computed strictly from your local scan history.
              </p>
            </div>
          </div>

          {totalScans === 0 ? (
            <div className="empty-state compact">
              <p>
                Disease distribution bars will populate automatically once leaf
                predictions are completed.
              </p>
            </div>
          ) : (
            <DiseaseDistributionBars
              classCounts={classCounts}
              totalScans={totalScans}
            />
          )}
        </section>
      </div>

      {/* Clearly Separated Model Benchmark Footer Strip */}
      <section className="baseline-banner" aria-label="Validated model baseline">
        <div className="baseline-left">
          <Microscope size={18} className="text-green" />
          <div>
            <strong>Validated Model Benchmark (Held-Out PlantVillage Test Split, n = 2,720)</strong>
            <p>
              Research evaluation performance is separate from your local user scan counts above.
            </p>
          </div>
        </div>
        <div className="baseline-metrics">
          <div className="baseline-stat">
            <span className="baseline-val mono">91.91%</span>
            <span className="baseline-lbl">Test Accuracy</span>
          </div>
          <div className="baseline-stat">
            <span className="baseline-val mono">89.67%</span>
            <span className="baseline-lbl">Macro F1-Score</span>
          </div>
          <div className="baseline-stat">
            <span className="baseline-val mono">10</span>
            <span className="baseline-lbl">Tomato Classes</span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onNavigate("about")}
        >
          <ShieldCheck size={14} />
          <span>Methodology</span>
        </button>
      </section>
    </div>
  );
}
