import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  Database,
  ExternalLink,
  Info,
  Loader2,
  Paperclip,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatClassName } from "../data/diseases";

const GENERAL_PROMPTS = [
  "What causes early blight on tomato leaves?",
  "How do I prevent late blight spread?",
  "What is integrated pest management (IPM)?",
  "How do I tell Septoria leaf spot apart from bacterial spot?",
  "How should tomato yellow leaf curl virus be managed?",
];

const SCAN_AWARE_PROMPTS = [
  "Explain my attached scan result and competing probabilities.",
  "What immediate actions should I take for this detected condition?",
  "What weather or greenhouse conditions favor this issue?",
  "How do I prevent recurrence next season?",
];

function renderInlineFormatting(text) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code key={idx} className="mono inline-code">
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return <em key={idx}>{token.slice(1, -1)}</em>;
    }
    return <span key={idx}>{token}</span>;
  });
}

function FormattedBotText({ text }) {
  const blocks = String(text || "").split(/\n\n+/);
  return (
    <div className="bot-rich-text">
      {blocks.map((block, blockIdx) => {
        const lines = block.split("\n").filter((l) => l.trim().length > 0);
        const isBulletList =
          lines.length > 0 && lines.every((l) => /^\s*[-*]\s+/.test(l));
        const isNumberedList =
          lines.length > 0 && lines.every((l) => /^\s*\d+\.\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={blockIdx} className="chat-list">
              {lines.map((line, i) => (
                <li key={i}>
                  {renderInlineFormatting(line.replace(/^\s*[-*]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        if (isNumberedList) {
          return (
            <ol key={blockIdx} className="chat-list">
              {lines.map((line, i) => (
                <li key={i}>
                  {renderInlineFormatting(line.replace(/^\s*\d+\.\s+/, ""))}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={blockIdx}>
            {lines.map((line, i) => (
              <span key={i}>
                {renderInlineFormatting(line)}
                {i < lines.length - 1 && <br />}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export default function AgriBotPage({
  messages,
  onSendMessage,
  onClearChat,
  isLoading,
  errorMsg,
  onRetryLast,
  activeScanContext,
  scanHistory,
  onAttachScan,
  onDetachScan,
  onNotify,
  apiHealth,
}) {
  const [draft, setDraft] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim() || isLoading) return;
    onSendMessage(draft);
    setDraft("");
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify?.("Response copied to clipboard", "success");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify?.("Unable to copy to clipboard", "error");
    }
  };

  const latestScan = scanHistory?.[0] || null;
  const agribotMode =
    apiHealth?.agribot_mode ??
    (apiHealth?.llm_configured ? "llm" : "knowledge_base");
  const isLlmMode = agribotMode === "llm";
  const prompts = activeScanContext ? SCAN_AWARE_PROMPTS : GENERAL_PROMPTS;

  return (
    <div className="agribot-shell fade-in">
      <div className="card agribot-card">
        {/* Top Bar */}
        <div className="agribot-header">
          <div className="agribot-identity">
            <div className="agribot-avatar">
              <Bot size={20} />
            </div>
            <div>
              <div className="agribot-title-row">
                <h2 className="card-title">AgriBot Agricultural Advisor</h2>
                <span className={`mode-pill ${isLlmMode ? "mode-llm" : "mode-kb"}`}>
                  {isLlmMode ? (
                    <>
                      <Sparkles size={11} /> External LLM + KB
                    </>
                  ) : (
                    <>
                      <Database size={11} /> Offline Knowledge-Base Mode
                    </>
                  )}
                </span>
              </div>
              <p className="card-subtitle">
                {isLlmMode
                  ? "External LLM enhanced · grounded in the 10-class Tomato Knowledge Base"
                  : "Built-in AI-assisted agricultural knowledge and decision-support system (no external API required)"}
              </p>
            </div>
          </div>

          <div className="agribot-header-actions">
            {messages.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClearChat}
                disabled={isLoading}
              >
                <Trash2 size={14} />
                <span>Clear Chat</span>
              </button>
            )}
          </div>
        </div>

        {/* Persistent Informational Decision-Support Notice */}
        <div className="agribot-disclaimer-bar">
          <Info size={14} />
          <span>
            <strong>Informational Decision Support:</strong> AgriBot recommendations
            are grounded in university extension resources and are not a guaranteed
            diagnosis or substitute for field/laboratory confirmation.
          </span>
        </div>

        {/* Attached Scan Context Banner */}
        <div className="scan-context-bar">
          {activeScanContext ? (
            <div className="scan-context-pill">
              {activeScanContext.thumbnail && (
                <img
                  src={activeScanContext.thumbnail}
                  alt={activeScanContext.filename}
                  className="scan-context-thumb"
                />
              )}
              <Paperclip size={14} />
              <span>
                Scan context:{" "}
                <strong>
                  {formatClassName(activeScanContext.predicted_class)}
                </strong>{" "}
                (
                <span className="mono">
                  {Number(activeScanContext.confidence_percentage).toFixed(1)}%
                </span>
                {" · "}
                {activeScanContext.filename})
              </span>
              <button
                type="button"
                className="context-detach-btn"
                onClick={onDetachScan}
                aria-label="Detach scan context"
                title="Detach scan context"
              >
                <X size={13} />
              </button>
            </div>
          ) : (
            <div className="scan-context-empty">
              <span>No leaf scan attached to this conversation.</span>
              {latestScan && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onAttachScan(latestScan)}
                >
                  <Paperclip size={13} />
                  <span>
                    Attach Latest Scan ({formatClassName(latestScan.predicted_class)})
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Messages Thread */}
        <div className="chat-thread" aria-live="polite">
          {messages.length === 0 ? (
            <div className="chat-welcome">
              <div className="empty-icon">
                <Bot size={26} />
              </div>
              <h3>Consult AgriBot on Tomato Pathology & IPM</h3>
              <p>
                Ask about leaf symptoms, favorable weather, differential
                diagnosis, cultural prevention, or attach a scan to review its
                confidence margin and competing predictions.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-bubble-row ${
                  msg.role === "user" ? "row-user" : "row-assistant"
                }`}
              >
                <div
                  className={`chat-bubble ${
                    msg.role === "user" ? "bubble-user" : "bubble-assistant"
                  }`}
                >
                  {msg.role === "assistant" && (
                    <div className="bubble-meta-top">
                      <span
                        className={`source-badge ${
                          msg.source_type === "llm"
                            ? "source-llm"
                            : "source-kb"
                        }`}
                      >
                        {msg.source_type === "llm" ? (
                          <>
                            <Sparkles size={11} /> External LLM + KB
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={11} /> Extension Knowledge Base
                          </>
                        )}
                      </span>

                      <button
                        type="button"
                        className="copy-msg-btn"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        title="Copy response"
                        aria-label="Copy response"
                      >
                        {copiedId === msg.id ? (
                          <Check size={13} />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  )}

                  {msg.role === "user" ? (
                    <p className="user-msg-text">{msg.content}</p>
                  ) : (
                    <FormattedBotText text={msg.content} />
                  )}

                  {msg.fallback_reason && (
                    <div className="fallback-note">
                      Mode note: {msg.fallback_reason}
                    </div>
                  )}

                  {msg.references && msg.references.length > 0 && (
                    <div className="chat-refs">
                      <div className="chat-refs-label">
                        Extension & University Sources:
                      </div>
                      <div className="chat-refs-list">
                        {msg.references.map((ref, idx) =>
                          ref.sources?.map((src) => (
                            <a
                              key={`${idx}-${src.url}`}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ref-link"
                            >
                              <span>{src.label}</span>
                              <ExternalLink size={11} />
                            </a>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="chat-bubble-row row-assistant">
              <div className="chat-bubble bubble-assistant typing-bubble">
                <Loader2 size={16} className="spin text-green" />
                <span>Consulting the agricultural knowledge base...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Error & Retry */}
        {errorMsg && (
          <div className="alert alert-error chat-error" role="alert">
            <AlertCircle size={17} />
            <div className="alert-body">
              <strong>Chat Request Error</strong>
              <p>{errorMsg}</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRetryLast}
              disabled={isLoading}
            >
              <RefreshCw size={13} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Suggested Prompts */}
        <div className="prompt-chips" aria-label="Suggested AgriBot questions">
          {prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="prompt-chip"
              disabled={isLoading}
              onClick={() => onSendMessage(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form className="chat-input-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              activeScanContext
                ? `Ask about ${formatClassName(activeScanContext.predicted_class)} or competing scores...`
                : "Ask about tomato leaf diseases, symptoms, weather risk, or IPM..."
            }
            maxLength={1500}
            className="chat-input"
            aria-label="Message AgriBot"
            disabled={isLoading}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading || !draft.trim()}
          >
            <Send size={15} />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
