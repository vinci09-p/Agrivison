import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  FileImage,
  Info,
  Loader2,
  RotateCcw,
  ScanSearch,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import {
  formatClassName,
  getDiseaseInfo,
  getSampleImageUrl,
} from "../data/diseases";
import {
  API_BASE_URL,
  predictLeafDisease,
  SUPPORTED_EXTENSIONS,
  validateImageFile,
} from "../services/api";
import { createThumbnailDataUrl } from "../services/storage";
import ProbabilityChart from "../components/ProbabilityChart";
import TreatmentPanel from "../components/TreatmentPanel";

const QUICK_SAMPLE_CLASSES = [
  "Tomato___Early_blight",
  "Tomato___Late_blight",
  "Tomato___Bacterial_spot",
  "Tomato___healthy",
];

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getConfidenceTier(confidencePct, marginPct) {
  if (confidencePct >= 85 && marginPct >= 20) {
    return {
      label: "High Separation",
      tone: "tier-high",
      note: "Top class leads clearly over competing classes.",
    };
  }
  if (confidencePct >= 65 && marginPct >= 10) {
    return {
      label: "Moderate Margin",
      tone: "tier-moderate",
      note: "Inspect top runner-up symptoms to confirm visually.",
    };
  }
  return {
    label: "Elevated Uncertainty",
    tone: "tier-low",
    note: "Multiple classes have close scores; verify in the field.",
  };
}

