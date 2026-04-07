import { GUIDES_DATA } from "../constants";
import { CARD, BORDER, TEXT, MUTED } from "../theme";

export default function GuidesPage({ onOpenGuide }) {
  return (
    <div style={{ paddingTop: 80, flex: 1, display: "flex", flexDirection: "column" }}>
      <div style={{ position: "relative", borderBottom: "1px solid rgba(40,80,200,0.12)", padding: "46px 48px 38px", background: "rgba(3,7,20,0.65)", backdropFilter: "blur(4px)" }}>
        <style>{`@keyframes guidesShimmer{0%{background-position:200% center}100%{background-position:-200% center}}`}</style>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundImage: "linear-gradient(90deg, transparent 0%, rgba(96,165,250,0.5) 30%, rgba(96,165,250,0.9) 50%, rgba(96,165,250,0.5) 70%, transparent 100%)", backgroundSize: "200% 100%", animation: "guidesShimmer 4s linear infinite" }}/>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ fontSize: 9, color: "#60A5FA", fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12, opacity: 0.65 }}>Обучение</div>
          <h1 style={{ fontFamily: "var(--cs-font)", fontSize: 32, fontWeight: 900, letterSpacing: -0.8, color: TEXT, margin: "0 0 6px" }}>Руководства и гайды</h1>
          <p style={{ color: MUTED, fontSize: 14, margin: 0 }}>Всё что нужно для комфортного обмена</p>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 48px 70px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 16 }}>
          {GUIDES_DATA.map(g => (
            <div
              key={g.id}
              onClick={() => onOpenGuide(g)}
              style={{ borderRadius: 16, overflow: "hidden", background: CARD, border: `1px solid ${BORDER}`, cursor: "pointer", transition: "all 0.2s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = g.color + "40"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{ height: 160, position: "relative", overflow: "hidden" }}>
                <img src={g.image_url} alt={g.title} onError={e => { e.target.parentElement.style.background = `${g.color}08`; e.target.style.display = "none"; }} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.55)" }}/>
                <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg,${g.color}14,transparent 55%)` }}/>
                <div style={{ position: "absolute", bottom: 12, left: 16, right: 16, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ padding: "3px 10px", borderRadius: 20, background: "rgba(7,9,15,0.78)", backdropFilter: "blur(8px)", fontSize: 9, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: g.color }}>{g.category}</span>
                  <span style={{ padding: "2px 8px", borderRadius: 8, background: "rgba(7,9,15,0.65)", backdropFilter: "blur(6px)", fontSize: 9, color: MUTED }}>{g.read_time_min} мин</span>
                </div>
              </div>
              <div style={{ padding: "16px 20px 22px" }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: TEXT, marginBottom: 8, letterSpacing: -0.2, lineHeight: 1.3 }}>{g.title}</h3>
                <p style={{ color: MUTED, fontSize: 12, lineHeight: 1.7, marginBottom: 12 }}>{g.summary}</p>
                <div style={{ display: "flex", alignItems: "center", gap: 4, color: g.color, fontSize: 11, fontWeight: 600 }}>
                  Читать руководство <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M2 5.5h7M6 2l3.5 3.5L6 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
