import { useState, useRef } from "react";
import ResultPanel from "../components/ResultPanel";

const API = "http://localhost:8000";

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setResult(null);
    setError("");

    if (f.type.startsWith("image/")) {
      const url = URL.createObjectURL(f);
      setPreview(url);
    } else {
      setPreview(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) {
      setFile(f);
      if (f.type.startsWith("image/")) setPreview(URL.createObjectURL(f));
      setResult(null);
      setError("");
    }
  };

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API}/api/recognize`, {
        method: "POST",
        body: formData
      });

      if (!res.ok) throw new Error("Recognition failed");

      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError("Recognition failed. Make sure the backend server is running.");
    }
    setLoading(false);
  };

  return (
    <div className="section">
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>
        📤 Upload Image
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: "1.5rem" }}>
        Upload a photo of physical Braille paper, book page, or a scanned document.
      </p>

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Upload area — click or drag file here"
        onKeyDown={e => e.key === "Enter" && inputRef.current?.click()}
        style={{
          border: "2px dashed var(--color-primary)",
          borderRadius: "var(--radius-lg)",
          padding: "2.5rem",
          textAlign: "center",
          cursor: "pointer",
          background: file ? "var(--color-bg-glass)" : "transparent",
          transition: "all 0.2s",
          marginBottom: "1.5rem"
        }}
      >
        {preview ? (
          <img
            src={preview}
            alt="Preview of uploaded Braille image"
            style={{ maxHeight: "300px", maxWidth: "100%", borderRadius: "8px" }}
          />
        ) : (
          <>
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📷</div>
            <p style={{ fontSize: "1rem", color: "var(--color-text-muted)" }}>
              {file ? file.name : "Click or drag & drop a Braille image here"}
            </p>
            <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginTop: "8px" }}>
              Supports: JPG, PNG, WEBP, BMP (max 20MB)
            </p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          style={{ display: "none" }}
          aria-hidden="true"
        />
      </div>

      {/* Action */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <button
          onClick={handleSubmit}
          disabled={!file || loading}
          className="btn btn-primary"
          style={{ fontSize: "1rem" }}
        >
          {loading ? (
            <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Recognizing...</>
          ) : (
            "🔍 Recognize Braille"
          )}
        </button>
        {file && (
          <button onClick={() => { setFile(null); setPreview(null); setResult(null); setError(""); }}
            className="btn btn-outline">
            Clear
          </button>
        )}
      </div>

      {error && (
        <div style={{
          marginTop: "1rem",
          padding: "1rem",
          background: "rgba(226,75,74,0.1)",
          border: "1px solid var(--color-danger)",
          borderRadius: "8px",
          color: "var(--color-danger)"
        }}>
          ⚠️ {error}
        </div>
      )}

      <ResultPanel result={result} onClear={() => setResult(null)} />
    </div>
  );
}