export default function ScannerPage({
  onScanSaved,
  onHealthHint,
  onAskAgriBot,
  onOpenDiseaseGuide,
  onNotify,
}) {
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [imageDimensions, setImageDimensions] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState(null);
  const [lastSavedRecord, setLastSavedRecord] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelected = (file) => {
    setErrorMsg("");
    setResult(null);
    setLastSavedRecord(null);

    const validationError = validateImageFile(file);
    if (validationError) {
      setSelectedFile(null);
      setImageDimensions(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl("");
      setErrorMsg(validationError);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);

    const probe = new Image();
    probe.onload = () => {
      setImageDimensions({ width: probe.width, height: probe.height });
    };
    probe.onerror = () => {
      setImageDimensions(null);
    };
    probe.src = objectUrl;
  };

  const handleLoadSample = async (classId) => {
    const sampleUrl = getSampleImageUrl(classId);
    if (!sampleUrl || isAnalyzing || loadingSampleId) return;

    setLoadingSampleId(classId);
    setErrorMsg("");
    try {
      const response = await fetch(sampleUrl);
      if (!response.ok) {
        throw new Error("Could not load sample leaf image.");
      }
      const blob = await response.blob();
      const fileName = `${classId.replace(/[^a-zA-Z0-9_-]/g, "_")}_sample.jpg`;
      const sampleFile = new File([blob], fileName, {
        type: blob.type || "image/jpeg",
      });
      handleFileSelected(sampleFile);
    } catch (err) {
      setErrorMsg(err?.message || "Failed to load sample leaf image.");
    } finally {
      setLoadingSampleId(null);
    }
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) handleFileSelected(file);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) handleFileSelected(file);
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
    setImageDimensions(null);
    setResult(null);
    setLastSavedRecord(null);
    setErrorMsg("");
  };

  const handleAnalyze = async () => {
    if (!selectedFile || isAnalyzing) return;

    const validationError = validateImageFile(selectedFile);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg("");

    try {
      const prediction = await predictLeafDisease(selectedFile);
      setResult(prediction);

      const thumbnail = await createThumbnailDataUrl(selectedFile);
      const historyRecord = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        timestamp: new Date().toISOString(),
        filename: prediction.filename || selectedFile.name,
        predicted_class: prediction.predicted_class,
        confidence_percentage: prediction.confidence_percentage,
        class_probabilities: prediction.class_probabilities,
        thumbnail,
      };
      setLastSavedRecord(historyRecord);
      onScanSaved(historyRecord);
      onHealthHint?.();
      onNotify?.(
        `Diagnosis logged: ${formatClassName(prediction.predicted_class)}`,
        "success"
      );
    } catch (err) {
      const message = err?.message || "Failed to analyze leaf image.";
      setErrorMsg(message);
      onNotify?.(message, "error");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const uncertaintySummary = useMemo(() => {
    if (!result?.class_probabilities) return null;
    const sorted = Object.entries(result.class_probabilities).sort(
      ([, a], [, b]) => b - a
    );
    if (sorted.length < 2) return null;
    const [topId, topProb] = sorted[0];
    const [secondId, secondProb] = sorted[1];
    const [thirdId, thirdProb] = sorted[2] || [null, 0];
    const marginPct = (topProb - secondProb) * 100;
    const isLowConfidence = result.confidence_percentage < 75 || marginPct < 15;
    return {
      topId,
      secondId,
      secondPct: secondProb * 100,
      thirdId,
      thirdPct: thirdProb * 100,
      marginPct,
      isLowConfidence,
      tier: getConfidenceTier(result.confidence_percentage, marginPct),
    };
  }, [result]);

  const diseaseInfo = result ? getDiseaseInfo(result.predicted_class) : null;

  return (
    <div className="scanner-layout fade-in">
      {/* Left Column: Visual Centerpiece Leaf Upload & Scanning Chamber */}
      <section className="card scanner-upload-card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Foliar Optical Stage</h2>
            <p className="card-subtitle">
              Drag & drop a tomato leaf photograph ({SUPPORTED_EXTENSIONS.join(", ").toUpperCase()})
            </p>
          </div>
          {selectedFile && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleClear}
              disabled={isAnalyzing}
            >
              <RotateCcw size={14} />
              <span>Clear Stage</span>
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.bmp,image/*"
          className="sr-only"
          onChange={handleInputChange}
        />

        {!previewUrl ? (
          <div
            className={`dropzone ${isDragging ? "dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label="Upload tomato leaf image by dropping or clicking"
          >
            {/* Precision optical viewfinder corners */}
            <span className="reticle tl" aria-hidden="true" />
            <span className="reticle tr" aria-hidden="true" />
            <span className="reticle bl" aria-hidden="true" />
            <span className="reticle br" aria-hidden="true" />

            <div className="dropzone-icon">
              <UploadCloud size={30} />
            </div>
            <h3 className="dropzone-title">
              {isDragging
                ? "Release to stage leaf image"
                : "Drop tomato leaf specimen here"}
            </h3>
            <p className="dropzone-hint">
              Clear, well-lit close-ups of a single leaf yield the cleanest
              MobileNetV2 classification.
            </p>
            <div className="dropzone-cta-row">
              <span className="btn btn-primary btn-sm">Browse Image File</span>
            </div>
            <div className="dropzone-specs mono">
              Target Input: 224 × 224 RGB · Rescaling Built-In
            </div>
          </div>
        ) : (
          <div className="preview-container">
            <div className="preview-frame">
              <span className="reticle tl active" aria-hidden="true" />
              <span className="reticle tr active" aria-hidden="true" />
              <span className="reticle bl active" aria-hidden="true" />
              <span className="reticle br active" aria-hidden="true" />

              <img
                src={previewUrl}
                alt={`Preview of ${selectedFile?.name || "uploaded leaf"}`}
                className="preview-image"
              />

              {isAnalyzing && (
                <div className="scan-overlay">
                  <div className="scan-grid-fx" aria-hidden="true" />
                  <div className="scan-line" aria-hidden="true" />
                  <div className="scan-overlay-badge">
                    <Loader2 size={15} className="spin" />
                    <span>Analyzing 224×224 RGB features via MobileNetV2...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="file-meta-bar">
              <div className="file-meta-name">
                <FileImage size={15} />
                <span title={selectedFile.name}>{selectedFile.name}</span>
              </div>
              <div className="file-meta-stats mono">
                <span>{formatFileSize(selectedFile.size)}</span>
                {imageDimensions && (
                  <span>
                    {imageDimensions.width} × {imageDimensions.height} px
                  </span>
                )}
              </div>
            </div>

            <div className="scanner-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzing}
              >
                Replace Specimen
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>Inspecting Leaf...</span>
                  </>
                ) : (
                  <>
                    <ScanSearch size={16} />
                    <span>Run Disease Diagnosis</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Quick Dataset Specimen Strip (Live POST /predict Demo) */}
        <div className="sample-tray">
          <div className="sample-tray-label">
            Test live inference with a PlantVillage test specimen:
          </div>
          <div className="sample-tray-grid">
            {QUICK_SAMPLE_CLASSES.map((classId) => {
              const info = getDiseaseInfo(classId);
              const thumb = getSampleImageUrl(classId);
              const busy = loadingSampleId === classId;
              return (
                <button
                  key={classId}
                  type="button"
                  className="sample-thumb-btn"
                  onClick={() => handleLoadSample(classId)}
                  disabled={isAnalyzing || Boolean(loadingSampleId)}
                  title={`Load ${info.name} test sample`}
                >
                  <img src={thumb} alt={info.name} className="sample-thumb-img" />
                  <span className="sample-thumb-name">
                    {busy ? "Loading..." : info.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} />
            <div className="alert-body">
              <strong>Upload / Inference Error</strong>
              <p>{errorMsg}</p>
            </div>
            {selectedFile && !isAnalyzing && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={handleAnalyze}
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div className="endpoint-note">
          <Sparkles size={13} />
          <span>
            Submits <code className="mono">multipart/form-data</code> (field{" "}
            <code className="mono">file</code>) to{" "}
            <code className="mono">{API_BASE_URL || "(API URL)"}/predict</code>
          </span>
        </div>
      </section>

      {/* Right Column: Clinical Diagnostic Report */}
      <section className="card scanner-results-card">
        {!result && !isAnalyzing && (
          <div className="scanner-standby">
            <div className="standby-visual">
              <img
                src="/images/tomato-canopy.jpg"
                alt="Healthy tomato leaf canopy"
                className="standby-img"
              />
              <div className="standby-scrim" />
              <div className="standby-badge">
                <ScanSearch size={18} />
                <span>MobileNetV2 Diagnostic Engine Ready</span>
              </div>
            </div>

            <div className="standby-body">
              <h3>Awaiting Leaf Specimen</h3>
              <p>
                Stage a tomato leaf photo on the left—either your own image or a
                PlantVillage test sample—and click{" "}
                <strong>Run Disease Diagnosis</strong>.
              </p>
              <div className="standby-checklist">
                <div className="standby-item">
                  <span className="standby-step mono">01</span>
                  <span>Predicted class across 10 tomato conditions</span>
                </div>
                <div className="standby-item">
                  <span className="standby-step mono">02</span>
                  <span>Visual confidence gauge & top competing predictions</span>
                </div>
                <div className="standby-item">
                  <span className="standby-step mono">03</span>
                  <span>Symptoms, treatment & IPM protocols grounded in extension science</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {isAnalyzing && !result && (
          <div
            className="skeleton-stack"
            aria-busy="true"
            aria-label="Analyzing leaf image"
          >
            <div className="skeleton skeleton-hero" />
            <div className="skeleton skeleton-bar" />
            <div className="skeleton skeleton-bar" />
            <div className="skeleton skeleton-bar short" />
            <div className="skeleton skeleton-box" />
          </div>
        )}

        {result && diseaseInfo && (
          <div className="results-stack fade-in">
            {/* Primary Diagnosis Card */}
            <div
              className={`diagnosis-hero ${
                diseaseInfo.isHealthy ? "hero-healthy" : "hero-disease"
              }`}
            >
              <div className="diagnosis-hero-left">
                <span
                  className={`badge ${
                    diseaseInfo.isHealthy ? "badge-healthy" : "badge-critical"
                  }`}
                >
                  {diseaseInfo.isHealthy ? (
                    <>
                      <CheckCircle2 size={13} /> Healthy Foliage
                    </>
                  ) : (
                    <>
                      <AlertCircle size={13} /> {diseaseInfo.category} · {diseaseInfo.severity} Risk
                    </>
                  )}
                </span>
                <h2 className="diagnosis-name">{diseaseInfo.name}</h2>
                <p className="diagnosis-agent">
                  <em>{diseaseInfo.pathogen}</em>
                </p>
                <p className="diagnosis-raw mono">{result.predicted_class}</p>
              </div>

              <div className="confidence-box">
                <div className="confidence-label">Raw Softmax Score</div>
                <div className="confidence-score mono">
                  {result.confidence_percentage.toFixed(2)}%
                </div>
                <div className="confidence-bar-track">
                  <div
                    className={`confidence-bar-fill ${
                      diseaseInfo.isHealthy ? "fill-healthy" : "fill-primary"
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, result.confidence_percentage)
                      )}%`,
                    }}
                  />
                </div>
                {uncertaintySummary && (
                  <span className={`confidence-tier ${uncertaintySummary.tier.tone}`}>
                    {uncertaintySummary.tier.label}
                  </span>
                )}
              </div>
            </div>

            {/* Scanner Action Buttons */}
            <div className="result-action-bar">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onAskAgriBot?.(lastSavedRecord || result)}
              >
                <Bot size={15} />
                <span>Ask AgriBot About This Result</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenDiseaseGuide?.(result.predicted_class)}
              >
                <BookOpen size={15} />
                <span>Open Disease Guide</span>
              </button>
            </div>

            {/* Top Competing Predictions & Uncertainty Guidance */}
            {uncertaintySummary && (
              <div
                className={`uncertainty-card ${
                  uncertaintySummary.isLowConfidence
                    ? "uncertainty-warn"
                    : "uncertainty-info"
                }`}
              >
                <div className="uncertainty-head">
                  <Info size={16} />
                  <strong>
                    {uncertaintySummary.isLowConfidence
                      ? "Competing Predictions — Elevated Uncertainty"
                      : "Top Competing Predictions & Margin"}
                  </strong>
                </div>

                <div className="competing-grid">
                  <div className="competing-item">
                    <span className="competing-rank">2nd Match</span>
                    <span className="competing-name">
                      {formatClassName(uncertaintySummary.secondId)}
                    </span>
                    <span className="competing-val mono">
                      {uncertaintySummary.secondPct.toFixed(2)}%
                    </span>
                  </div>
                  {uncertaintySummary.thirdId && (
                    <div className="competing-item">
                      <span className="competing-rank">3rd Match</span>
                      <span className="competing-name">
                        {formatClassName(uncertaintySummary.thirdId)}
                      </span>
                      <span className="competing-val mono">
                        {uncertaintySummary.thirdPct.toFixed(2)}%
                      </span>
                    </div>
                  )}
                  <div className="competing-item">
                    <span className="competing-rank">Lead Margin</span>
                    <span className="competing-name">
                      {uncertaintySummary.tier.note}
                    </span>
                    <span className="competing-val mono">
                      +{uncertaintySummary.marginPct.toFixed(2)} pts
                    </span>
                  </div>
                </div>

                <p className="uncertainty-sub">
                  Raw softmax confidence is an uncalibrated neural score—not a
                  statistical guarantee. Use this output as decision support and
                  confirm severe symptoms with an extension advisor.
                </p>
              </div>
            )}

            <div className="results-section">
              <h3 className="section-heading">
                All 10 Class Softmax Scores
              </h3>
              <ProbabilityChart
                classProbabilities={result.class_probabilities}
                predictedClass={result.predicted_class}
              />
            </div>

            <div className="results-section">
              <h3 className="section-heading">
                Pathology Profile, Treatment & Prevention
              </h3>
              <TreatmentPanel
                classId={result.predicted_class}
                onAskAgriBot={() => onAskAgriBot?.(lastSavedRecord || result)}
                onSelectRelated={(relId) => onOpenDiseaseGuide?.(relId)}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
