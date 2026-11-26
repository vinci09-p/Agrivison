import { useState } from "react";
import { formatClassName } from "../data/diseases";

export const DATE_FILTER_OPTIONS = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
];

export function filterScansByDateRange(scans, rangeId) {
  if (!rangeId || rangeId === "all") return scans;
  const now = new Date();
  let cutoffMs = 0;

  if (rangeId === "today") {
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    cutoffMs = startOfDay.getTime();
  } else if (rangeId === "7d") {
    cutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  } else if (rangeId === "30d") {
    cutoffMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  }

  return scans.filter((scan) => {
    const ts = new Date(scan.timestamp).getTime();
    return Number.isFinite(ts) && ts >= cutoffMs;
  });
}

export function HealthyRatioDonut({ healthyCount, diseasedCount }) {
  const [hoveredSegment, setHoveredSegment] = useState(null);
  const total = healthyCount + diseasedCount;
  if (total === 0) return null;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const healthyRatio = healthyCount / total;
  const diseasedRatio = diseasedCount / total;
  const healthyStroke = healthyRatio * circumference;
  const diseasedStroke = diseasedRatio * circumference;

  const centerTitle =
    hoveredSegment === "healthy"
      ? `${Math.round(healthyRatio * 100)}%`
      : hoveredSegment === "diseased"
      ? `${Math.round(diseasedRatio * 100)}%`
      : total;
  const centerSub =
    hoveredSegment === "healthy"
      ? "Healthy"
      : hoveredSegment === "diseased"
      ? "Flagged"
      : total === 1
      ? "Scan"
      : "Scans";

  return (
    <div className="donut-wrap">
      <svg
        viewBox="0 0 150 150"
        className="donut-svg"
        role="img"
        aria-label={`Healthy ${healthyCount}, Diseased ${diseasedCount}`}
      >
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="#e5ebe3"
          strokeWidth="16"
        />
        {diseasedCount > 0 && (
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#b45309"
            strokeWidth={hoveredSegment === "diseased" ? "20" : "16"}
            strokeDasharray={`${diseasedStroke} ${circumference}`}
            strokeDashoffset={0}
            transform="rotate(-90 75 75)"
            className="donut-segment"
            onMouseEnter={() => setHoveredSegment("diseased")}
            onMouseLeave={() => setHoveredSegment(null)}
          />
        )}
        {healthyCount > 0 && (
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#236b42"
            strokeWidth={hoveredSegment === "healthy" ? "20" : "16"}
            strokeDasharray={`${healthyStroke} ${circumference}`}
            strokeDashoffset={-diseasedStroke}
            transform="rotate(-90 75 75)"
            className="donut-segment"
            onMouseEnter={() => setHoveredSegment("healthy")}
            onMouseLeave={() => setHoveredSegment(null)}
          />
        )}
        <text x="75" y="72" textAnchor="middle" className="donut-total">
          {centerTitle}
        </text>
        <text x="75" y="90" textAnchor="middle" className="donut-label">
          {centerSub}
        </text>
      </svg>

      <div className="donut-legend">
        <div
          className={`legend-row ${hoveredSegment === "healthy" ? "active" : ""}`}
          onMouseEnter={() => setHoveredSegment("healthy")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <span className="legend-dot" style={{ background: "#236b42" }} />
          <span className="legend-name">Healthy Leaves</span>
          <span className="legend-val mono">
            {healthyCount} ({Math.round(healthyRatio * 100)}%)
          </span>
        </div>
        <div
          className={`legend-row ${hoveredSegment === "diseased" ? "active" : ""}`}
          onMouseEnter={() => setHoveredSegment("diseased")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <span className="legend-dot" style={{ background: "#b45309" }} />
          <span className="legend-name">Disease Detected</span>
          <span className="legend-val mono">
            {diseasedCount} ({Math.round(diseasedRatio * 100)}%)
          </span>
        </div>
      </div>
    </div>
  );
}

export function DiseaseDistributionBars({
  classCounts,
  totalScans,
  onSelectClass,
}) {
  const entries = Object.entries(classCounts).sort(([, a], [, b]) => b - a);
  if (entries.length === 0 || totalScans === 0) return null;

  const maxCount = Math.max(...entries.map(([, c]) => c), 1);

  return (
    <div className="dist-list">
      {entries.map(([classId, count]) => {
        const widthPct = (count / maxCount) * 100;
        const sharePct = ((count / totalScans) * 100).toFixed(1);
        const isHealthy = classId === "Tomato___healthy";
        const RowTag = onSelectClass ? "button" : "div";
        return (
          <RowTag
            key={classId}
            type={onSelectClass ? "button" : undefined}
            className={`dist-row ${onSelectClass ? "dist-row-interactive" : ""}`}
            onClick={onSelectClass ? () => onSelectClass(classId) : undefined}
          >
            <div className="dist-row-head">
              <span className="dist-name">{formatClassName(classId)}</span>
              <span className="dist-count mono">
                {count} ({sharePct}%)
              </span>
            </div>
            <div className="dist-track">
              <div
                className={`dist-fill ${isHealthy ? "fill-healthy" : "fill-primary"}`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </RowTag>
        );
      })}
    </div>
  );
}

export function ConfidenceDistributionChart({ scans }) {
  if (!scans || scans.length === 0) return null;

  const buckets = [
    { label: "95–100%", note: "Very High Margin", count: 0, color: "#1c4a30" },
    { label: "80–94.9%", note: "High Margin", count: 0, color: "#2e8555" },
    { label: "60–79.9%", note: "Moderate", count: 0, color: "#b45309" },
    { label: "< 60%", note: "Low / Uncertain", count: 0, color: "#b91c1c" },
  ];

  scans.forEach((scan) => {
    const val = Number(scan.confidence_percentage || 0);
    if (val >= 95) buckets[0].count += 1;
    else if (val >= 80) buckets[1].count += 1;
    else if (val >= 60) buckets[2].count += 1;
    else buckets[3].count += 1;
  });

  const maxCount = Math.max(...buckets.map((b) => b.count), 1);

  return (
    <div className="dist-list">
      {buckets.map((bucket) => {
        const widthPct = (bucket.count / maxCount) * 100;
        const sharePct = ((bucket.count / scans.length) * 100).toFixed(1);
        return (
          <div key={bucket.label} className="dist-row">
            <div className="dist-row-head">
              <span className="dist-name">
                <span className="mono">{bucket.label}</span>
                <span className="dist-subnote"> · {bucket.note}</span>
              </span>
              <span className="dist-count mono">
                {bucket.count} ({sharePct}%)
              </span>
            </div>
            <div className="dist-track">
              <div
                className="dist-fill"
                style={{
                  width: `${bucket.count > 0 ? Math.max(widthPct, 3) : 0}%`,
                  background: bucket.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ConfidenceTrendChart({ scans, onSelectScan }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const recent = [...scans].slice(0, 15).reverse();
  if (recent.length === 0) return null;

  const svgWidth = 560;
  const svgHeight = 204;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 30;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const avgConfidence =
    recent.reduce((sum, s) => sum + Number(s.confidence_percentage || 0), 0) /
    recent.length;

  const points = recent.map((scan, index) => {
    const x =
      recent.length === 1
        ? padLeft + plotW / 2
        : padLeft + (index / (recent.length - 1)) * plotW;
    const conf = Math.max(
      0,
      Math.min(100, Number(scan.confidence_percentage || 0))
    );
    const y = padTop + ((100 - conf) / 100) * plotH;
    return { x, y, conf, scan, index };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints =
    points.length > 1
      ? `${points[0].x},${padTop + plotH} ${polylinePoints} ${points[points.length - 1].x},${padTop + plotH}`
      : "";
  const avgY = padTop + ((100 - avgConfidence) / 100) * plotH;
  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="trend-chart-wrap">
      <div className="trend-hover-banner">
        {activePoint ? (
          <>
            <span className="trend-hover-class">
              {formatClassName(activePoint.scan.predicted_class)}
            </span>
            <span className="mono trend-hover-score">
              {activePoint.conf.toFixed(2)}%
            </span>
            <span className="trend-hover-file">{activePoint.scan.filename}</span>
          </>
        ) : (
          <span className="text-muted">
            Hover any scan marker to inspect softmax score and leaf sample.
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="trend-svg"
        role="img"
        aria-label="Softmax confidence scores across recent scans"
      >
        <defs>
          <linearGradient id="agriTrendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#236b42" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#236b42" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + ((100 - tick) / 100) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                stroke="#e3dfd3"
                strokeDasharray={tick === 0 ? undefined : "3 3"}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="chart-axis-text"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        <line
          x1={padLeft}
          y1={avgY}
          x2={svgWidth - padRight}
          y2={avgY}
          stroke="#8a6239"
          strokeDasharray="5 4"
          strokeWidth="1.35"
        />

        {areaPoints && (
          <polygon points={areaPoints} fill="url(#agriTrendFill)" />
        )}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#236b42"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylinePoints}
          />
        )}

        {points.map((p, idx) => {
          const isHealthy = p.scan.predicted_class === "Tomato___healthy";
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={p.scan.id}
              className="trend-point-group"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={onSelectScan ? () => onSelectScan(p.scan) : undefined}
              style={{ cursor: onSelectScan ? "pointer" : "default" }}
            >
              <circle cx={p.x} cy={p.y} r="12" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? "6.5" : "4.8"}
                fill={isHealthy ? "#236b42" : "#b45309"}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={svgHeight - 8}
                textAnchor="middle"
                className="chart-axis-text"
              >
                #{p.index + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="trend-caption">
        <span>Showing last {recent.length} scan(s) (oldest → newest)</span>
        <span className="mono">
          Mean dashed line: {avgConfidence.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}
