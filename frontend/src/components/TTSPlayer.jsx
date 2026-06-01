import { useState, useRef, useEffect } from "react";

/**
 * TTSPlayer - Uses browser's Web Speech API (completely free, no API key)
 * Supports: play/pause, speed, voice selection, rewind, skip sentence
 */
export default function TTSPlayer({ text }) {
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [speed, setSpeed] = useState(1.0);
  const [playing, setPlaying] = useState(false);
  const [currentSentence, setCurrentSentence] = useState(0);
  const utterRef = useRef(null);

  // Split into sentences for sentence-level control
  const sentences = text
    ? text.match(/[^.!?\n]+[.!?\n]?/g)?.filter(s => s.trim()) || [text]
    : [];

  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length) {
        setVoices(v);
        // Prefer a female English voice
        const preferred = v.find(x => x.lang.startsWith("en") && x.name.toLowerCase().includes("female"))
          || v.find(x => x.lang.startsWith("en"))
          || v[0];
        setSelectedVoice(preferred);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const speak = (fromSentence = 0) => {
    window.speechSynthesis.cancel();
    if (!text || sentences.length === 0) return;

    const toSpeak = sentences.slice(fromSentence).join(" ");
    const utter = new SpeechSynthesisUtterance(toSpeak);
    utter.voice = selectedVoice;
    utter.rate = speed;
    utter.pitch = 1;

    utter.onstart = () => setPlaying(true);
    utter.onend = () => { setPlaying(false); setCurrentSentence(0); };
    utter.onerror = () => setPlaying(false);

    // Track sentence progress
    utter.onboundary = (e) => {
      if (e.name === "sentence") {
        setCurrentSentence(prev => Math.min(prev + 1, sentences.length - 1));
      }
    };

    utterRef.current = utter;
    window.speechSynthesis.speak(utter);
    setCurrentSentence(fromSentence);
    setPlaying(true);
  };

  const pause = () => {
    window.speechSynthesis.pause();
    setPlaying(false);
  };

  const resume = () => {
    window.speechSynthesis.resume();
    setPlaying(true);
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setPlaying(false);
    setCurrentSentence(0);
  };

  const rewindSentence = () => {
    const target = Math.max(0, currentSentence - 1);
    setCurrentSentence(target);
    speak(target);
  };

  const skipSentence = () => {
    const target = Math.min(sentences.length - 1, currentSentence + 1);
    setCurrentSentence(target);
    speak(target);
  };

  if (!text) return null;

  return (
    <div className="tts-player" role="region" aria-label="Speech player">
      {/* Play controls */}
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <button className="btn btn-outline" onClick={rewindSentence} title="Previous sentence" aria-label="Previous sentence">⏮</button>

        {!playing ? (
          <button className="btn btn-primary" onClick={() => speak(currentSentence)} title="Play" aria-label="Play">
            ▶ Play
          </button>
        ) : (
          <button className="btn btn-outline" onClick={pause} title="Pause" aria-label="Pause">
            ⏸ Pause
          </button>
        )}

        {!playing && currentSentence > 0 && (
          <button className="btn btn-outline" onClick={resume} title="Resume" aria-label="Resume">
            ▶ Resume
          </button>
        )}

        <button className="btn btn-outline" onClick={skipSentence} title="Next sentence" aria-label="Next sentence">⏭</button>
        <button className="btn btn-danger" onClick={stop} title="Stop" aria-label="Stop" style={{ padding: "0.75rem 1rem" }}>■</button>
      </div>

      {/* Speed control */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <label style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>Speed:</label>
        <input
          type="range" min="0.5" max="2" step="0.25" value={speed}
          onChange={e => setSpeed(parseFloat(e.target.value))}
          style={{ width: "80px" }}
          aria-label="Speech speed"
        />
        <span style={{ fontSize: "0.85rem", minWidth: "32px" }}>{speed}x</span>
      </div>

      {/* Voice selector */}
      {voices.length > 0 && (
        <select
          value={selectedVoice?.name || ""}
          onChange={e => setSelectedVoice(voices.find(v => v.name === e.target.value))}
          style={{ width: "auto", fontSize: "0.85rem" }}
          aria-label="Select voice"
        >
          {voices.filter(v => v.lang.startsWith("en")).map(v => (
            <option key={v.name} value={v.name}>{v.name}</option>
          ))}
        </select>
      )}

      {/* Progress */}
      {sentences.length > 1 && (
        <div style={{ width: "100%", marginTop: "4px" }}>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(currentSentence / sentences.length) * 100}%` }}
            />
          </div>
          <p style={{ fontSize: "0.78rem", color: "var(--color-text-muted)", marginTop: "4px" }}>
            Sentence {currentSentence + 1} of {sentences.length}
          </p>
        </div>
      )}
    </div>
  );
}
