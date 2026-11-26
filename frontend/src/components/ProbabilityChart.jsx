import { formatClassName } from "../data/diseases";

export default function ProbabilityChart({ classProbabilities, predictedClass }) {
  const entries = Object.entries(classProbabilities || {}).sort(
    ([, a], [, b]) => b - a
  );

  if (entries.length === 0) {
    return null;
  }

  return (
    <div className="prob-chart-wrap">
      <div className="prob-list" role="list" aria-label="All 10 class softmax scores">
        {entries.map(([classId, prob], idx) => {
          const pct = Math.max(0, Math.min(100, prob * 100));
          const isTop = classId === predictedClass;
          const isRunnerUp = !isTop && idx <= 2 && pct >= 1.0;
          const isHealthy = classId === "Tomato___healthy";

          return (
            <div
              key={classId}
              className={`prob-row ${isTop ? "prob-row-top" : ""}`}
              role="listitem"
            >
              <div className="prob-row-header">
                <span className="prob-label">
                  <span className="prob-rank mono">{String(idx + 1).padStart(2, "0")}</span>
                  <span>{formatClassName(classId)}</span>
                  {isTop && <span className="prob-top-tag">Primary Match</span>}
                  {isRunnerUp && (
                    <span className="prob-runner-tag">Competing</span>
                  )}
                </span>
                <span className="prob-value mono">{pct.toFixed(2)}%</span>
              </div>
              <div className="prob-track">
                <div
                  className={`prob-fill ${
                    isTop
                      ? isHealthy
                        ? "fill-healthy"
                        : "fill-primary"
                      : isRunnerUp
                      ? "fill-runner"
                      : "fill-muted"
                  }`}
                  style={{ width: `${Math.max(pct, pct > 0 ? 1.2 : 0)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="prob-footnote">
        Values reflect raw MobileNetV2 softmax outputs across all 10 classes—not calibrated clinical probabilities.
      </p>
    </div>
  );
}
