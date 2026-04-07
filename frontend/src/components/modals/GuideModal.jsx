import ModalOverlay from "./ModalOverlay";

export default function GuideModal({ guide, onClose }) {
  return (
    <ModalOverlay onClose={onClose}>
      <div style={{ background: "#0D1420", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, width: "100%", maxWidth: 660, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 40px 120px rgba(0,0,0,0.9)" }}>
        {guide.image_url && (
          <div style={{ height: 200, position: "relative", overflow: "hidden", borderRadius: "20px 20px 0 0" }}>
            <img src={guide.image_url} alt={guide.title} onError={e => e.target.parentElement.style.display = "none"} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.6)" }} />
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${guide.color}18, rgba(13,20,32,0.7))` }} />
            <div style={{ position: "absolute", bottom: 14, left: 18, right: 18, display: "flex", justifyContent: "space-between" }}>
              <span style={{ padding: "4px 12px", borderRadius: 20, background: "rgba(13,20,32,0.8)", backdropFilter: "blur(8px)", fontSize: 10, fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase", color: guide.color }}>{guide.category}</span>
              <span style={{ padding: "3px 9px", borderRadius: 9, background: "rgba(13,20,32,0.75)", backdropFilter: "blur(6px)", fontSize: 10, color: "rgba(232,244,240,0.4)" }}>{guide.read_time_min} мин</span>
            </div>
          </div>
        )}
        <div style={{ padding: "24px 28px 32px" }}>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
            <button onClick={onClose} style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 7, color: "rgba(255,255,255,0.5)", width: 30, height: 30, cursor: "pointer", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: "#E8F4F0", lineHeight: 1.3, letterSpacing: -0.4, marginBottom: 10 }}>{guide.title}</h2>
          <p style={{ color: "rgba(232,244,240,0.4)", fontSize: 13, lineHeight: 1.75, marginBottom: 24 }}>{guide.summary}</p>
          {guide.sections?.map((sec, i) => (
            <div key={i} style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: guide.color, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 20, height: 20, borderRadius: 6, background: `${guide.color}18`, border: `1px solid ${guide.color}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                {sec.title}
              </h3>
              <p style={{ color: "rgba(232,244,240,0.45)", fontSize: 13, lineHeight: 1.8, paddingLeft: 28 }}>{sec.body}</p>
              {sec.steps && (
                <div style={{ paddingLeft: 28, marginTop: 8 }}>
                  {sec.steps.map((s, j) => (
                    <div key={j} style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                      <span style={{ color: guide.color, fontSize: 11, flexShrink: 0, marginTop: 2 }}>→</span>
                      <span style={{ color: "rgba(232,244,240,0.45)", fontSize: 12, lineHeight: 1.7 }}>{s}</span>
                    </div>
                  ))}
                </div>
              )}
              {sec.warning && (
                <div style={{ marginTop: 10, padding: "9px 13px 9px 28px", background: "rgba(245,158,11,0.05)", border: "1px solid rgba(245,158,11,0.18)", borderRadius: 8, display: "flex", gap: 7 }}>
                  <span style={{ color: "#F59E0B", flexShrink: 0 }}>⚠</span>
                  <span style={{ fontSize: 11, color: "rgba(245,158,11,0.72)", lineHeight: 1.65 }}>{sec.warning}</span>
                </div>
              )}
              {sec.tip && (
                <div style={{ marginTop: 10, padding: "9px 13px 9px 28px", background: "rgba(0,212,180,0.04)", border: "1px solid rgba(0,212,180,0.15)", borderRadius: 8, display: "flex", gap: 7 }}>
                  <span style={{ color: "#00D4B4", flexShrink: 0 }}>💡</span>
                  <span style={{ fontSize: 11, color: "rgba(0,212,180,0.65)", lineHeight: 1.65 }}>{sec.tip}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </ModalOverlay>
  );
}
