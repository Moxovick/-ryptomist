import { PAGE } from "../constants";
import { CARD, BORDER, ACCENT, TEXT, MUTED } from "../theme";
import GlowCard from "../components/ui/GlowCard";
import ScrollReveal from "../components/ui/ScrollReveal";

export default function AboutPage({ siteName, goTo }) {
  return (
    <div style={{ paddingTop: 80, flex: 1, display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ position: "relative", borderBottom: "1px solid rgba(40,80,200,0.14)", padding: "46px 48px 38px", background: "rgba(3,7,20,0.65)", backdropFilter: "blur(4px)" }}>
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 2,
          backgroundImage: `linear-gradient(90deg, transparent 0%, ${ACCENT}50 30%, ${ACCENT}90 50%, ${ACCENT}50 70%, transparent 100%)`,
          backgroundSize: "200% 100%", animation: "abtShimmer 4s linear infinite",
        }}/>
        <style>{`@keyframes abtShimmer{0%{background-position:200% center}100%{background-position:-200% center}}`}</style>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div style={{ fontSize: 9, color: ACCENT, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12, opacity: 0.65 }}>О нас</div>
          <h1 style={{ fontFamily: "var(--cs-font)", fontSize: 36, fontWeight: 900, letterSpacing: -1, color: TEXT, margin: "0 0 16px" }}>О сервисе</h1>
          <p style={{ color: MUTED, fontSize: 15, lineHeight: 1.8, maxWidth: 560 }}>
            {siteName} — автоматический сервис обмена криптовалют без регистрации, KYC и скрытых комиссий.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "48px 48px 70px" }}>
        {/* Stats */}
        <ScrollReveal variant="fadeUp">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 1, borderRadius: 16, overflow: "hidden", marginBottom: 48 }}>
            {[{ v: "500K+", l: "Обменов" }, { v: "5 лет", l: "На рынке" }, { v: "150+", l: "Стран" }, { v: "99.7%", l: "Uptime" }].map((s, i) => (
              <GlowCard key={i} style={{ padding: "24px 20px", background: CARD, border: `1px solid ${BORDER}`, textAlign: "center", borderRadius: 0 }} glowColor="rgba(0,212,180,0.09)" radius={0}>
                <div style={{ fontSize: 26, fontWeight: 900, color: TEXT, letterSpacing: -0.5, marginBottom: 4 }}>{s.v}</div>
                <div style={{ fontSize: 11, color: MUTED }}>{s.l}</div>
              </GlowCard>
            ))}
          </div>
        </ScrollReveal>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 40 }}>
          <ScrollReveal variant="fadeLeft">
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: TEXT, marginBottom: 14, letterSpacing: -0.3 }}>Наша миссия</h2>
              <p style={{ color: MUTED, fontSize: 13, lineHeight: 1.85, marginBottom: 12 }}>
                Мы создали {siteName} с одной целью: сделать обмен криптовалют максимально простым, быстрым и доступным для каждого — без лишних шагов и барьеров.
              </p>
              <p style={{ color: MUTED, fontSize: 13, lineHeight: 1.85 }}>
                Каждый обмен происходит автоматически — от момента получения ваших средств до отправки на ваш кошелёк проходит в среднем 5–15 минут.
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal variant="fadeRight">
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { l: "Автоматическая обработка", d: "Никаких операторов — только алгоритмы" },
                { l: "Non-custodial",             d: "Мы не держим ваши средства лишней секунды" },
                { l: "10+ бирж",                  d: "Лучший курс из всех доступных источников" },
              ].map((f, i) => (
                <GlowCard key={i} style={{ display: "flex", gap: 12, padding: "14px 16px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, transition: "border-color 0.2s" }} glowColor="rgba(0,212,180,0.08)" radius={12}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(0,212,180,0.25)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = BORDER}>
                  <div style={{ width: 3, background: ACCENT, borderRadius: 2, flexShrink: 0 }}/>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: TEXT, marginBottom: 2 }}>{f.l}</div>
                    <div style={{ fontSize: 12, color: MUTED }}>{f.d}</div>
                  </div>
                </GlowCard>
              ))}
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal variant="scaleIn">
          <GlowCard
            style={{ padding: "24px 28px", background: "rgba(0,212,180,0.05)", border: "1px solid rgba(0,212,180,0.18)", borderRadius: 14, display: "flex", justifyContent: "space-between", alignItems: "center", transition: "border-color 0.2s, box-shadow 0.2s" }}
            glowColor="rgba(0,212,180,0.07)"
            radius={14}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(0,212,180,0.35)"; e.currentTarget.style.boxShadow = "0 0 30px rgba(0,212,180,0.1)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(0,212,180,0.18)"; e.currentTarget.style.boxShadow = "none"; }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: TEXT, marginBottom: 4 }}>Готовы обменять?</div>
              <div style={{ color: MUTED, fontSize: 12 }}>Без регистрации · Курс обновляется в реальном времени</div>
            </div>
            <button
              onClick={() => goTo(PAGE.HOME)}
              style={{ padding: "12px 26px", background: `linear-gradient(135deg,#009977,${ACCENT})`, border: "none", borderRadius: 10, color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "var(--cs-font)", whiteSpace: "nowrap", boxShadow: "0 6px 20px rgba(0,212,180,0.25)", transition: "box-shadow 0.2s, transform 0.2s" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 8px 28px rgba(0,212,180,0.42)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,212,180,0.25)"; e.currentTarget.style.transform = "none"; }}
            >
              Начать обмен →
            </button>
          </GlowCard>
        </ScrollReveal>
      </div>
    </div>
  );
}
