import { STATIC_NEWS, CAT_COLORS, CAT_LABELS } from "../constants";
import { CARD, BORDER, ACCENT, TEXT, MUTED, DIM } from "../theme";

export default function NewsPage({ news, onOpenNews }) {
  const displayNews = news.length ? news : STATIC_NEWS;

  return (
    <div style={{ paddingTop: 80, flex: 1, display: "flex", flexDirection: "column" }}>
      <div style={{ position: "relative", borderBottom: "1px solid rgba(40,80,200,0.12)", padding: "46px 48px 38px", background: "rgba(3,7,20,0.65)", backdropFilter: "blur(4px)" }}>
        <style>{`@keyframes newsShimmer{0%{background-position:200% center}100%{background-position:-200% center}}`}</style>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundImage: `linear-gradient(90deg, transparent 0%, ${ACCENT}50 30%, ${ACCENT}90 50%, ${ACCENT}50 70%, transparent 100%)`, backgroundSize: "200% 100%", animation: "newsShimmer 4s linear infinite" }}/>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ fontSize: 9, color: ACCENT, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12, opacity: 0.65 }}>Новости</div>
          <h1 style={{ fontFamily: "var(--cs-font)", fontSize: 32, fontWeight: 900, letterSpacing: -0.8, color: TEXT, margin: 0 }}>Крипторынок сегодня</h1>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 48px 70px" }}>
        {/* Featured + side */}
        <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 14, marginBottom: 14 }}>
          {displayNews[0] && (() => {
            const n = displayNews[0];
            const cc = CAT_COLORS[n.category] || ACCENT;
            return (
              <div
                onClick={() => onOpenNews(n)}
                style={{ borderRadius: 16, overflow: "hidden", background: CARD, border: `1px solid ${BORDER}`, cursor: "pointer", transition: "all 0.2s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(0,212,180,0.3)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.transform = "none"; }}
              >
                <div style={{ height: 240, overflow: "hidden", position: "relative" }}>
                  <img src={n.image_url} alt={n.title} onError={e => { e.target.parentElement.style.background = "rgba(0,212,180,0.05)"; e.target.style.display = "none"; }} style={{ width: "100%", height: "100%", objectFit: "cover" }}/>
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom,transparent 30%,rgba(7,9,15,0.9) 100%)" }}/>
                  <div style={{ position: "absolute", top: 14, left: 16 }}>
                    <span style={{ padding: "3px 10px", borderRadius: 20, background: `${cc}22`, border: `1px solid ${cc}45`, fontSize: 9, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: cc }}>
                      {CAT_LABELS[n.category] || n.category}
                    </span>
                  </div>
                </div>
                <div style={{ padding: "18px 22px 24px" }}>
                  <div style={{ fontSize: 10, color: MUTED, marginBottom: 8 }}>{n.date_label}{n.source && ` · ${n.source}`}</div>
                  <h2 style={{ fontSize: 18, fontWeight: 800, color: TEXT, marginBottom: 10, lineHeight: 1.3, letterSpacing: -0.3 }}>{n.title}</h2>
                  <p style={{ color: MUTED, fontSize: 13, lineHeight: 1.7, margin: "0 0 12px" }}>{n.summary}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, color: ACCENT, fontSize: 11, fontWeight: 600 }}>
                    Читать полностью <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M2 5.5h7M6 2l3.5 3.5L6 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                </div>
              </div>
            );
          })()}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {displayNews.slice(1, 4).map((n, i) => {
              const cc = CAT_COLORS[n.category] || ACCENT;
              return (
                <div
                  key={n.id || i}
                  onClick={() => onOpenNews(n)}
                  style={{ display: "flex", borderRadius: 12, overflow: "hidden", background: CARD, border: `1px solid ${BORDER}`, cursor: "pointer", transition: "all 0.18s", flex: 1 }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(0,212,180,0.25)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = BORDER}
                >
                  <div style={{ width: 100, flexShrink: 0, overflow: "hidden" }}>
                    <img src={n.image_url} alt={n.title} onError={e => { e.target.parentElement.style.background = `${cc}09`; e.target.style.display = "none"; }} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.7)" }}/>
                  </div>
                  <div style={{ padding: "12px 14px", flex: 1 }}>
                    <div style={{ display: "flex", gap: 5, alignItems: "center", marginBottom: 5 }}>
                      <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: cc }}>{CAT_LABELS[n.category] || n.category}</span>
                      <span style={{ fontSize: 9, color: DIM }}>· {n.date_label}</span>
                    </div>
                    <h3 style={{ fontSize: 12, fontWeight: 700, color: TEXT, lineHeight: 1.4, margin: "0 0 5px" }}>{n.title}</h3>
                    <p style={{ color: MUTED, fontSize: 10, lineHeight: 1.6, margin: 0, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{n.summary}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Grid of remaining */}
        {displayNews.length > 4 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
            {displayNews.slice(4).map((n, i) => {
              const cc = CAT_COLORS[n.category] || ACCENT;
              return (
                <div
                  key={n.id || i}
                  onClick={() => onOpenNews(n)}
                  style={{ borderRadius: 12, overflow: "hidden", background: CARD, border: `1px solid ${BORDER}`, cursor: "pointer", transition: "all 0.18s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(0,212,180,0.25)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.transform = "none"; }}
                >
                  <div style={{ height: 120, overflow: "hidden" }}>
                    <img src={n.image_url} alt={n.title} onError={e => { e.target.parentElement.style.background = `${cc}08`; e.target.style.display = "none"; }} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.65)" }}/>
                  </div>
                  <div style={{ padding: "12px 14px 16px" }}>
                    <div style={{ display: "flex", gap: 5, alignItems: "center", marginBottom: 6 }}>
                      <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: cc }}>{CAT_LABELS[n.category] || n.category}</span>
                      <span style={{ fontSize: 9, color: DIM }}>· {n.date_label}</span>
                    </div>
                    <h3 style={{ fontSize: 12, fontWeight: 700, color: TEXT, lineHeight: 1.35, margin: "0 0 5px" }}>{n.title}</h3>
                    <p style={{ color: MUTED, fontSize: 10, lineHeight: 1.6, margin: 0, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{n.summary}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
