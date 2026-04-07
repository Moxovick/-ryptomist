import ModalOverlay from "./ModalOverlay";
import { CAT_COLORS, CAT_LABELS } from "../../constants";

export default function NewsModal({ item, onClose }) {
  const cc = CAT_COLORS[item.category] || "#00D4B4";
  return (
    <ModalOverlay onClose={onClose}>
      <div style={{ background: "#0D1420", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, width: "100%", maxWidth: 700, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 40px 120px rgba(0,0,0,0.9)" }}>
        {item.image_url && (
          <div style={{ height: 260, position: "relative", overflow: "hidden", borderRadius: "20px 20px 0 0" }}>
            <img src={item.image_url} alt={item.title} onError={e => e.target.parentElement.style.display = "none"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 40%, #0D1420 100%)" }} />
          </div>
        )}
        <div style={{ padding: "24px 28px 32px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ padding: "3px 10px", borderRadius: 20, background: `${cc}18`, border: `1px solid ${cc}35`, fontSize: 10, fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase", color: cc }}>
                {CAT_LABELS[item.category] || item.category}
              </span>
              <span style={{ fontSize: 11, color: "rgba(232,244,240,0.3)" }}>{item.date_label}</span>
              {item.source && <span style={{ fontSize: 11, color: "rgba(232,244,240,0.2)" }}>· {item.source}</span>}
            </div>
            <button onClick={onClose} style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 7, color: "rgba(255,255,255,0.5)", width: 30, height: 30, cursor: "pointer", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: "#E8F4F0", lineHeight: 1.3, letterSpacing: -0.4, marginBottom: 16 }}>{item.title}</h2>
          <div style={{ color: "rgba(232,244,240,0.5)", fontSize: 14, lineHeight: 1.85, whiteSpace: "pre-line" }}>{item.body}</div>
          {item.source_url && (
            <a href={item.source_url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 20, padding: "9px 18px", background: "rgba(0,212,180,0.08)", border: "1px solid rgba(0,212,180,0.25)", borderRadius: 9, color: "#00D4B4", fontSize: 12, fontWeight: 600, textDecoration: "none" }}>
              Читать оригинал <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M1.5 5.5h8M6 2l3.5 3.5L6 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </a>
          )}
        </div>
      </div>
    </ModalOverlay>
  );
}
