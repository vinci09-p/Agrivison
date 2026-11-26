import { useMemo, useState } from "react";
import {
  Bot,
  Calendar,
  Download,
  Eye,
  FileImage,
  Microscope,
  ScanSearch,
  Search,
  ShieldAlert,
  Sprout,
  Trash2,
} from "lucide-react";
import { DISEASE_LIST, formatClassName, getDiseaseInfo } from "../data/diseases";
import { exportHistoryAsCsv } from "../services/storage";
import {
  ConfidenceDistributionChart,
  ConfidenceTrendChart,
  DATE_FILTER_OPTIONS,
  DiseaseDistributionBars,
  filterScansByDateRange,
  HealthyRatioDonut,
} from "../components/SvgCharts";

export default function AnalyticsPage({
  scanHistory,
  onSelectScan,
  onDeleteScan,
  onClearHistory,
  onNavigateScanner,
  onAskAgriBotScan,
  onNotify,
}) {
  const [dateRange, setDateRange] = useState("all");
  const [filterClass, setFilterClass] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const dateFiltered = useMemo(
    () => filterScansByDateRange(scanHistory, dateRange),
    [scanHistory, dateRange]
  );

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return dateFiltered.filter((item) => {
      if (filterClass !== "ALL" && item.predicted_class !== filterClass) {
        return false;
      }
      if (!q) return true;
      return (
        (item.filename || "").toLowerCase().includes(q) ||
        formatClassName(item.predicted_class).toLowerCase().includes(q) ||
        item.predicted_class.toLowerCase().includes(q)
      );
    });
  }, [dateFiltered, filterClass, searchTerm]);

  const stats = useMemo(() => {
    const total = filteredRows.length;
    const healthy = filteredRows.filter(
      (s) => s.predicted_class === "Tomato___healthy"
    ).length;
    const diseased = total - healthy;
    const classCounts = filteredRows.reduce((acc, item) => {
      acc[item.predicted_class] = (acc[item.predicted_class] || 0) + 1;
      return acc;
    }, {});

    const sortedClasses = Object.entries(classCounts).sort(
      ([, a], [, b]) => b - a
    );
    const dominantClass = sortedClasses[0]?.[0] || null;
    const dominantCount = sortedClasses[0]?.[1] || 0;
    const highRiskCount = filteredRows.filter((s) => {
      const info = getDiseaseInfo(s.predicted_class);
      return info.severity === "Critical" || info.severity === "High";
    }).length;
    const meanConfidence =
      total > 0
        ? filteredRows.reduce(
            (sum, s) => sum + Number(s.confidence_percentage || 0),
            0
          ) / total
        : 0;

    return {
      total,
      healthy,
      diseased,
      classCounts,
      dominantClass,
      dominantCount,
      highRiskCount,
      meanConfidence,
    };
  }, [filteredRows]);

  return (
    <div className="analytics-stack fade-in">
      {/* Explicit Separation: Fixed Model Benchmark vs. Live User Scan Statistics */}
      <section className="analytics-separation-banner">
        <div className="sep-panel sep-benchmark">
          <div className="sep-header">
            <Microscope size={16} />
            <span>Model Validation Performance (Fixed Held-Out Test Set)</span>
          </div>
          <div className="sep-metrics">
            <div>
              <strong className="mono">91.91%</strong>
              <span>Test Accuracy</span>
            </div>
            <div>
              <strong className="mono">89.67%</strong>
              <span>Macro F1-Score</span>
            </div>
            <div>
              <strong className="mono">2,720</strong>
              <span>Evaluated Images</span>
            </div>
          </div>
        </div>

        <div className="sep-panel sep-user">
          <div className="sep-header">
            <Sprout size={16} />
            <span>Your Live Field Scan Telemetry (Browser localStorage)</span>
          </div>
          <div className="sep-metrics">
            <div>
              <strong className="mono">{scanHistory.length}</strong>
              <span>Total User Scans</span>
            </div>
            <div>
              <strong className="mono">
                {stats.total > 0 ? `${stats.meanConfidence.toFixed(1)}%` : "—"}
              </strong>
              <span>Filtered Mean Score</span>
            </div>
            <div>
              <strong className="mono">{stats.highRiskCount}</strong>
              <span>High/Critical Flags</span>
            </div>
          </div>
        </div>
      </section>

      {scanHistory.length === 0 ? (
        <section className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <ScanSearch size={28} />
            </div>
            <h3>No Field Scan Telemetry Logged Yet</h3>
            <p>
              Charts, insights, and diagnostic logs are computed strictly from
              predictions saved in your browser <code className="mono">localStorage</code>.
              Scan a tomato leaf in the AI Scanner to begin collecting telemetry.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onNavigateScanner}
            >
              Open AI Scanner
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Global Analytics Filters */}
          <section className="card analytics-filter-card">
            <div className="filter-bar-row">
              <div className="filter-bar-label">
                <Calendar size={14} />
                <span>Date Range:</span>
              </div>
              <div
                className="filter-pills"
                role="group"
                aria-label="Filter analytics by date"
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

            <div className="analytics-subfilters">
              <div className="search-input-wrap">
                <Search size={16} className="search-icon" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search filename or predicted tomato condition..."
                  className="search-input"
                  aria-label="Search scan history"
                />
              </div>

              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className="select-input"
                aria-label="Filter analytics by class"
              >
                <option value="ALL">All Classes ({dateFiltered.length})</option>
                {DISEASE_LIST.map((d) => {
                  const count = dateFiltered.filter(
                    (item) => item.predicted_class === d.id
                  ).length;
                  return (
                    <option key={d.id} value={d.id}>
                      {d.name} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          </section>

          {filteredRows.length === 0 ? (
            <section className="card">
              <div className="empty-state compact">
                <h3>No Scans Match Current Filters</h3>
                <p>Adjust your date range, disease class filter, or search query.</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setDateRange("all");
                    setFilterClass("ALL");
                    setSearchTerm("");
                  }}
                >
                  Reset Filters
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Agricultural Insights Strip (Derived strictly from user scans) */}
              <section className="insights-strip" aria-label="Derived field insights">
                <div className="insight-cell">
                  <div className="insight-label">Most Frequent Outcome</div>
                  <div className="insight-value">
                    {stats.dominantClass
                      ? formatClassName(stats.dominantClass)
                      : "—"}
                  </div>
                  <div className="insight-sub">
                    {stats.dominantCount} of {stats.total} filtered scan(s)
                  </div>
                </div>
                <div className="insight-cell">
                  <div className="insight-label">Canopy Health Ratio</div>
                  <div className="insight-value text-green">
                    {Math.round((stats.healthy / stats.total) * 100)}% Healthy
                  </div>
                  <div className="insight-sub">
                    {stats.healthy} healthy · {stats.diseased} symptomatic
                  </div>
                </div>
                <div className="insight-cell">
                  <div className="insight-label">Priority Pathology Watch</div>
                  <div className="insight-value text-amber">
                    <ShieldAlert
                      size={16}
                      style={{ marginRight: 6, verticalAlign: "-2px" }}
                    />
                    {stats.highRiskCount} High/Critical
                  </div>
                  <div className="insight-sub">
                    {stats.highRiskCount > 0
                      ? "Review isolation & sanitation steps"
                      : "No high-risk classes in current filter"}
                  </div>
                </div>
              </section>

              <div className="analytics-charts-grid">
                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2 className="card-title">Health Outcome Split</h2>
                      <p className="card-subtitle">
                        Hover segments to inspect healthy vs. symptomatic share
                      </p>
                    </div>
                  </div>
                  <HealthyRatioDonut
                    healthyCount={stats.healthy}
                    diseasedCount={stats.diseased}
                  />
                </section>

                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2 className="card-title">Confidence Score Trend</h2>
                      <p className="card-subtitle">
                        Hover or click markers across your recent filtered scans
                      </p>
                    </div>
                  </div>
                  <ConfidenceTrendChart
                    scans={filteredRows}
                    onSelectScan={onSelectScan}
                  />
                </section>
              </div>

              <div className="analytics-charts-grid">
                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2 className="card-title">Confidence Distribution</h2>
                      <p className="card-subtitle">
                        Raw softmax score tiers across {stats.total} filtered scan(s)
                      </p>
                    </div>
                  </div>
                  <ConfidenceDistributionChart scans={filteredRows} />
                </section>

                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2 className="card-title">Detected Class Frequency</h2>
                      <p className="card-subtitle">
                        Click a bar to filter the field log table below
                      </p>
                    </div>
                  </div>
                  <DiseaseDistributionBars
                    classCounts={stats.classCounts}
                    totalScans={stats.total}
                    onSelectClass={(classId) =>
                      setFilterClass((prev) => (prev === classId ? "ALL" : classId))
                    }
                  />
                </section>
              </div>

              <section className="card">
                <div className="card-header history-header">
                  <div>
                    <h2 className="card-title">
                      Saved Field Scan Logs ({filteredRows.length})
                    </h2>
                    <p className="card-subtitle">
                      Stored locally in browser storage. Inspect all 10 class
                      scores, consult AgriBot, or export CSV.
                    </p>
                  </div>

                  <div className="history-toolbar">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        exportHistoryAsCsv(filteredRows);
                        onNotify?.("Scan history exported as CSV", "success");
                      }}
                    >
                      <Download size={14} />
                      <span>Export CSV</span>
                    </button>

                    {!confirmClear ? (
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setConfirmClear(true)}
                      >
                        <Trash2 size={14} />
                        <span>Clear All</span>
                      </button>
                    ) : (
                      <div className="confirm-inline">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            onClearHistory();
                            setConfirmClear(false);
                          }}
                        >
                          Confirm Clear
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setConfirmClear(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="table-scroll">
                  <table className="history-table">
                    <thead>
                      <tr>
                        <th>Specimen</th>
                        <th>Predicted Class</th>
                        <th>Softmax Score</th>
                        <th>Logged At</th>
                        <th style={{ textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.map((scan) => {
                        const info = getDiseaseInfo(scan.predicted_class);
                        return (
                          <tr key={scan.id}>
                            <td>
                              <div className="table-sample">
                                {scan.thumbnail ? (
                                  <img
                                    src={scan.thumbnail}
                                    alt={scan.filename}
                                    className="table-thumb"
                                  />
                                ) : (
                                  <div className="table-thumb-placeholder">
                                    <FileImage size={15} />
                                  </div>
                                )}
                                <span className="table-filename">
                                  {scan.filename}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  info.isHealthy ? "badge-healthy" : "badge-category"
                                }`}
                              >
                                {formatClassName(scan.predicted_class)}
                              </span>
                            </td>
                            <td className="mono">
                              {Number(scan.confidence_percentage).toFixed(2)}%
                            </td>
                            <td className="text-muted">
                              {new Date(scan.timestamp).toLocaleString()}
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => onSelectScan(scan)}
                                  title="Inspect probabilities & treatment"
                                >
                                  <Eye size={14} />
                                  <span>Inspect</span>
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => onAskAgriBotScan?.(scan)}
                                  title="Ask AgriBot about this scan"
                                >
                                  <Bot size={14} />
                                  <span>Ask AI</span>
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn danger-icon"
                                  onClick={() => onDeleteScan(scan.id)}
                                  aria-label={`Delete ${scan.filename}`}
                                  title="Delete record"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
