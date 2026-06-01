import { useState } from "react";
import TTSPlayer from "./TTSPlayer";

const API = "http://localhost:8000";

export default function ResultPanel({ result, onClear }) {
  const [translated, setTranslated] = useState("");
  const [translatingTo, setTranslatingTo] = useState("hi");
  const [translating, setTranslating] = useState(false);
  const [corrected, setCorrected] = useState("");
  const [correcting, setCorrecting] = useState(false);
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [activeTab, setActiveTab] = useState("text");

  if (!result) return null;

  const confidenceClass = result.confidence > 0.8 ? "confidence-high"
    : result.confidence > 0.5 ? "confidence-medium"
    : "confidence-low";

  const handleTranslate = async () => {
    setTranslating(true);
    try {
      const res = await fetch(`${API}/api/translate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: result.text, target: translatingTo })
      });
      const data = await res.json();
      setTranslated(data.translated || "");
    } catch { setTranslated("Translation failed."); }
    setTranslating(false);
  };

  const handleCorrect = async () => {
    setCorrecting(true);
    try {
      const res = await fetch(`${API}/api/correct`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: result.text })
      });
      const data = await res.json();
      setCorrected(data.corrected || "");
    } catch { setCorrected("AI correction unavailable."); }
    setCorrecting(false);
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const res = await fetch(`${API}/api/summarize`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: result.text })
      });
      const data = await res.json();
      setSummary(data.summary || "");
    } catch { setSummary("Summarization unavailable."); }
    setSummarizing(false);
  };

  const handleAsk = async () => {
    if (!question.trim()) return;
    setAsking(true);
    try {
      const res = await fetch(`${API}/api/ask`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: result.text, question })
      });
      const data = await res.json();
      setAnswer(data.answer || "");
    } catch { setAnswer("AI unavailable."); }
    setAsking(false);
  };

  const handleExport = async (type) => {
    const res = await fetch(`${API}/api/export/${type}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: result.text, title: "BrailleVision Scan" })
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `braillevision_export.${type}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const TABS = ["text", "translate", "ai", "export"];

  return (
    <div className="card" style={{ marginTop: "1.5rem" }}>
      {/* Stats row */}
      <div className="grid-4" style={{ marginBottom: "1.5rem" }}>
        <div className="stat-card">
          <div className="stat-num">{result.words ?? 0}</div>
          <div className="stat-label">Words</div>
        </div>
        <div className="stat-card">
          <div className={`stat-num ${confidenceClass}`}>
            {Math.round((result.confidence ?? 0) * 100)}%
          </div>
          <div className="stat-label">Accuracy</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{result.cell_count ?? 0}</div>
          <div className="stat-label">Cells</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{result.processing_ms ?? 0}ms</div>
          <div className="stat-label">Speed</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "1rem", flexWrap: "wrap" }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`btn ${activeTab === t ? "btn-primary" : "btn-outline"}`}
            style={{ padding: "6px 16px", fontSize: "0.875rem" }}>
            {t === "text" ? "📝 Text" : t === "translate" ? "🌐 Translate" : t === "ai" ? "🤖 AI Tools" : "💾 Export"}
          </button>
        ))}
        {onClear && (
          <button onClick={onClear} className="btn btn-outline"
            style={{ marginLeft: "auto", padding: "6px 16px", fontSize: "0.875rem" }}>
            🗑 Clear
          </button>
        )}
      </div>

      {/* Tab: Text */}
      {activeTab === "text" && (
        <div>
          <div style={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            borderRadius: "8px",
            padding: "1.25rem",
            fontSize: "1.1rem",
            lineHeight: 1.8,
            minHeight: "100px",
            marginBottom: "1rem",
            whiteSpace: "pre-wrap"
          }}>
            {result.text || <span style={{ color: "var(--color-text-muted)" }}>No text detected</span>}
          </div>
          <TTSPlayer text={result.text} />
        </div>
      )}

      {/* Tab: Translate */}
      {activeTab === "translate" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <select value={translatingTo} onChange={e => setTranslatingTo(e.target.value)}
              style={{ width: "auto" }}>
              <option value="hi">Hindi</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
              <option value="de">German</option>
              <option value="ar">Arabic</option>
              <option value="bn">Bengali</option>
              <option value="ta">Tamil</option>
            </select>
            <button onClick={handleTranslate} className="btn btn-primary" disabled={translating}>
              {translating ? "Translating..." : "🌐 Translate"}
            </button>
          </div>
          {translated && (
            <>
              <div style={{
                background: "var(--color-bg)",
                border: "1px solid var(--color-border)",
                borderRadius: "8px",
                padding: "1.25rem",
                lineHeight: 1.8,
                direction: translatingTo === "ar" ? "rtl" : "ltr"
              }}>
                {translated}
              </div>
              <TTSPlayer text={translated} />
            </>
          )}
        </div>
      )}

      {/* Tab: AI Tools */}
      {activeTab === "ai" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* AI Correction */}
          <div>
            <button onClick={handleCorrect} className="btn btn-accent" disabled={correcting}>
              {correcting ? "Correcting..." : "✨ AI Correct Text"}
            </button>
            {corrected && (
              <div style={{ marginTop: "0.75rem", background: "var(--color-bg)", borderRadius: "8px",
                border: "1px solid var(--color-border)", padding: "1rem" }}>
                <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginBottom: "6px" }}>AI Corrected:</p>
                {corrected}
              </div>
            )}
          </div>

          {/* Summary */}
          <div>
            <button onClick={handleSummarize} className="btn btn-outline" disabled={summarizing}>
              {summarizing ? "Summarizing..." : "📋 Summarize Document"}
            </button>
            {summary && (
              <div style={{ marginTop: "0.75rem", background: "var(--color-bg)", borderRadius: "8px",
                border: "1px solid var(--color-border)", padding: "1rem" }}>
                <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginBottom: "6px" }}>Summary:</p>
                <div style={{ whiteSpace: "pre-wrap" }}>{summary}</div>
              </div>
            )}
          </div>

          {/* Q&A */}
          <div>
            <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted)", marginBottom: "8px" }}>Ask about this document:</p>
            <div style={{ display: "flex", gap: "8px" }}>
              <input value={question} onChange={e => setQuestion(e.target.value)}
                placeholder="e.g. What is this document about?"
                onKeyDown={e => e.key === "Enter" && handleAsk()} />
              <button onClick={handleAsk} className="btn btn-primary" disabled={asking}
                style={{ whiteSpace: "nowrap" }}>
                {asking ? "..." : "Ask"}
              </button>
            </div>
            {answer && (
              <div style={{ marginTop: "0.75rem", background: "var(--color-bg)", borderRadius: "8px",
                border: "1px solid var(--color-border)", padding: "1rem" }}>
                <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginBottom: "6px" }}>Answer:</p>
                {answer}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Export */}
      {activeTab === "export" && (
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <button onClick={() => handleExport("pdf")} className="btn btn-primary">📄 Export PDF</button>
          <button onClick={() => handleExport("txt")} className="btn btn-outline">📝 Export TXT</button>
          <button onClick={() => handleExport("docx")} className="btn btn-outline">📋 Export DOCX</button>
          <button
            onClick={() => navigator.clipboard.writeText(result.text)}
            className="btn btn-outline">
            📋 Copy Text
          </button>
        </div>
      )}
    </div>
  );
}
