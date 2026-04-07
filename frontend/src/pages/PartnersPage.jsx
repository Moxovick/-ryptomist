import { PAGE } from "../constants";
import { CARD, BORDER, ACCENT, TEXT, MUTED } from "../theme";

export default function PartnersPage({ goTo }) {
  return (
    <div style={{ paddingTop: 80, flex: 1, display: "flex", flexDirection: "column" }}>
      {/* Hero */}
      <div style={{ position: "relative", overflow: "hidden", padding: "72px 48px 60px", borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 60% 50%, rgba(245,158,11,0.08) 0%, transparent 65%)", pointerEvents: "none" }}/>
        <div style={{ maxWidth: 900, margin: "0 auto", position: "relative", zIndex: 1 }}>
          <div style={{ fontSize: 9, color: "#F59E0B", fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 14, opacity: 0.8 }}>Партнёры</div>
          <h1 style={{ fontFamily: "var(--cs-font)", fontSize: "clamp(32px,4vw,52px)", fontWeight: 900, letterSpacing: -1.5, color: TEXT, marginBottom: 16, lineHeight: 1.05 }}>
            Зарабатывайте<br/><span style={{ color: "#F59E0B" }}>с каждого обмена</span>
          </h1>
          <p style={{ color: MUTED, fontSize: 15, lineHeight: 1.75, maxWidth: 440, marginBottom: 32 }}>
            Привлекайте пользователей по реферальной ссылке и получайте процент с каждого их обмена — навсегда.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button onClick={() => goTo(PAGE.CONTACTS)} style={{ padding: "13px 28px", background: "linear-gradient(135deg,#B45309,#F59E0B)", border: "none", borderRadius: 10, color: "#000", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "var(--cs-font)" }}>Стать партнёром →</button>
            <button onClick={() => goTo(PAGE.CONTACTS)} style={{ padding: "13px 22px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, color: TEXT, fontSize: 14, fontWeight: 500, cursor: "pointer", fontFamily: "var(--cs-font)" }}>Написать нам</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "48px 48px 0" }}>
        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 48 }}>
          {[
            { v: "до 50%", l: "Вознаграждение", d: "от комиссии с каждого обмена" },
            { v: "∞",      l: "Срок действия",  d: "реферальная ссылка работает навсегда" },
            { v: "7 дней", l: "Выплаты",        d: "автоматически раз в неделю" },
          ].map((s, i) => (
            <div key={i} style={{ padding: "24px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14 }}>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#F59E0B", letterSpacing: -0.5, marginBottom: 6 }}>{s.v}</div>
              <div style={{ fontWeight: 700, fontSize: 13, color: TEXT, marginBottom: 3 }}>{s.l}</div>
              <div style={{ fontSize: 11, color: MUTED, lineHeight: 1.5 }}>{s.d}</div>
            </div>
          ))}
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 800, color: TEXT, marginBottom: 20, letterSpacing: -0.3 }}>Как это работает</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 0, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, overflow: "hidden", marginBottom: 40 }}>
          {[
            { n: "1", t: "Подайте заявку",           d: "Напишите нам в Telegram или на email — мы расскажем условия и создадим для вас персональную реферальную ссылку." },
            { n: "2", t: "Привлекайте пользователей", d: "Делитесь ссылкой в своих каналах, блогах, на сайте или в соцсетях. Каждый переход отслеживается автоматически." },
            { n: "3", t: "Получайте выплаты",         d: "С каждого обмена ваших рефералов вы получаете процент. Выплаты раз в неделю на криптокошелёк по вашему выбору." },
          ].map((s, i, a) => (
            <div key={i} style={{ display: "flex", gap: 20, padding: "20px 24px", borderBottom: i < a.length - 1 ? `1px solid ${BORDER}` : "none" }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 13, fontWeight: 800, color: "#F59E0B" }}>{s.n}</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: TEXT, marginBottom: 4 }}>{s.t}</div>
                <div style={{ fontSize: 12, color: MUTED, lineHeight: 1.65 }}>{s.d}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ padding: "22px 26px", background: "rgba(245,158,11,0.04)", border: "1px solid rgba(245,158,11,0.18)", borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 48 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: TEXT, marginBottom: 3 }}>Готовы начать?</div>
            <div style={{ fontSize: 12, color: MUTED }}>Ответим на все вопросы в Telegram за 15 минут</div>
          </div>
          <button onClick={() => goTo(PAGE.CONTACTS)} style={{ padding: "11px 22px", background: "linear-gradient(135deg,#B45309,#F59E0B)", border: "none", borderRadius: 9, color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "var(--cs-font)", whiteSpace: "nowrap" }}>
            Написать нам →
          </button>
        </div>
      </div>
    </div>
  );
}
