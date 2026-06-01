export default function Navbar({ page, setPage, highContrast, setHighContrast, largeText, setLargeText }) {
  const nav = [
    { id: "home",      label: "🏠 Home" },
    { id: "camera",    label: "📷 Camera" },
    { id: "upload",    label: "📤 Upload" },
    { id: "tutor",     label: "🎓 Learn" },
    { id: "history",   label: "📚 History" },
    { id: "analytics", label: "📊 Stats" },
  ];

  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
      background: "rgba(15,15,26,0.92)",
      backdropFilter: "blur(12px)",
      borderBottom: "1px solid var(--color-border)",
      height: "64px",
      display: "flex",
      alignItems: "center",
      padding: "0 1.5rem",
      gap: "8px",
    }}>
      {/* Logo */}
      <span style={{
        fontWeight: 700, fontSize: "1.1rem",
        color: "var(--color-primary)",
        marginRight: "1rem",
        whiteSpace: "nowrap"
      }}>
        👁 BrailleVision AI
      </span>

      {/* Nav links */}
      <div style={{ display: "flex", gap: "4px", flex: 1, overflowX: "auto" }}>
        {nav.map(n => (
          <button
            key={n.id}
            onClick={() => setPage(n.id)}
            aria-current={page === n.id ? "page" : undefined}
            style={{
              padding: "6px 12px",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
              background: page === n.id ? "var(--color-primary)" : "transparent",
              color: page === n.id ? "white" : "var(--color-text-muted)",
              fontSize: "0.85rem",
              fontWeight: 500,
              whiteSpace: "nowrap",
              transition: "all 0.2s"
            }}
          >
            {n.label}
          </button>
        ))}
      </div>

      {/* Accessibility toggles */}
      <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
        <button
          onClick={() => setHighContrast(v => !v)}
          title="Toggle high contrast"
          aria-pressed={highContrast}
          style={{
            padding: "6px 10px",
            borderRadius: "8px",
            border: "1px solid var(--color-border)",
            background: highContrast ? "var(--color-primary)" : "transparent",
            color: "var(--color-text)",
            cursor: "pointer",
            fontSize: "0.8rem"
          }}
        >
          HC
        </button>
        <button
          onClick={() => setLargeText(v => !v)}
          title="Toggle large text"
          aria-pressed={largeText}
          style={{
            padding: "6px 10px",
            borderRadius: "8px",
            border: "1px solid var(--color-border)",
            background: largeText ? "var(--color-primary)" : "transparent",
            color: "var(--color-text)",
            cursor: "pointer",
            fontSize: "0.8rem"
          }}
        >
          A+
        </button>
      </div>
    </nav>
  );
}
