import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  CloudRain,
  ExternalLink,
  Leaf,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { formatClassName, getDiseaseInfo } from "../data/diseases";

export default function TreatmentPanel({
  classId,
  onAskAgriBot,
  onSelectRelated,
  compact = false,
}) {
  const info = getDiseaseInfo(classId);
  const [activeTab, setActiveTab] = useState("overview");

  const tabs = [
    { id: "overview", label: "Symptoms & Risk" },
    { id: "treatment", label: "Management" },
    { id: "prevention", label: "Prevention & IPM" },
  ];

  return (
    <div className="treatment-panel">
      <div className="treatment-header">
        <div className="treatment-badges">
          <span
            className={`badge ${
              info.isHealthy ? "badge-healthy" : "badge-category"
            }`}
          >
            {info.category}
          </span>
          <span
            className={`badge ${
              info.severity === "Critical"
                ? "badge-critical"
                : info.severity === "High"
                ? "badge-high"
                : info.severity === "Healthy"
                ? "badge-healthy"
                : "badge-moderate"
            }`}
          >
            {info.severity === "Healthy" ? "Low Risk" : `${info.severity} Risk`}
          </span>
        </div>

        <p className="pathogen-line">
          <strong>Causal Agent:</strong> <em>{info.pathogen}</em>
        </p>
        {info.riskExplanation && (
          <p className="risk-explanation">{info.riskExplanation}</p>
        )}
        <p className="treatment-summary">{info.summary}</p>
      </div>

      {!compact && (
        <div className="treatment-tabs" role="tablist" aria-label="Guidance sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`treatment-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="treatment-grid">
        {(compact || activeTab === "overview") && (
          <>
            <div className="guidance-box">
              <div className="guidance-title">
                {info.isHealthy ? (
                  <CheckCircle2 size={15} className="text-emerald" />
                ) : (
                  <AlertTriangle size={15} className="text-amber" />
                )}
                <span>
                  {info.isHealthy ? "Healthy Indicators" : "Diagnostic Symptoms"}
                </span>
              </div>
              <ul className="guidance-list">
                {info.symptoms.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="guidance-box">
              <div className="guidance-title">
                <CloudRain size={15} className="text-emerald" />
                <span>
                  {info.isHealthy
                    ? "Supportive Growing Conditions"
                    : "Conditions Favoring Spread"}
                </span>
              </div>
              <ul className="guidance-list">
                {(info.favorableConditions || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </>
        )}

        {(compact || activeTab === "treatment") && (
          <>
            <div className={`guidance-box ${!compact ? "guidance-full" : ""}`}>
              <div className="guidance-title">
                <Stethoscope size={15} className="text-emerald" />
                <span>Immediate Field Management</span>
              </div>
              <ul className="guidance-list">
                {info.treatments.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            {info.whenToContactExpert && (
              <div className="guidance-box guidance-full guidance-expert">
                <div className="guidance-title">
                  <PhoneCall size={15} className="text-amber" />
                  <span>Extension Escalation Threshold</span>
                </div>
                <p className="expert-note">{info.whenToContactExpert}</p>
              </div>
            )}
          </>
        )}

        {(compact || activeTab === "prevention") && (
          <>
            <div className={`guidance-box ${!compact ? "guidance-full" : ""}`}>
              <div className="guidance-title">
                <ShieldCheck size={15} className="text-emerald" />
                <span>Long-Term Cultural Prevention</span>
              </div>
              <ul className="guidance-list">
                {info.prevention.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            {!compact && info.ipmGuidance?.length > 0 && (
              <div className="guidance-box guidance-full">
                <div className="guidance-title">
                  <Leaf size={15} className="text-emerald" />
                  <span>Integrated Pest Management (IPM)</span>
                </div>
                <ul className="guidance-list">
                  {info.ipmGuidance.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      {!compact && info.relatedClasses?.length > 0 && (
        <div className="related-block">
          <span className="related-label">Differential / Look-Alike Conditions:</span>
          <div className="related-chips">
            {info.relatedClasses.map((relId) =>
              onSelectRelated ? (
                <button
                  key={relId}
                  type="button"
                  className="related-chip clickable"
                  onClick={() => onSelectRelated(relId)}
                >
                  {formatClassName(relId)}
                </button>
              ) : (
                <span key={relId} className="related-chip">
                  {formatClassName(relId)}
                </span>
              )
            )}
          </div>
        </div>
      )}

      {!compact && info.references?.length > 0 && (
        <div className="references-block">
          <span className="related-label">University Extension Sources:</span>
          <div className="ref-links">
            {info.references.map((ref) => (
              <a
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ref-link"
              >
                <span>{ref.label}</span>
                <ExternalLink size={12} />
              </a>
            ))}
          </div>
        </div>
      )}

      {onAskAgriBot && (
        <div className="treatment-cta">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onAskAgriBot(info)}
          >
            <Bot size={15} />
            <span>Ask AgriBot About {info.name}</span>
          </button>
        </div>
      )}
    </div>
  );
}
