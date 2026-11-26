import { Award, Bot, Cpu, Database, Layers, Server } from "lucide-react";

const DATASET_STATS = [
  { label: "Raw Downloaded Images (PlantVillage raw/color)", value: "18,160" },
  { label: "Corrupted / Unreadable Images", value: "0" },
  { label: "Redundant Duplicate Copies Removed (SHA-256)", value: "14" },
  { label: "Cleaned Unique Usable Images", value: "18,146" },
  { label: "Training Split (~70%, seed=42)", value: "12,703" },
  { label: "Validation Split (~15%, seed=42)", value: "2,723" },
  { label: "Test Split (~15%, seed=42)", value: "2,720" },
];

export default function AboutPage() {
  return (
    <div className="about-stack fade-in">
      <section className="about-hero">
        <div className="farm-eyebrow">
          <span>B.Tech Final-Year Capstone Research</span>
        </div>
        <h1>AgriVision — Tomato Leaf Disease Detection & Advisory</h1>
        <p>
          AgriVision integrates a transfer-learned <strong>MobileNetV2</strong>{" "}
          classifier, a FastAPI inference and extension-grounded AgriBot backend,
          and a precision agritech workspace across 10 PlantVillage tomato
          categories (9 diseases/pests plus healthy foliage).
        </p>
      </section>

      {/* Verified Test Set Benchmarks */}
      <section className="card benchmark-card">
        <div className="about-card-head">
          <div className="about-icon">
            <Award size={18} />
          </div>
          <div>
            <h3>Held-Out Test Set Evaluation Results</h3>
            <p className="card-subtitle">
              Evaluated on the stratified 2,720-image held-out test split (10 tomato classes)
            </p>
          </div>
        </div>

        <div className="benchmark-grid">
          <div className="benchmark-metric">
            <div className="benchmark-label">Held-Out Test Accuracy</div>
            <div className="benchmark-value mono">91.91%</div>
          </div>
          <div className="benchmark-metric">
            <div className="benchmark-label">Held-Out Macro F1-Score</div>
            <div className="benchmark-value mono">89.67%</div>
          </div>
        </div>
      </section>

      <div className="about-grid">
        <section className="card">
          <div className="about-card-head">
            <div className="about-icon">
              <Cpu size={18} />
            </div>
            <h3>MobileNetV2 Model Architecture</h3>
          </div>
          <ul className="guidance-list">
            <li>
              <strong>Backbone:</strong> MobileNetV2 transfer learning exported
              as a Keras <code className="mono">.keras</code> model.
            </li>
            <li>
              <strong>Input Pipeline:</strong> Uploaded images are validated
              with Pillow, converted to RGB, resized to{" "}
              <code className="mono">224×224</code>, and passed as{" "}
              <code className="mono">float32</code> arrays in{" "}
              <code className="mono">0–255</code>.
            </li>
            <li>
              <strong>Built-in Normalization:</strong> The saved Keras model
              contains its own <code className="mono">Rescaling</code> layer
              mapping <code className="mono">0–255</code> to{" "}
              <code className="mono">-1</code> to{" "}
              <code className="mono">1</code>.
            </li>
            <li>
              <strong>Outputs:</strong> Predicted class label, raw softmax score
              percentage, and all 10 class probabilities preserving{" "}
              <code className="mono">class_names.json</code> order.
            </li>
          </ul>
        </section>

        <section className="card">
          <div className="about-card-head">
            <div className="about-icon">
              <Database size={18} />
            </div>
            <h3>PlantVillage Dataset & Preparation</h3>
          </div>
          <div className="spec-table">
            {DATASET_STATS.map((row) => (
              <div key={row.label} className="spec-row">
                <span className="spec-label">{row.label}</span>
                <span className="spec-val mono">{row.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="about-card-head">
          <div className="about-icon">
            <Layers size={18} />
          </div>
          <h3>End-to-End Inference & AgriBot Pipeline</h3>
        </div>
        <div className="pipeline-steps">
          <div className="pipeline-step">
            <div className="step-num mono">1</div>
            <div>
              <strong>Upload & Client Validation</strong>
              <p>
                React validates file format and submits{" "}
                <code className="mono">multipart/form-data</code> (field{" "}
                <code className="mono">file</code>) to{" "}
                <code className="mono">POST /predict</code>.
              </p>
            </div>
          </div>
          <div className="pipeline-step">
            <div className="step-num mono">2</div>
            <div>
              <strong>FastAPI & Pillow Preprocessing</strong>
              <p>
                FastAPI verifies image integrity with Pillow, converts to RGB,
                and resizes to <code className="mono">224×224</code>.
              </p>
            </div>
          </div>
          <div className="pipeline-step">
            <div className="step-num mono">3</div>
            <div>
              <strong>Single-Load Keras Inference</strong>
              <p>
                <code className="mono">mobilenetv2_best.keras</code> is loaded
                once on FastAPI startup via lifespan initialization.
              </p>
            </div>
          </div>
          <div className="pipeline-step">
            <div className="step-num mono">4</div>
            <div>
              <strong>Offline-Ready AgriBot Decision Support</strong>
              <p>
                <code className="mono">POST /chat</code> runs in knowledge-base
                mode by default for fast, offline, university-extension-grounded
                guidance.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="card about-tech-note">
        <div className="about-card-head">
          <div className="about-icon">
            <Bot size={18} />
          </div>
          <h3>Responsible AI & Diagnostic Disclaimer</h3>
        </div>
        <p className="about-paragraph">
          <Server size={14} style={{ marginRight: 6, verticalAlign: "-2px" }} />
          All live scan predictions come directly from the loaded Keras model,
          and raw softmax percentages are uncalibrated scores rather than true
          clinical probabilities. Image classification and AgriBot guidance are
          decision-support tools and not a substitute for field inspection or
          extension laboratory confirmation.
        </p>
      </section>
    </div>
  );
}
