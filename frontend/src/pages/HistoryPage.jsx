import { useState, useEffect } from "react";
import TTSPlayer from "../components/TTSPlayer";

const API = "http://localhost:8000";

export function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/history`);
      const data = await res.json();
      setHistory(data.history || []);
    } catch { setHistory([]); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    await fetch(`${API}/api/history/${id}`, { method: "DELETE" });
    setHistory(h => h.filter(x => x.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const filtered = history.filter(h =>
    h.recognized_text?.toLowerCase().includes(search.toLowerCase())
  );

  const confidenceClass = (c) => c > 0.8 ? "confidence-high" : c > 0.5 ? "confidence-medium" : "confidence-low";

  return (
    <div className="section">
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>
        📚 Scan History
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: "1.5rem" }}>
        All previous Braille scans stored locally.
      </p>

      <input
        placeholder="🔍 Search history..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        style={{ marginBottom: "1.5rem", maxWidth: "400px" }}
        aria-label="Search history"
      />

      {loading && <div className="spinner" />}

      {!loading && filtered.length === 0 && (
        <p style={{ color: "var(--color-text-muted)" }}>No scans yet. Start scanning Braille to build your history.</p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {filtered.map(h => (
          <div
            key={h.id}
            className="card"
            style={{ cursor: "pointer", border: selected?.id === h.id ? "1px solid var(--color-primary)" : undefined }}
            onClick={() => setSelected(s => s?.id === h.id ? null : h)}
            role="button"
            tabIndex={0}
            aria-expanded={selected?.id === h.id}
            onKeyDown={e => e.key === "Enter" && setSelected(s => s?.id === h.id ? null : h)}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: "0.95rem", marginBottom: "4px", lineHeight: 1.5 }}>
                  {h.recognized_text?.slice(0, 120) || "Empty scan"}
                  {(h.recognized_text?.length || 0) > 120 ? "..." : ""}
                </p>
                <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
                  {h.created_at?.slice(0, 16)} · {h.cell_count} cells ·{" "}
                  <span className={confidenceClass(h.confidence)}>
                    {Math.round((h.confidence || 0) * 100)}% confidence
                  </span>
                </p>
              </div>
              <button
                onClick={e => { e.stopPropagation(); handleDelete(h.id); }}
                className="btn btn-outline"
                style={{ fontSize: "0.8rem", padding: "4px 10px" }}
                aria-label={`Delete scan ${h.id}`}
              >
                🗑
              </button>
            </div>

            {selected?.id === h.id && (
              <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--color-border)" }}>
                <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, marginBottom: "1rem" }}>
                  {h.recognized_text}
                </p>
                <TTSPlayer text={h.recognized_text} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default HistoryPage;

export function AnalyticsPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/analytics`)
      .then(r => r.json())
      .then(setStats)
      .catch(() => setStats({}));
  }, []);

  if (!stats) return <div className="section"><div className="spinner" /></div>;

  return (
    <div className="section">
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>
        📊 Analytics
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: "2rem" }}>
        Your BrailleVision usage overview.
      </p>

      <div className="grid-4" style={{ marginBottom: "2rem" }}>
        {[
          { label: "Total Scans", value: stats.total_scans ?? 0, icon: "📷" },
          { label: "Avg Accuracy", value: `${Math.round((stats.average_confidence ?? 0) * 100)}%`, icon: "🎯" },
          { label: "Cells Read", value: stats.total_cells_recognized ?? 0, icon: "⬛" },
          { label: "Languages", value: stats.languages_used ?? 0, icon: "🌐" },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div style={{ fontSize: "1.5rem", marginBottom: "4px" }}>{s.icon}</div>
            <div className="stat-num">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem" }}>About BrailleVision AI</h2>
        <p style={{ color: "var(--color-text-muted)", lineHeight: 1.8 }}>
          BrailleVision AI uses OpenCV for dot detection, pattern matching for cell decoding,
          Groq LLaMA 3 for AI correction, MyMemory for translation, and the browser's
          Web Speech API for free text-to-speech. All core features work offline.
        </p>
      </div>
    </div>
  );
}
