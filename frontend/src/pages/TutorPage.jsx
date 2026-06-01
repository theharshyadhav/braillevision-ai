import { useState } from "react";

// Braille alphabet with dot positions for visualization
const BRAILLE_ALPHABET = {
  a: [1], b: [1,2], c: [1,4], d: [1,4,5], e: [1,5],
  f: [1,2,4], g: [1,2,4,5], h: [1,2,5], i: [2,4], j: [2,4,5],
  k: [1,3], l: [1,2,3], m: [1,3,4], n: [1,3,4,5], o: [1,3,5],
  p: [1,2,3,4], q: [1,2,3,4,5], r: [1,2,3,5], s: [2,3,4], t: [2,3,4,5],
  u: [1,3,6], v: [1,2,3,6], w: [2,4,5,6], x: [1,3,4,6], y: [1,3,4,5,6], z: [1,3,5,6]
};

const NUMBERS = {
  "1": [1], "2": [1,2], "3": [1,4], "4": [1,4,5], "5": [1,5],
  "6": [1,2,4], "7": [1,2,4,5], "8": [1,2,5], "9": [2,4], "0": [2,4,5]
};

function BrailleCell({ dots, size = 48 }) {
  const DOT_POSITIONS = {
    1: [0.25, 0.17], 4: [0.75, 0.17],
    2: [0.25, 0.50], 5: [0.75, 0.50],
    3: [0.25, 0.83], 6: [0.75, 0.83]
  };
  const r = size * 0.12;

  return (
    <svg width={size} height={size * 1.4} viewBox={`0 0 ${size} ${size * 1.4}`}
      aria-hidden="true" style={{ overflow: "visible" }}>
      <rect x="2" y="2" width={size - 4} height={size * 1.4 - 4} rx="6"
        fill="none" stroke="var(--color-border)" strokeWidth="1" />
      {[1,2,3,4,5,6].map(dot => {
        const [px, py] = DOT_POSITIONS[dot];
        const active = dots.includes(dot);
        return (
          <circle
            key={dot}
            cx={size * px}
            cy={size * 1.4 * py}
            r={r}
            fill={active ? "var(--color-primary)" : "var(--color-bg-card)"}
            stroke={active ? "var(--color-primary-dark)" : "var(--color-border)"}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}

export default function TutorPage() {
  const [mode, setMode] = useState("alphabet");
  const [selected, setSelected] = useState("a");
  const [quizActive, setQuizActive] = useState(false);
  const [quizChar, setQuizChar] = useState("a");
  const [quizInput, setQuizInput] = useState("");
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });
  const [quizFeedback, setQuizFeedback] = useState("");

  const currentData = mode === "numbers" ? NUMBERS : BRAILLE_ALPHABET;
  const chars = Object.keys(currentData);

  const speak = (text) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(`The letter ${text}`);
      window.speechSynthesis.speak(utter);
    }
  };

  const startQuiz = () => {
    const randomChar = chars[Math.floor(Math.random() * chars.length)];
    setQuizChar(randomChar);
    setQuizInput("");
    setQuizFeedback("");
    setQuizActive(true);
  };

  const checkAnswer = () => {
    const correct = quizInput.toLowerCase().trim() === quizChar;
    setQuizScore(s => ({
      correct: s.correct + (correct ? 1 : 0),
      total: s.total + 1
    }));
    setQuizFeedback(correct ? "✅ Correct!" : `❌ That was "${quizChar.toUpperCase()}"`);
    setTimeout(() => {
      const randomChar = chars[Math.floor(Math.random() * chars.length)];
      setQuizChar(randomChar);
      setQuizInput("");
      setQuizFeedback("");
    }, 1200);
  };

  return (
    <div className="section">
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>
        🎓 Braille Learning Tutor
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: "1.5rem" }}>
        Learn to read and recognize Braille cells interactively.
      </p>

      {/* Mode selector */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "2rem", flexWrap: "wrap" }}>
        {["alphabet", "numbers"].map(m => (
          <button key={m} onClick={() => { setMode(m); setSelected(Object.keys(m === "numbers" ? NUMBERS : BRAILLE_ALPHABET)[0]); }}
            className={`btn ${mode === m ? "btn-primary" : "btn-outline"}`}>
            {m === "alphabet" ? "🔤 Alphabet" : "🔢 Numbers"}
          </button>
        ))}
        <button onClick={quizActive ? () => setQuizActive(false) : startQuiz}
          className={`btn ${quizActive ? "btn-danger" : "btn-accent"}`}>
          {quizActive ? "⏹ Stop Quiz" : "🧩 Start Quiz"}
        </button>
      </div>

      {/* Quiz mode */}
      {quizActive && (
        <div className="card" style={{ textAlign: "center", marginBottom: "2rem" }}>
          <p style={{ color: "var(--color-text-muted)", marginBottom: "1rem" }}>
            Score: {quizScore.correct}/{quizScore.total} — What {mode === "numbers" ? "number" : "letter"} is this?
          </p>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "1.5rem" }}>
            <BrailleCell dots={currentData[quizChar]} size={72} />
          </div>
          {quizFeedback && (
            <p style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem",
              color: quizFeedback.startsWith("✅") ? "var(--color-success)" : "var(--color-danger)" }}>
              {quizFeedback}
            </p>
          )}
          <div style={{ display: "flex", gap: "8px", justifyContent: "center", maxWidth: "300px", margin: "0 auto" }}>
            <input
              value={quizInput}
              onChange={e => setQuizInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && checkAnswer()}
              placeholder={`Type the ${mode === "numbers" ? "number" : "letter"}...`}
              maxLength={1}
              style={{ textAlign: "center", fontSize: "1.2rem" }}
              aria-label="Your answer"
              autoFocus
            />
            <button onClick={checkAnswer} className="btn btn-primary" disabled={!quizInput.trim()}>
              Check
            </button>
          </div>
          {quizScore.total > 0 && (
            <div className="progress-bar" style={{ marginTop: "1rem" }}>
              <div className="progress-fill" style={{ width: `${(quizScore.correct / quizScore.total) * 100}%` }} />
            </div>
          )}
        </div>
      )}

      {/* Selected character detail */}
      {!quizActive && (
        <div style={{ display: "flex", gap: "1.5rem", marginBottom: "2rem", flexWrap: "wrap", alignItems: "flex-start" }}>
          <div className="card" style={{ textAlign: "center", minWidth: "160px" }}>
            <BrailleCell dots={currentData[selected]} size={80} />
            <p style={{ fontSize: "2.5rem", fontWeight: 700, marginTop: "0.5rem", color: "var(--color-primary)" }}>
              {selected.toUpperCase()}
            </p>
            <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
              Dots: {currentData[selected].join(", ")}
            </p>
            <button onClick={() => speak(selected)} className="btn btn-outline" style={{ marginTop: "0.75rem", width: "100%" }}>
              🔊 Hear it
            </button>
          </div>

          <div className="card" style={{ flex: 1, minWidth: "200px" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1rem" }}>
              Dot Pattern Guide
            </h3>
            <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.8 }}>
              A Braille cell is a 2×3 grid of 6 dot positions:<br />
              <strong style={{ color: "var(--color-text)" }}>Left column:</strong> dots 1 (top), 2 (mid), 3 (bottom)<br />
              <strong style={{ color: "var(--color-text)" }}>Right column:</strong> dots 4 (top), 5 (mid), 6 (bottom)
            </p>
            <div style={{ marginTop: "1rem", padding: "0.75rem",
              background: "var(--color-bg)", borderRadius: "8px",
              fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
              For <strong style={{ color: "var(--color-text)" }}>{selected.toUpperCase()}</strong>:{" "}
              Active dots are{" "}
              <strong style={{ color: "var(--color-primary)" }}>
                {currentData[selected].join(", ")}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Full alphabet grid */}
      {!quizActive && (
        <div>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "1rem" }}>
            {mode === "numbers" ? "Numbers 0–9" : "Alphabet A–Z"}
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {chars.map(c => (
              <button
                key={c}
                onClick={() => { setSelected(c); speak(c); }}
                aria-pressed={selected === c}
                aria-label={`Braille cell for ${c.toUpperCase()}`}
                style={{
                  background: selected === c ? "var(--color-bg-glass)" : "var(--color-bg-card)",
                  border: selected === c ? "2px solid var(--color-primary)" : "1px solid var(--color-border)",
                  borderRadius: "10px",
                  padding: "8px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                  minWidth: "60px"
                }}
              >
                <BrailleCell dots={currentData[c]} size={36} />
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text)" }}>
                  {c.toUpperCase()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
