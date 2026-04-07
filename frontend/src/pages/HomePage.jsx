import { useEffect, useRef, useState } from "react";
import { PAGE, GUIDES_DATA, STATIC_NEWS, CAT_COLORS, CAT_LABELS } from "../constants";
import { CARD, BORDER, ACCENT, TEXT, MUTED, DIM, GREEN } from "../theme";
import ExchangeWidget from "../components/exchange/ExchangeWidget";
import LiveTicker from "../components/exchange/LiveTicker";
import CoinIcon from "../components/ui/CoinIcon";
import GlowCard from "../components/ui/GlowCard";
import ScrollReveal from "../components/ui/ScrollReveal";

// ── Animated counter: counts up from 0 when visible ──
function AnimatedCounter({ target, style }) {
  const ref     = useRef(null);
  const [val, setVal] = useState(0);
  const started = useRef(false);

  // Parse leading digits and suffix from strings like "500K+", "5 мин", "10+"
  const match  = String(target).match(/^(\d+(?:\.\d+)?)(.*)/);
  const num    = match ? parseFloat(match[1]) : 0;
  const suffix = match ? match[2] : target;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const dur = 1400;
        const start = Date.now();
        const tick = () => {
          const p = Math.min((Date.now() - start) / dur, 1);
          const ease = 1 - Math.pow(1 - p, 3);
          setVal(Math.round(ease * num));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.5 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [num]);

  return <span ref={ref} style={style}>{val}{suffix}</span>;
}

