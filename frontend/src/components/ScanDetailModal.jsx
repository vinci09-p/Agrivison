import { Bot, Calendar, FileImage, Trash2, X } from "lucide-react";
import { getDiseaseInfo } from "../data/diseases";
import ProbabilityChart from "./ProbabilityChart";
import TreatmentPanel from "./TreatmentPanel";

export default function ScanDetailModal({
  scan,
  onClose,
  onDelete,
  onAskAgriBot,
}) {
  if (!scan) return null;

  const info = getDiseaseInfo(scan.predicted_class);

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span
              className={`badge ${
                info.isHealthy ? "badge-healthy" : "badge-critical"
              }`}
            >
              {info.isHealthy ? "Healthy Foliage" : "Disease Detected"}
            </span>
            <h2 id="scan-modal-title" className="modal-title">
              {info.name}
            </h2>
            <p className="modal-subtitle mono">{scan.predicted_class}</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close scan details"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-meta-row">
            {scan.thumbnail ? (
              <img
                src={scan.thumbnail}
                alt={scan.filename}
                className="modal-thumb"
              />
            ) : (
              <div className="modal-thumb-placeholder">
                <FileImage size={24} />
              </div>
            )}

            <div className="modal-meta-info">
              <div className="meta-pair">
                <span className="meta-label">File Name</span>
                <span className="meta-val">{scan.filename}</span>
              </div>
              <div className="meta-pair">
                <span className="meta-label">Raw Softmax Score</span>
                <span className="meta-val strong mono">
                  {Number(scan.confidence_percentage).toFixed(2)}%
                </span>
              </div>
              <div className="meta-pair">
                <span className="meta-label">Scanned At</span>
                <span className="meta-val">
                  <Calendar
                    size={13}
                    style={{ marginRight: 5, verticalAlign: "middle" }}
                  />
                  {new Date(scan.timestamp).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <section className="modal-section">
            <h3 className="section-heading">
              Class Scores (All 10 Classes)
            </h3>
            <ProbabilityChart
              classProbabilities={scan.class_probabilities}
              predictedClass={scan.predicted_class}
            />
          </section>

          <section className="modal-section">
            <h3 className="section-heading">Clinical Guidance & Management</h3>
            <TreatmentPanel classId={scan.predicted_class} compact />
          </section>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => {
              onDelete(scan.id);
              onClose();
            }}
          >
            <Trash2 size={15} />
            <span>Delete Record</span>
          </button>

          <div className="modal-footer-right">
            {onAskAgriBot && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  onAskAgriBot(scan);
                  onClose();
                }}
              >
                <Bot size={15} />
                <span>Ask AgriBot About This Scan</span>
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
