import { useState } from "react";

export default function FaqItem({ question, answer }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          width: "100%", padding: "18px 0", background: "none", border: "none",
          cursor: "pointer", color: "#E8F4F0", fontSize: 14, fontWeight: 500,
          textAlign: "left", gap: 14, fontFamily: "var(--cs-font)",
        }}
      >
        <span>{question}</span>
        <span style={{
          color: open ? "#00D4B4" : "rgba(255,255,255,0.2)",
          transition: "all 0.2s",
          transform: open ? "rotate(45deg)" : "none",
          flexShrink: 0, fontSize: 22,
        }}>+</span>
      </button>
      <div style={{ maxHeight: open ? 300 : 0, overflow: "hidden", transition: "max-height 0.35s ease" }}>
        <p style={{ color: "rgba(232,244,240,0.45)", fontSize: 13, lineHeight: 1.75, paddingBottom: 18, margin: 0 }}>
          {answer}
        </p>
      </div>
    </div>
  );
}