export default function HomePage({
  currencies, siteSettings,
  popularPairs, reviews, news,
  showToast,
  goTo, onOpenNews, onOpenGuide,
}) {
  const displayNews = news.length ? news : STATIC_NEWS;

  // Hero words for animated blur reveal
  const heroLine1 = ["Моментальный", "обмен"];
  const heroLine2 = ["криптовалют"];

  return (
    <div>
      {/* ── HERO ── */}
      <section style={{ minHeight: "100vh", position: "relative", display: "flex", alignItems: "center", overflow: "hidden" }}>
        <style>{`
          @keyframes skyBlob1{0%,100%{transform:translate(0,0) scale(1)}40%{transform:translate(55px,-40px) scale(1.14)}75%{transform:translate(-25px,35px) scale(0.92)}}
          @keyframes skyBlob2{0%,100%{transform:translate(0,0) scale(1)}35%{transform:translate(-45px,28px) scale(1.1)}70%{transform:translate(35px,-50px) scale(1.18)}}
          @keyframes skyBlob3{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(28px,38px) scale(1.08)}}
          @keyframes skyAurora{0%,100%{opacity:0.5;transform:scaleX(1)}50%{opacity:1;transform:scaleX(1.08)}}
          @keyframes skyHorizon{0%,100%{opacity:0.7}50%{opacity:1}}
          @keyframes heroWord{from{filter:blur(14px);opacity:0;transform:translateY(10px)}to{filter:blur(0);opacity:1;transform:translateY(0)}}
          @keyframes heroSubFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
          @keyframes heroBadge{from{opacity:0;transform:scale(0.92)}to{opacity:1;transform:scale(1)}}
          @keyframes heroStats{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
          @keyframes dotPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.6);opacity:0.5}}
        `}</style>

        {/* Sky overlay */}
        <div style={{ position:"absolute", inset:0, pointerEvents:"none",
          background:"linear-gradient(180deg, rgba(2,6,18,0.55) 0%, rgba(5,14,38,0.45) 40%, rgba(8,20,55,0.4) 70%, rgba(4,10,28,0.5) 100%)" }}>
          <div style={{ position:"absolute", top:"5%", left:"15%", width:900, height:700, borderRadius:"50%",
            background:"radial-gradient(circle, rgba(15,60,200,0.28) 0%, rgba(8,30,110,0.12) 45%, transparent 70%)",
            filter:"blur(100px)", animation:"skyBlob3 26s ease-in-out infinite" }}/>
          <div style={{ position:"absolute", bottom:"-5%", left:"-3%", width:750, height:680, borderRadius:"50%",
            background:"radial-gradient(circle, rgba(70,40,210,0.3) 0%, rgba(35,18,130,0.1) 50%, transparent 70%)",
            filter:"blur(75px)", animation:"skyBlob1 20s ease-in-out infinite" }}/>
          <div style={{ position:"absolute", top:"8%", right:"-5%", width:580, height:520, borderRadius:"50%",
            background:"radial-gradient(circle, rgba(0,180,200,0.24) 0%, rgba(0,90,130,0.09) 50%, transparent 70%)",
            filter:"blur(70px)", animation:"skyBlob2 24s ease-in-out infinite" }}/>
          <div style={{ position:"absolute", top:"38%", left:"5%", right:"5%", height:3,
            background:"linear-gradient(90deg, transparent 0%, rgba(0,200,180,0.2) 25%, rgba(60,130,255,0.3) 50%, rgba(0,200,180,0.2) 75%, transparent 100%)",
            filter:"blur(14px)", animation:"skyAurora 7s ease-in-out infinite" }}/>
          <div style={{ position:"absolute", bottom:"0", left:"10%", right:"10%", height:120,
            background:"radial-gradient(ellipse 70% 100% at 50% 100%, rgba(0,100,180,0.22) 0%, transparent 70%)",
            filter:"blur(20px)", animation:"skyHorizon 5s ease-in-out infinite" }}/>
          {Array.from({length:55}, (_,i) => {
            const x = ((i*41+7)%97), y = ((i*59+11)%93);
            const sz = i%6===0 ? 2.4 : i%3===0 ? 1.7 : 1.1;
            const op = 0.25 + ((i*19)%10)*0.07;
            return <div key={i} style={{ position:"absolute", width:sz, height:sz, borderRadius:"50%",
              background: i%9===0 ? "#c0d8ff" : i%6===0 ? "#ffe4b0" : "#ddeeff",
              opacity:op, top:`${y}%`, left:`${x}%`,
              boxShadow: sz>2 ? `0 0 ${sz*3}px rgba(180,220,255,0.7)` : "none" }}/>;
          })}
          {[{x:12,y:9},{x:67,y:5},{x:85,y:32},{x:6,y:58},{x:44,y:78},{x:92,y:72},{x:30,y:22}].map((p,i) => (
            <div key={i} style={{ position:"absolute", top:`${p.y}%`, left:`${p.x}%`, opacity:0.5+i*0.04 }}>
              <div style={{ width:1, height:14, background:"#c8dcff", position:"absolute", top:-7, left:0 }}/>
              <div style={{ width:14, height:1, background:"#c8dcff", position:"absolute", top:0, left:-7 }}/>
              <div style={{ width:5, height:5, borderRadius:"50%", background:"#f0f6ff",
                position:"absolute", top:-2.5, left:-2.5, boxShadow:"0 0 8px rgba(180,215,255,1)" }}/>
            </div>
          ))}
        </div>

        {/* Content */}
        <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 1280, margin: "0 auto", padding: "70px 56px 50px", boxSizing: "border-box" }}>
          <div style={{ textAlign: "center", marginBottom: 28 }}>

            {/* Live badge */}
            <div style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "5px 14px 5px 9px", borderRadius: 20, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", marginBottom: 20, animation: "heroBadge 0.6s ease 0.1s both" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: GREEN, boxShadow: `0 0 8px ${GREEN}`, display: "block", animation: "dotPulse 2s ease-in-out infinite" }}/>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", fontWeight: 500 }}>Онлайн · {currencies.length}+ валют · 150+ стран</span>
            </div>

            {/* Hero headline — word-by-word blur reveal */}
            <div style={{ fontFamily: "var(--cs-font)", fontSize: "clamp(32px,4.5vw,62px)", fontWeight: 900, letterSpacing: -2.5, lineHeight: 1.05, color: TEXT, marginBottom: 4 }}>
              {heroLine1.map((word, i) => (
                <span key={i} style={{
                  display: "inline-block",
                  animation: `heroWord 0.65s ease ${0.15 + i * 0.12}s both`,
                  marginRight: "0.28em",
                }}>{word}</span>
              ))}
            </div>
            <div style={{ fontFamily: "var(--cs-font)", fontSize: "clamp(32px,4.5vw,62px)", fontWeight: 900, letterSpacing: -2.5, lineHeight: 1.05, color: "rgba(255,255,255,0.18)", marginBottom: 14 }}>
              {heroLine2.map((word, i) => (
                <span key={i} style={{
                  display: "inline-block",
                  animation: `heroWord 0.65s ease ${0.15 + (heroLine1.length + i) * 0.12}s both`,
                  marginRight: "0.28em",
                }}>{word}</span>
              ))}
            </div>

            {/* Subtitle shimmer */}
            <div style={{ animation: "heroSubFade 0.7s ease 0.65s both" }}>
              <span style={{
                fontSize: "clamp(13px,1.3vw,16px)", fontWeight: 400,
                backgroundImage: `linear-gradient(120deg, rgba(232,244,240,0.55) 0%, rgba(232,244,240,0.55) 35%, #00D4B4 50%, rgba(232,244,240,0.55) 65%, rgba(232,244,240,0.55) 100%)`,
                backgroundSize: "200% auto",
                backgroundClip: "text", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                animation: "heroSubFade 0.7s ease 0.65s both, shimmerTextAnim 5s linear 1.4s infinite",
                display: "inline-block",
              }}>
                Быстрый обмен без регистрации · Лучшие курсы с 10+ бирж
              </span>
              <style>{`@keyframes shimmerTextAnim{0%{background-position:200% center}100%{background-position:-200% center}}`}</style>
            </div>
          </div>

          {/* Exchange widget */}
          <div style={{ maxWidth: 760, margin: "0 auto", animation: "heroSubFade 0.7s ease 0.5s both" }}>
            <ExchangeWidget
              currencies={currencies}
              siteSettings={siteSettings}
            />
          </div>

          {/* Mini stats — animated counters */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 52, marginTop: 24, animation: "heroStats 0.7s ease 0.9s both" }}>
            {[{ v: "500K+", l: "Обменов" }, { v: "5 мин", l: "Мин. время" }, { v: "5 лет", l: "Работаем" }, { v: "10+", l: "Бирж" }].map((s, i) => (
              <div key={i} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: i === 1 ? ACCENT : TEXT, letterSpacing: -0.5 }}>
                  <AnimatedCounter target={s.v} />
                </div>
                <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── POPULAR PAIRS ── */}
      {popularPairs.length > 0 && (
        <section style={{ maxWidth: 1100, margin: "0 auto", padding: "44px 48px 16px" }}>
          <ScrollReveal>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h2 style={{ fontFamily: "var(--cs-font)", fontSize: 18, fontWeight: 800, color: TEXT, margin: 0, letterSpacing: -0.3 }}>Популярные направления</h2>
              <span style={{ fontSize: 10, color: DIM, display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 4, height: 4, borderRadius: "50%", background: GREEN, display: "block" }}/> Обновлено только что
              </span>
            </div>
          </ScrollReveal>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 8 }}>
            {popularPairs.map((p, i) => {
              const r = p.from_rate / p.to_rate;
              const fc = currencies.find(c => c.ticker === p.from_ticker);
              const tc = currencies.find(c => c.ticker === p.to_ticker);
              return (
                <ScrollReveal key={i} variant="scaleIn" delay={i * 40}>
                  <GlowCard
                    style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, transition: "border-color 0.2s, transform 0.2s, box-shadow 0.2s" }}
                    glowColor="rgba(0,212,180,0.09)"
                    radius={12}
                  >
                    <button
                      onClick={() => { goTo(PAGE.HOME); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", background: "none", border: "none", borderRadius: 12, cursor: "pointer", fontFamily: "var(--cs-font)", width: "100%", textAlign: "left" }}
                      onMouseEnter={e => { const card = e.currentTarget.closest("[data-glow]") || e.currentTarget.parentElement.parentElement; if (card) { card.style.borderColor = "rgba(0,212,180,0.32)"; card.style.transform = "translateY(-2px)"; card.style.boxShadow = "0 8px 24px rgba(0,0,0,0.25)"; } }}
                      onMouseLeave={e => { const card = e.currentTarget.closest("[data-glow]") || e.currentTarget.parentElement.parentElement; if (card) { card.style.borderColor = BORDER; card.style.transform = "none"; card.style.boxShadow = "none"; } }}
                    >
                      <div style={{ display: "flex" }}>
                        {fc && <CoinIcon c={fc} size={26} />}
                        <div style={{ marginLeft: -8, zIndex: 1 }}>{tc && <CoinIcon c={tc} size={26} />}</div>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 12, color: TEXT }}>{p.from_ticker} → {p.to_ticker}</div>
                        <div style={{ color: DIM, fontSize: 10, marginTop: 1 }}>1 {p.from_ticker} ≈ {r.toFixed(r >= 100 ? 2 : r >= 1 ? 4 : 6)} {p.to_ticker}</div>
                      </div>
                    </button>
                  </GlowCard>
                </ScrollReveal>
              );
            })}
          </div>
        </section>
      )}

      {/* ── LIVE TICKER ── */}
      <LiveTicker currencies={currencies} siteSettings={siteSettings} />

      {/* ── WHY US ── */}
      <section style={{ borderTop: "1px solid rgba(255,255,255,0.05)", padding: "70px 48px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <ScrollReveal>
            <h2 style={{ fontFamily: "var(--cs-font)", fontSize: 28, fontWeight: 800, color: TEXT, textAlign: "center", marginBottom: 52, letterSpacing: -0.8 }}>Почему выбирают нас</h2>
          </ScrollReveal>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 2, background: "rgba(255,255,255,0.05)", borderRadius: 18, overflow: "hidden" }}>
            {[
              {
                num: "01",
                icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M3 11a8 8 0 1 0 16 0 8 8 0 0 0-16 0z" stroke={ACCENT} strokeWidth="1.5"/><path d="M11 7.5v4l2.5 1.5" stroke={ACCENT} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 3.5 C3 5 1 8 1 11" stroke={ACCENT} strokeWidth="1.3" strokeLinecap="round" opacity="0.4"/></svg>,
                t: "5–15 минут", d: "Полностью автоматический процесс. Никаких ожиданий одобрений от операторов.",
              },
              {
                num: "02",
                icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M4 16l3.5-5.5 3 4 2.5-3.5 4 6" stroke={ACCENT} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="17" cy="5" r="2.5" stroke={ACCENT} strokeWidth="1.3"/><path d="M2 19h18" stroke={ACCENT} strokeWidth="1.3" strokeLinecap="round" opacity="0.3"/></svg>,
                t: "10+ бирж", d: "Агрегируем котировки в реальном времени и отдаём лучший курс без наценок.",
              },
              {
                num: "03",
                icon: <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="2" y="6" width="18" height="13" rx="2.5" stroke={ACCENT} strokeWidth="1.5"/><path d="M7 6V4.5a4 4 0 0 1 8 0V6" stroke={ACCENT} strokeWidth="1.5" strokeLinecap="round"/><circle cx="11" cy="13" r="2" stroke={ACCENT} strokeWidth="1.4"/><path d="M11 15v1.5" stroke={ACCENT} strokeWidth="1.4" strokeLinecap="round" opacity="0.5"/></svg>,
                t: "Без регистрации", d: "Только адрес кошелька. Никаких аккаунтов, KYC, верификаций.",
              },
            ].map((f, i) => (
              <ScrollReveal key={i} variant="fadeUp" delay={i * 100}>
                <GlowCard
                  style={{ padding: "36px 36px 40px", background: "rgba(255,255,255,0.018)", height: "100%" }}
                  glowColor="rgba(0,212,180,0.07)"
                  radius={0}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: "rgba(0,212,180,0.08)", border: "1px solid rgba(0,212,180,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{f.icon}</div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(0,212,180,0.35)", letterSpacing: 2 }}>{f.num}</span>
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: TEXT, marginBottom: 10, letterSpacing: -0.3 }}>{f.t}</h3>
                  <p style={{ color: MUTED, fontSize: 13, lineHeight: 1.85 }}>{f.d}</p>
                </GlowCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── NEWS PREVIEW ── */}
      {(() => {
        const items = displayNews.slice(0, 3);
        if (!items.length) return null;
        return (
          <section style={{ maxWidth: 1160, margin: "0 auto", padding: "70px 48px" }}>
            <ScrollReveal>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32 }}>
                <div>
                  <div style={{ fontSize: 10, color: ACCENT, fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase", marginBottom: 10, opacity: 0.65 }}>Новости</div>
                  <h2 style={{ fontFamily: "var(--cs-font)", fontSize: 24, fontWeight: 800, color: TEXT, margin: 0, letterSpacing: -0.8 }}>Крипторынок сегодня</h2>
                </div>
                <button onClick={() => goTo(PAGE.NEWS_PAGE)} style={{ background: "none", border: "none", color: MUTED, fontSize: 13, cursor: "pointer", fontFamily: "var(--cs-font)", display: "flex", alignItems: "center", gap: 5, transition: "color 0.15s" }} onMouseEnter={e => e.currentTarget.style.color = TEXT} onMouseLeave={e => e.currentTarget.style.color = MUTED}>
                  Все новости <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6h8M6 2l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              </div>
            </ScrollReveal>
            <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 14 }}>
              {/* Featured card */}
              <ScrollReveal variant="fadeLeft">
                <GlowCard
                  style={{ borderRadius: 18, overflow: "hidden", background: CARD, border: `1px solid ${BORDER}`, cursor: "pointer", transition: "border-color 0.22s, transform 0.22s, box-shadow 0.22s" }}
                  glowColor="rgba(0,212,180,0.08)"
                  radius={18}
                  onClick={() => onOpenNews(items[0])}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(0,212,180,0.35)"; e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 16px 40px rgba(0,0,0,0.3)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}
                >
                  <div style={{ height: 200, overflow: "hidden", position: "relative" }}>
                    <img src={items[0].image_url || items[0].imageUrl || ""} alt={items[0].title} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.7)" }} onError={e => { e.target.parentElement.style.background = "rgba(0,212,180,0.05)"; e.target.style.display = "none"; }}/>
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom,transparent 30%,rgba(8,13,26,0.9))" }}/>
                    <div style={{ position: "absolute", top: 14, left: 14 }}>
                      <span style={{ padding: "3px 10px", borderRadius: 20, background: `${CAT_COLORS[items[0].category] || ACCENT}20`, border: `1px solid ${CAT_COLORS[items[0].category] || ACCENT}45`, fontSize: 9, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: CAT_COLORS[items[0].category] || ACCENT }}>
                        {CAT_LABELS[items[0].category] || items[0].category}
                      </span>
                    </div>
                  </div>
                  <div style={{ padding: "18px 20px 22px" }}>
                    <div style={{ fontSize: 11, color: MUTED, marginBottom: 8 }}>{items[0].date_label}</div>
                    <h3 style={{ fontSize: 17, fontWeight: 800, color: TEXT, marginBottom: 8, lineHeight: 1.35, letterSpacing: -0.3 }}>{items[0].title}</h3>
                    <p style={{ color: MUTED, fontSize: 13, lineHeight: 1.75, margin: 0 }}>{items[0].summary}</p>
                  </div>
                </GlowCard>
              </ScrollReveal>

              {/* Side list */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {items.slice(1, 3).map((item, i) => (
                  <ScrollReveal key={i} variant="fadeRight" delay={i * 100}>
                    <GlowCard
                      style={{ display: "flex", gap: 0, borderRadius: 14, overflow: "hidden", background: CARD, border: `1px solid ${BORDER}`, cursor: "pointer", transition: "border-color 0.2s, transform 0.2s, box-shadow 0.2s", flex: 1 }}
                      glowColor="rgba(0,212,180,0.07)"
                      radius={14}
                      onClick={() => onOpenNews(item)}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(0,212,180,0.3)"; e.currentTarget.style.transform = "translateX(3px)"; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.transform = "none"; }}
                    >
                      <div style={{ width: 100, flexShrink: 0, position: "relative", overflow: "hidden" }}>
                        <img src={item.image_url || item.imageUrl || ""} alt={item.title} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.65)" }} onError={e => { e.target.parentElement.style.background = `${CAT_COLORS[item.category] || ACCENT}08`; e.target.style.display = "none"; }}/>
                      </div>
                      <div style={{ padding: "14px 16px", flex: 1 }}>
                        <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: CAT_COLORS[item.category] || ACCENT }}>{CAT_LABELS[item.category] || item.category}</span>
                          <span style={{ fontSize: 10, color: DIM }}>· {item.date_label}</span>
                        </div>
                        <h3 style={{ fontSize: 13, fontWeight: 700, color: TEXT, lineHeight: 1.4, margin: "0 0 5px" }}>{item.title}</h3>
                        <p style={{ color: MUTED, fontSize: 11, lineHeight: 1.6, margin: 0, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{item.summary}</p>
                      </div>
                    </GlowCard>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* ── GUIDES PREVIEW ── */}
      <section style={{ borderTop: "1px solid rgba(255,255,255,0.05)", padding: "70px 48px" }}>
        <div style={{ maxWidth: 1160, margin: "0 auto" }}>
          <ScrollReveal>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32 }}>
              <div>
                <div style={{ fontSize: 10, color: "#60A5FA", fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase", marginBottom: 10, opacity: 0.65 }}>Обучение</div>
                <h2 style={{ fontFamily: "var(--cs-font)", fontSize: 24, fontWeight: 800, color: TEXT, margin: 0, letterSpacing: -0.8 }}>Руководства и гайды</h2>
              </div>
              <button onClick={() => goTo(PAGE.GUIDES_PAGE)} style={{ background: "none", border: "none", color: MUTED, fontSize: 13, cursor: "pointer", fontFamily: "var(--cs-font)", display: "flex", alignItems: "center", gap: 5, transition: "color 0.15s" }} onMouseEnter={e => e.currentTarget.style.color = TEXT} onMouseLeave={e => e.currentTarget.style.color = MUTED}>
                Все руководства <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6h8M6 2l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </ScrollReveal>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
            {GUIDES_DATA.slice(0, 4).map((g, i) => (
              <ScrollReveal key={g.id || i} variant="fadeUp" delay={i * 80}>
                <GlowCard
                  style={{ borderRadius: 16, overflow: "hidden", background: CARD, border: `1px solid ${BORDER}`, cursor: "pointer", transition: "border-color 0.22s, transform 0.22s, box-shadow 0.22s" }}
                  glowColor={`${g.color}12`}
                  radius={16}
                  onClick={() => onOpenGuide(g)}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = g.color + "50"; e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = `0 16px 36px rgba(0,0,0,0.35), 0 0 20px ${g.color}10`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}
                >
                  <div style={{ height: 120, position: "relative", overflow: "hidden", background: `${g.color}08` }}>
                    <img src={g.image_url} alt={g.title} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.65)" }} onError={e => e.target.style.display = "none"}/>
                    <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg,${g.color}18,transparent)` }}/>
                    <div style={{ position: "absolute", bottom: 10, left: 12 }}>
                      <span style={{ padding: "3px 9px", borderRadius: 10, background: "rgba(8,13,26,0.75)", backdropFilter: "blur(6px)", fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: g.color }}>{g.category}</span>
                    </div>
                    <div style={{ position: "absolute", top: 10, right: 10 }}>
                      <span style={{ padding: "3px 8px", borderRadius: 8, background: "rgba(8,13,26,0.6)", backdropFilter: "blur(6px)", fontSize: 10, color: MUTED }}>{g.read_time_min} мин</span>
                    </div>
                  </div>
                  <div style={{ padding: "14px 16px 18px" }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: TEXT, marginBottom: 7, lineHeight: 1.4 }}>{g.title}</h3>
                    <p style={{ color: MUTED, fontSize: 12, lineHeight: 1.65, margin: 0 }}>{g.summary}</p>
                  </div>
                </GlowCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── REVIEWS ── */}
      {reviews.length > 0 && (
        <section style={{ maxWidth: 1100, margin: "0 auto", padding: "60px 48px 40px" }}>
          <ScrollReveal>
            <h2 style={{ fontFamily: "var(--cs-font)", fontSize: 22, fontWeight: 800, color: TEXT, marginBottom: 24, letterSpacing: -0.5 }}>Отзывы клиентов</h2>
          </ScrollReveal>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(reviews.length, 3)},1fr)`, gap: 14 }}>
            {reviews.map((r, i) => (
              <ScrollReveal key={r.id || i} variant="fadeUp" delay={i * 80}>
                <GlowCard
                  style={{ padding: "22px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, transition: "border-color 0.2s" }}
                  glowColor="rgba(0,212,180,0.08)"
                  radius={14}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(0,212,180,0.2)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = BORDER}
                >
                  <div style={{ display: "flex", gap: 2, marginBottom: 12 }}>
                    {Array.from({ length: 5 }, (_, j) => (
                      <span key={j} style={{ color: j < r.rating ? "#F59E0B" : "rgba(255,255,255,0.1)", fontSize: 13 }}>★</span>
                    ))}
                  </div>
                  <p style={{ color: MUTED, fontSize: 13, lineHeight: 1.75, margin: "0 0 16px", fontStyle: "italic" }}>"{r.text}"</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, background: `linear-gradient(135deg,${ACCENT},#0077CC)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: "#000" }}>
                        {r.author_name[0]}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: 13, color: TEXT }}>{r.author_name}</span>
                    </div>
                    <span style={{ color: DIM, fontSize: 11 }}>{r.date_label}</span>
                  </div>
                </GlowCard>
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
