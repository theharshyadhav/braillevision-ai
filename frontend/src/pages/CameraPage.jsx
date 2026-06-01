import { useState, useRef, useEffect, useCallback } from "react";
import ResultPanel from "../components/ResultPanel";

const API = "http://localhost:8000";
const SCAN_INTERVAL_MS = 1500;   // scan every 1.5 seconds

export default function CameraPage() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const intervalRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [active, setActive] = useState(false);
  const [result, setResult] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [hint, setHint] = useState("Click 'Start Camera' to begin");
  const [facingMode, setFacingMode] = useState("environment");  // rear camera

  // ─── Start camera ──────────────────────────────────────────────────────────
  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      videoRef.current.srcObject = mediaStream;
      setStream(mediaStream);
      setActive(true);
      setHint("Camera active — scanning for Braille...");
      startScanning();
    } catch (err) {
      setHint("Camera access denied. Please allow camera permissions.");
    }
  };

  // ─── Stop camera ───────────────────────────────────────────────────────────
  const stopCamera = () => {
    if (stream) stream.getTracks().forEach(t => t.stop());
    clearInterval(intervalRef.current);
    setStream(null);
    setActive(false);
    setHint("Camera stopped");
  };

  // ─── Capture frame and send to API ─────────────────────────────────────────
  const captureAndScan = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || scanning) return;
    const video = videoRef.current;
    if (video.readyState < 2) return;

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

    setScanning(true);
    try {
      const res = await fetch(`${API}/api/recognize-frame`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl })
      });
      const data = await res.json();

      if (data.text && data.text.trim()) {
        setResult(data);
        generateHint(data);
      } else {
        setHint("No Braille detected — aim camera at Braille text");
      }
    } catch {
      setHint("Backend not running. Start the Python server first.");
    }
    setScanning(false);
  }, [scanning]);

  const startScanning = useCallback(() => {
    intervalRef.current = setInterval(captureAndScan, SCAN_INTERVAL_MS);
  }, [captureAndScan]);

  // ─── Generate guided hints ─────────────────────────────────────────────────
  const generateHint = (data) => {
    if (data.confidence > 0.8) {
      setHint(`✅ Reading clearly — ${data.cell_count} Braille cells detected`);
    } else if (data.confidence > 0.5) {
      setHint("⚠️ Move closer and ensure good lighting");
    } else {
      setHint("🔍 Align the Braille text in the center of the frame");
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // ─── Re-start scanning when captureAndScan updates ─────────────────────────
  useEffect(() => {
    if (active) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(captureAndScan, SCAN_INTERVAL_MS);
    }
    return () => clearInterval(intervalRef.current);
  }, [captureAndScan, active]);

  return (
    <div className="section">
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>
        📷 Live Camera
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: "1.5rem" }}>
        Point your camera at physical Braille — detection happens automatically.
      </p>

      {/* Controls */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "1rem", flexWrap: "wrap" }}>
        {!active ? (
          <button onClick={startCamera} className="btn btn-primary">
            ▶ Start Camera
          </button>
        ) : (
          <button onClick={stopCamera} className="btn btn-danger">
            ■ Stop Camera
          </button>
        )}

        <button
          onClick={() => setFacingMode(f => f === "environment" ? "user" : "environment")}
          className="btn btn-outline"
          disabled={active}
          title="Flip camera"
        >
          🔄 Flip Camera
        </button>

        {active && (
          <button onClick={captureAndScan} className="btn btn-accent" disabled={scanning}>
            {scanning ? "Scanning..." : "📸 Manual Scan"}
          </button>
        )}
      </div>

      {/* Hint bar */}
      <div style={{
        background: "var(--color-bg-glass)",
        border: "1px solid var(--color-border)",
        borderRadius: "8px",
        padding: "0.75rem 1rem",
        marginBottom: "1rem",
        fontSize: "0.9rem",
        display: "flex",
        alignItems: "center",
        gap: "8px"
      }}>
        {scanning && <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />}
        {hint}
      </div>

      {/* Camera feed */}
      <div style={{ position: "relative", borderRadius: "12px", overflow: "hidden",
        background: "#000", marginBottom: "1.5rem",
        border: "2px solid " + (active ? "var(--color-primary)" : "var(--color-border)") }}>
        <video
          ref={videoRef}
          autoPlay playsInline muted
          style={{ width: "100%", maxHeight: "480px", objectFit: "cover", display: "block" }}
          aria-label="Camera feed"
        />
        {/* Overlay crosshair */}
        {active && (
          <div style={{
            position: "absolute", inset: 0, pointerEvents: "none",
            border: "2px solid rgba(127,119,221,0.4)",
            margin: "20%",
            borderRadius: "8px"
          }} />
        )}
      </div>

      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Results */}
      <ResultPanel result={result} onClear={() => setResult(null)} />
    </div>
  );
}
