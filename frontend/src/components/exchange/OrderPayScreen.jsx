import { useState, useEffect } from "react";
import CoinIcon from "../ui/CoinIcon";

// Круговой таймер (SVG ring)
function RingTimer({ timeLeft, total }) {
  const r = 28, circ = 2 * Math.PI * r;
  const progress = total > 0 ? timeLeft / total : 0;
  const dash = circ * progress;
  const urgent = timeLeft < 300 && timeLeft > 0;
  const color = timeLeft === 0 ? "#EF4444" : urgent ? "#F59E0B" : "#00D4B4";
  const fmt = s => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <div style={{ position: "relative", width: 72, height: 72 }}>
        {/* Glow behind ring */}
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          background: `radial-gradient(circle, ${color}18 0%, transparent 70%)`,
          filter: "blur(8px)",
          animation: urgent ? "timerUrgent 1s ease-in-out infinite" : "none",
        }}/>
        <svg width="72" height="72" style={{ transform: "rotate(-90deg)", position: "relative" }}>
          <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4"/>
          <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="4"
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
            style={{ transition: "stroke-dasharray 0.9s linear, stroke 0.5s", filter: `drop-shadow(0 0 4px ${color}80)` }}/>
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 800, color, letterSpacing: 0.5 }}>
            {fmt(timeLeft)}
          </span>
        </div>
      </div>
      <span style={{ fontSize: 10, color: "rgba(232,244,240,0.35)", fontWeight: 500 }}>
        {timeLeft === 0 ? "Истекло" : "Осталось"}
      </span>
    </div>
  );
}

