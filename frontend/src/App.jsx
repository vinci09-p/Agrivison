import { useCallback, useEffect, useState } from "react";
import { Bot } from "lucide-react";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import ScanDetailModal from "./components/ScanDetailModal";
import ToastContainer from "./components/ToastContainer";
import DashboardPage from "./pages/DashboardPage";
import ScannerPage from "./pages/ScannerPage";
import AgriBotPage from "./pages/AgriBotPage";
import LibraryPage from "./pages/LibraryPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import AboutPage from "./pages/AboutPage";
import { checkApiHealth, sendChatMessage } from "./services/api";
import {
  loadChatMessages,
  loadScanHistory,
  saveChatMessages,
  saveScanHistory,
} from "./services/storage";
import { formatClassName } from "./data/diseases";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [scanHistory, setScanHistory] = useState(() => loadScanHistory());
  const [selectedScan, setSelectedScan] = useState(null);
  const [libraryInitialDiseaseId, setLibraryInitialDiseaseId] = useState(null);

  const [apiHealth, setApiHealth] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(true);

  const [chatMessages, setChatMessages] = useState(() => loadChatMessages());
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [lastUserMessage, setLastUserMessage] = useState("");
  const [activeScanContext, setActiveScanContext] = useState(null);

  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const data = await checkApiHealth();
      setApiHealth(data);
    } catch {
      setApiHealth(null);
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const handleScanSaved = (newRecord) => {
    setScanHistory((prev) => {
      const updated = [newRecord, ...prev];
      saveScanHistory(updated);
      return updated;
    });
  };

  const handleDeleteScan = (scanId) => {
    setScanHistory((prev) => {
      const updated = prev.filter((item) => item.id !== scanId);
      saveScanHistory(updated);
      return updated;
    });
    if (activeScanContext?.id === scanId) {
      setActiveScanContext(null);
    }
    addToast("Scan record deleted", "info");
  };

  const handleClearHistory = () => {
    setScanHistory([]);
    saveScanHistory([]);
    setActiveScanContext(null);
    addToast("Scan history cleared", "info");
  };

  const handleSendChatMessage = useCallback(
    async (text, overrideScanContext = undefined) => {
      const trimmed = text.trim();
      if (!trimmed || chatLoading) return;

      const effectiveScan =
        overrideScanContext !== undefined
          ? overrideScanContext
          : activeScanContext ||
            (trimmed.toLowerCase().includes("latest scan") ? scanHistory[0] || null : null);

      if (effectiveScan && !activeScanContext) {
        setActiveScanContext(effectiveScan);
      }

      const userMsg = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
      };

      const priorHistory = chatMessages.slice(-12).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setChatMessages((prev) => {
        const next = [...prev, userMsg];
        saveChatMessages(next);
        return next;
      });
      setLastUserMessage(trimmed);
      setChatError("");
      setChatLoading(true);

      try {
        const data = await sendChatMessage({
          message: trimmed,
          history: priorHistory,
          scanContext: effectiveScan,
        });

        const botMsg = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.response,
          source_type: data.source_type,
          fallback_reason: data.fallback_reason,
          references: data.references || [],
        };

        setChatMessages((prev) => {
          const next = [...prev, botMsg];
          saveChatMessages(next);
          return next;
        });
      } catch (err) {
        setChatError(err?.message || "Unable to get a response from AgriBot.");
      } finally {
        setChatLoading(false);
      }
    },
    [activeScanContext, chatLoading, chatMessages, scanHistory]
  );

  const handleOpenAgriBotWithScan = (scanRecord) => {
    if (scanRecord) {
      setActiveScanContext(scanRecord);
      setActiveTab("agribot");
      const prompt = `Explain my scan result for ${formatClassName(
        scanRecord.predicted_class
      )} (${Number(scanRecord.confidence_percentage).toFixed(2)}%) and recommend next steps.`;
      handleSendChatMessage(prompt, scanRecord);
    } else {
      setActiveTab("agribot");
    }
  };

  const handleOpenAgriBotWithDisease = (diseaseInfo) => {
    setActiveTab("agribot");
    if (diseaseInfo?.name) {
      handleSendChatMessage(
        `Tell me about ${diseaseInfo.name}: symptoms, favorable conditions, and how to manage or prevent it.`
      );
    }
  };

  const handleClearChat = () => {
    setChatMessages([]);
    saveChatMessages([]);
    setChatError("");
    setLastUserMessage("");
    addToast("AgriBot conversation cleared", "info");
  };

  const handleOpenDiseaseGuide = (classId) => {
    setLibraryInitialDiseaseId(classId);
    setActiveTab("library");
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        scanCount={scanHistory.length}
        apiHealth={apiHealth}
        checkingHealth={checkingHealth}
        onRefreshHealth={refreshHealth}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <TopBar
          activeTab={activeTab}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onGoToScanner={() => setActiveTab("scanner")}
          onGoToAgriBot={() => setActiveTab("agribot")}
          apiHealth={apiHealth}
        />

        <main className="page-content">
          {activeTab === "dashboard" && (
            <DashboardPage
              scanHistory={scanHistory}
              onNavigate={setActiveTab}
              onSelectScan={setSelectedScan}
              onOpenAgriBot={(latest) => {
                if (latest && !activeScanContext) {
                  setActiveScanContext(latest);
                }
                setActiveTab("agribot");
              }}
            />
          )}

          {activeTab === "scanner" && (
            <ScannerPage
              onScanSaved={handleScanSaved}
              onHealthHint={refreshHealth}
              onAskAgriBot={handleOpenAgriBotWithScan}
              onOpenDiseaseGuide={handleOpenDiseaseGuide}
              onNotify={addToast}
            />
          )}

          {activeTab === "agribot" && (
            <AgriBotPage
              messages={chatMessages}
              onSendMessage={handleSendChatMessage}
              onClearChat={handleClearChat}
              isLoading={chatLoading}
              errorMsg={chatError}
              onRetryLast={() => {
                if (lastUserMessage) {
                  handleSendChatMessage(lastUserMessage);
                }
              }}
              activeScanContext={activeScanContext}
              scanHistory={scanHistory}
              onAttachScan={(scan) => {
                setActiveScanContext(scan);
                addToast(
                  `Attached scan: ${formatClassName(scan.predicted_class)}`,
                  "info"
                );
              }}
              onDetachScan={() => setActiveScanContext(null)}
              onNotify={addToast}
              apiHealth={apiHealth}
            />
          )}

          {activeTab === "library" && (
            <LibraryPage
              initialDiseaseId={libraryInitialDiseaseId}
              onClearInitialDisease={() => setLibraryInitialDiseaseId(null)}
              onAskAgriBotAboutDisease={handleOpenAgriBotWithDisease}
            />
          )}

          {activeTab === "analytics" && (
            <AnalyticsPage
              scanHistory={scanHistory}
              onSelectScan={setSelectedScan}
              onDeleteScan={handleDeleteScan}
              onClearHistory={handleClearHistory}
              onNavigateScanner={() => setActiveTab("scanner")}
              onAskAgriBotScan={handleOpenAgriBotWithScan}
              onNotify={addToast}
            />
          )}

          {activeTab === "about" && <AboutPage />}
        </main>
      </div>

      {/* Floating AgriBot Quick Launcher */}
      {activeTab !== "agribot" && (
        <button
          type="button"
          className="floating-agribot-btn"
          onClick={() => setActiveTab("agribot")}
          aria-label="Open AgriBot assistant"
          title="Ask AgriBot"
        >
          <Bot size={20} />
          <span>AgriBot</span>
        </button>
      )}

      <ScanDetailModal
        scan={selectedScan}
        onClose={() => setSelectedScan(null)}
        onDelete={handleDeleteScan}
        onAskAgriBot={handleOpenAgriBotWithScan}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
