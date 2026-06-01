import { useState, useEffect } from "react";

const API = "http://localhost:8000";

export default function HomePage({ setPage }) {
  const [stats, setStats] = useState({ total_scans: 0, average_confidence: 0, total_cells_recognized: 0 });

  useEffect(() => {
    fetch(`${API}/api/analytics`)
      .then(r => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <div className="section" style={{ textAlign: "center" }}>
      {/* Hero */}
      <div style={{ padding: "3rem 0 2rem", maxWidth: "680px", margin: "0 auto" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>👁</div>
        <h1 style={{
          fontSize: "clamp(2rem, 5vw, 3.5rem)",
          fontWeight: 700,
          background: "linear-gradient(135deg, #7F77DD 0%, #1D9E75 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          lineHeight: 1.2,
          marginBottom: "1.25rem"
        }}>
          Turn Braille Into Speech Instantly
        </h1>
        <p style={{
          fontSize: "1.15rem",
          color: "var(--color-text-muted)",
          lineHeight: 1.7,
          marginBottom: "2rem"
        }}>
          BrailleVision AI uses computer vision and AI to read physical Braille from your camera
          or uploaded images — then speaks it aloud in real time.
        </p>

        {/* Primary action buttons */}
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap", marginBottom: "1.5rem" }}>
          <button
            onClick={() => setPage("camera")}
            className="btn btn-primary"
            style={{ fontSize: "1.1rem", padding: "0.9rem 2rem" }}
            aria-label="Start live camera mode"
          >
            📷 Start Live Camera
          </button>
          <button
            onClick={() => setPage("upload")}
            className="btn btn-accent"
            style={{ fontSize: "1.1rem", padding: "0.9rem 2rem" }}
            aria-label="Upload an image"
          >
            📤 Upload Image
          </button>
        </div>

        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={() => setPage("tutor")} className="btn btn-outline">🎓 Learn Braille</button>
          <button onClick={() => setPage("history")} className="btn btn-outline">📚 View History</button>
        </div>
      </div>

      {/* Live stats */}
      <div className="grid-4" style={{ maxWidth: "700px", margin: "0 auto 3rem" }}>
        <div className="stat-card">
          <div className="stat-num">{stats.total_scans ?? 0}</div>
          <div className="stat-label">Total Scans</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{Math.round((stats.average_confidence ?? 0) * 100)}%</div>
          <div className="stat-label">Avg Accuracy</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{stats.total_cells_recognized ?? 0}</div>
          <div className="stat-label">Cells Read</div>
        </div>
        <div className="stat-card">
          <div className="stat-num">{stats.languages_used ?? 0}</div>
          <div className="stat-label">Languages</div>
        </div>
      </div>

      {/* Feature cards */}
      <div className="grid-3" style={{ maxWidth: "900px", margin: "0 auto 3rem", textAlign: "left" }}>
        {[
          { icon: "🔴", title: "Live Detection", desc: "Point camera at Braille. AI detects dots, groups cells, and reads aloud in under 1 second." },
          { icon: "🧠", title: "AI Correction", desc: "LLaMA 3 via Groq corrects recognition errors and improves sentence quality automatically." },
          { icon: "🌐", title: "10+ Languages", desc: "Translate recognized Braille into Hindi, Spanish, French, German, Arabic, and more." },
          { icon: "🎓", title: "Braille Tutor", desc: "Learn Braille alphabet, numbers, and contractions with interactive quizzes and gamification." },
          { icon: "📶", title: "Works Offline", desc: "Core recognition and speech work without internet — essential for rural and low-connectivity use." },
          { icon: "♿", title: "Fully Accessible", desc: "Voice navigation, keyboard shortcuts, high contrast mode, and large text for all users." },
        ].map(f => (
          <div key={f.title} className="card" style={{ padding: "1.25rem" }}>
            <div style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>{f.icon}</div>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.4rem" }}>{f.title}</h3>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Emergency mode big button */}
      <div style={{ maxWidth: "500px", margin: "0 auto" }}>
        <button
          onClick={() => setPage("camera")}
          style={{
            width: "100%",
            padding: "1.75rem",
            background: "var(--color-danger)",
            border: "none",
            borderRadius: "var(--radius-lg)",
            color: "white",
            fontSize: "1.5rem",
            fontWeight: 700,
            cursor: "pointer",
            letterSpacing: "0.02em"
          }}
          aria-label="Emergency mode - start scanning immediately"
        >
          🆘 Emergency: Scan Now
        </button>
        <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginTop: "8px" }}>
          One tap — instantly opens camera and starts reading
        </p>
      </div>
    </div>
  );
}