export default function OrderPayScreen({ order, currencies, siteSettings, onReset }) {
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [copiedId,   setCopiedId]   = useState(false);
  const [timeLeft,   setTimeLeft]   = useState(0);
  const [totalSec,   setTotalSec]   = useState(0);

  useEffect(() => {
    const tot = (order.expires_in_minutes || 30) * 60;
    setTotalSec(tot);
    const calc = () => {
      if (order.created_at) {
        return Math.max(0, tot - Math.floor((Date.now() - new Date(order.created_at).getTime()) / 1000));
      }
      return tot;
    };
    setTimeLeft(calc());
    const t = setInterval(() => setTimeLeft(calc()), 1000);
    return () => clearInterval(t);
  }, [order]);

  const copy = (text, setter) => {
    const done = () => { setter(true); setTimeout(() => setter(false), 2500); };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(done).catch(() => {});
    } else {
      try {
        const el = document.createElement("textarea");
        el.value = text; el.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(el); el.select();
        document.execCommand("copy"); document.body.removeChild(el);
      } catch {}
      done();
    }
  };

  const fromCur  = currencies.find(c => c.ticker === order.from?.ticker);
  const toCur    = currencies.find(c => c.ticker === order.to?.ticker);
  const createdAt = order.created_at ? new Date(order.created_at) : new Date();
  const expiresAt = new Date(createdAt.getTime() + (order.expires_in_minutes || 30) * 60000);
  const fmtDate = d => d.toLocaleString("ru", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  const expired = timeLeft === 0;
  const networkName = fromCur?.networks?.[0]?.network_name || order.from?.ticker || "";

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(order.deposit_address || "")}&bgcolor=0d1117&color=e8f4f0&margin=4`;

  // ── EXPIRED ──
  if (expired) return (
    <div style={{
      background: "rgba(10,15,30,0.98)", borderRadius: 20, overflow: "hidden",
      boxShadow: "0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(239,68,68,0.15)",
    }}>
      <style>{`
        @keyframes expShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}
        @keyframes timerUrgent{0%,100%{opacity:0.5}50%{opacity:1}}
        @keyframes expPop{0%{transform:scale(0.7);opacity:0}60%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
      `}</style>
      {/* Red top line */}
      <div style={{ height: 2, background: "linear-gradient(90deg, transparent, rgba(239,68,68,0.7), transparent)" }}/>
      <div style={{ padding: "32px 24px 28px", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <div style={{
          width: 72, height: 72, borderRadius: "50%",
          background: "rgba(239,68,68,0.08)",
          border: "1.5px solid rgba(239,68,68,0.25)",
          display: "flex", alignItems: "center", justifyContent: "center",
          animation: "expPop 0.45s cubic-bezier(.34,1.4,.64,1) both, expShake 0.5s ease 0.5s both",
          boxShadow: "0 0 24px rgba(239,68,68,0.15)",
        }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M9 9l10 10M19 9L9 19" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round"/>
          </svg>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#E8F4F0", marginBottom: 8 }}>Время вышло</div>
          <div style={{ fontSize: 13, color: "rgba(232,244,240,0.45)", lineHeight: 1.7, maxWidth: 300 }}>
            Курс истёк. Оплата по этому адресу больше не принимается. Создайте новую заявку.
          </div>
        </div>
        <div style={{ width: "100%", background: "rgba(255,255,255,0.03)", borderRadius: 12,
          padding: "14px 18px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 20px" }}>
          {[
            { l: "Заявка",     v: order.id },
            { l: "Истекла",    v: fmtDate(expiresAt) },
            { l: "Отправляли", v: `${order.from?.amount} ${order.from?.ticker}` },
            { l: "Получали",   v: `≈${order.to?.amount} ${order.to?.ticker}` },
          ].map((r, i) => (
            <div key={i}>
              <div style={{ fontSize: 9, color: "rgba(232,244,240,0.3)", fontWeight: 700, letterSpacing: 1.5,
                textTransform: "uppercase", marginBottom: 3 }}>{r.l}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(232,244,240,0.7)",
                fontFamily: i === 0 ? "monospace" : "inherit" }}>{r.v}</div>
            </div>
          ))}
        </div>
        <button onClick={onReset} style={{
          width: "100%", padding: "15px", borderRadius: 14, border: "none",
          cursor: "pointer", background: "linear-gradient(135deg,#00B386,#00D4B4)", color: "#002a20",
          fontSize: 14, fontWeight: 800, fontFamily: "var(--cs-font)",
          boxShadow: "0 8px 28px rgba(0,212,180,0.35)",
          transition: "box-shadow 0.2s, transform 0.2s",
        }}
          onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 12px 36px rgba(0,212,180,0.5)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
          onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 8px 28px rgba(0,212,180,0.35)"; e.currentTarget.style.transform = "none"; }}
        >
          Создать новую заявку →
        </button>
        <div style={{ fontSize: 11, color: "rgba(232,244,240,0.2)", textAlign: "center" }}>
          Если оплата была отправлена — напишите в поддержку с номером{" "}
          <span style={{ fontFamily: "monospace", color: "rgba(232,244,240,0.4)" }}>{order.id}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{
      background: "rgba(10,15,30,0.98)", borderRadius: 20, overflow: "hidden",
      boxShadow: "0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(0,212,180,0.08)",
    }}>
      <style>{`
        @keyframes timerUrgent{0%,100%{opacity:0.5}50%{opacity:1}}
        @keyframes qrPulse{0%,100%{box-shadow:0 0 0 0 rgba(0,212,180,0.15)}50%{box-shadow:0 0 0 6px rgba(0,212,180,0)}}
      `}</style>

      {/* Teal top accent line */}
      <div style={{ height: 2, background: "linear-gradient(90deg, transparent, rgba(0,212,180,0.6), rgba(0,150,220,0.4), rgba(0,212,180,0.6), transparent)" }}/>

      {/* ── Amount header ── */}
      <div style={{ padding: "22px 22px 18px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              {fromCur && <CoinIcon c={fromCur} size={28} />}
              <span style={{ fontSize: 32, fontWeight: 800, color: "#E8F4F0", letterSpacing: -1, lineHeight: 1 }}>
                {order.from?.amount}
              </span>
              <span style={{ fontSize: 18, fontWeight: 700, color: "rgba(232,244,240,0.45)", marginTop: 4 }}>
                {order.from?.ticker}
              </span>
              <button onClick={() => copy(`${order.from?.amount}`, setCopiedId)}
                style={{ background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 8,
                  width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center",
                  justifyContent: "center", flexShrink: 0, marginTop: 2, transition: "background 0.15s" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.12)"}
                onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.07)"}>
                {copiedId
                  ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7l3.5 3.5 6.5-7" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  : <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="4" y="2" width="7" height="9" rx="1.2" stroke="rgba(232,244,240,0.5)" strokeWidth="1.2"/><path d="M2.5 3.5H2a1 1 0 00-1 1v7a1 1 0 001 1h7a1 1 0 001-1V12" stroke="rgba(232,244,240,0.5)" strokeWidth="1.2" strokeLinecap="round"/></svg>
                }
              </button>
            </div>
            <div style={{ fontSize: 12, color: "rgba(232,244,240,0.4)", fontWeight: 500 }}>
              Заявка <span style={{ fontFamily: "monospace", color: "rgba(232,244,240,0.6)" }}>{order.id}</span>
            </div>
            {networkName && (
              <div style={{ fontSize: 12, color: "rgba(232,244,240,0.35)", marginTop: 3 }}>
                Network · <span style={{ color: "rgba(232,244,240,0.55)" }}>{networkName}</span>
              </div>
            )}
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: 11, color: "rgba(0,212,180,0.5)", marginBottom: 3 }}>Получаете</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
              {toCur && <CoinIcon c={toCur} size={20} />}
              <span style={{ fontSize: 18, fontWeight: 700, color: "#00D4B4" }}>≈{order.to?.amount}</span>
              <span style={{ fontSize: 12, color: "rgba(0,212,180,0.5)" }}>{order.to?.ticker}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── QR + Address ── */}
      <div style={{ margin: "0 12px", background: "rgba(255,255,255,0.03)", borderRadius: 16,
        border: "1px solid rgba(0,212,180,0.1)", overflow: "hidden" }}>

        <div style={{ display: "flex", gap: 0, padding: "16px" }}>
          {/* QR with pulse glow */}
          <div style={{
            flexShrink: 0, width: 104, height: 104, borderRadius: 12, overflow: "hidden",
            background: "#0d1117", display: "flex", alignItems: "center", justifyContent: "center",
            border: "1px solid rgba(0,212,180,0.2)",
            animation: "qrPulse 3s ease-in-out infinite",
          }}>
            <img src={qrUrl} alt="QR" width={100} height={100}
              style={{ imageRendering: "pixelated" }}
              onError={e => { e.target.style.display = "none"; }}/>
          </div>

          {/* Address */}
          <div style={{ flex: 1, paddingLeft: 14, minWidth: 0 }}>
            <div style={{ fontSize: 10, color: "rgba(232,244,240,0.35)", fontWeight: 600,
              marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
              Адрес получателя
            </div>
            <div style={{ fontFamily: "monospace", fontSize: 12, color: "#E8F4F0", wordBreak: "break-all",
              lineHeight: 1.7, marginBottom: 12 }}>
              {order.deposit_address}
            </div>
            <button
              onClick={() => copy(order.deposit_address, setCopiedAddr)}
              style={{
                padding: "8px 16px", borderRadius: 9, border: "none", cursor: "pointer",
                fontFamily: "var(--cs-font)", fontSize: 12, fontWeight: 700,
                background: copiedAddr ? "rgba(34,197,94,0.15)" : "rgba(0,212,180,0.12)",
                color: copiedAddr ? "#22C55E" : "#00D4B4",
                display: "flex", alignItems: "center", gap: 6, transition: "all 0.18s",
              }}
              onMouseEnter={e => { if (!copiedAddr) { e.currentTarget.style.background = "rgba(0,212,180,0.2)"; e.currentTarget.style.boxShadow = "0 0 12px rgba(0,212,180,0.2)"; } }}
              onMouseLeave={e => { if (!copiedAddr) { e.currentTarget.style.background = "rgba(0,212,180,0.12)"; e.currentTarget.style.boxShadow = "none"; } }}
            >
              {copiedAddr
                ? <><svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 6.5l3 3 6-6" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>Скопировано</>
                : <><svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="4" y="2" width="7" height="9" rx="1.2" stroke="currentColor" strokeWidth="1.3"/><path d="M2 4H1.5A1 1 0 00.5 5v6.5A1 1 0 001.5 12.5H8.5a1 1 0 001-1V12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>Копировать адрес</>
              }
            </button>
          </div>
        </div>

        {/* Warning */}
        <div style={{ padding: "10px 16px", borderTop: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(245,158,11,0.05)", display: "flex", gap: 8, alignItems: "flex-start" }}>
          <span style={{ color: "#F59E0B", fontSize: 13, flexShrink: 0 }}>⚠</span>
          <span style={{ fontSize: 11, color: "rgba(245,158,11,0.75)", lineHeight: 1.6 }}>
            Отправьте <b style={{ color: "#F59E0B" }}>ровно {order.from?.amount} {order.from?.ticker}</b> одной транзакцией
          </span>
        </div>
      </div>

      {/* ── Timer + Details ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, margin: "10px 12px 12px" }}>
        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.06)", padding: "16px", display: "flex",
          flexDirection: "column", alignItems: "center", gap: 4 }}>
          <div style={{ fontSize: 10, color: "rgba(232,244,240,0.35)", marginBottom: 4 }}>Осталось времени</div>
          <RingTimer timeLeft={timeLeft} total={totalSec} />
        </div>

        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.06)", padding: "16px", display: "flex",
          flexDirection: "column", gap: 12 }}>
          <div>
            <div style={{ fontSize: 10, color: "rgba(232,244,240,0.3)", fontWeight: 600,
              textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Создана</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(232,244,240,0.7)" }}>{fmtDate(createdAt)}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: "rgba(232,244,240,0.3)", fontWeight: 600,
              textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Истекает</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "rgba(232,244,240,0.7)" }}>{fmtDate(expiresAt)}</div>
          </div>
        </div>
      </div>

      {/* ── Back ── */}
      <div style={{ padding: "0 12px 14px" }}>
        <button onClick={onReset}
          style={{ width: "100%", padding: "11px", background: "none", border: "none",
            color: "rgba(232,244,240,0.25)", fontSize: 12, cursor: "pointer",
            fontFamily: "var(--cs-font)", transition: "color 0.15s" }}
          onMouseEnter={e => e.currentTarget.style.color = "rgba(232,244,240,0.6)"}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(232,244,240,0.25)"}>
          ← Создать новый обмен
        </button>
      </div>
    </div>
  );
}
