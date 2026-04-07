import { useState, useEffect, useRef, memo } from "react";
import CoinIcon from "../ui/CoinIcon";

const PAIRS = [
  ["BTC","USDT"],["ETH","USDT"],["BTC","ETH"],["SOL","USDT"],
  ["BNB","USDT"],["DOGE","USDT"],["XRP","USDT"],["LTC","BTC"],
  ["TRX","USDT"],["ADA","USDT"],["USDT","BTC"],["ETH","BTC"],
  ["SOL","ETH"],["BNB","BTC"],["XRP","ETH"],["MATIC","USDT"],
  ["TON","USDT"],["AVAX","USDT"],["DOT","USDT"],["LINK","USDT"],
];
const AMTS = {
  BTC:[0.005,0.01,0.02,0.05,0.1,0.25,0.5],
  ETH:[0.05,0.1,0.2,0.5,1,2,5],
  USDT:[10,25,50,100,250,500,1000,2000,5000],
  SOL:[0.5,1,2,5,10,20,50],
  BNB:[0.1,0.2,0.5,1,2,5],
  DOGE:[100,500,1000,2500,5000],
  XRP:[10,25,50,100,500],
  LTC:[0.1,0.5,1,2,5],
  TRX:[100,500,1000,2500],
  ADA:[10,50,100,500],
  MATIC:[20,50,100,500,1000],
  TON:[1,5,10,50,100],
  AVAX:[0.5,1,2,5,10],
  DOT:[1,5,10,50],
  LINK:[1,5,10,50],
};
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const rndAmt = t => { const a = AMTS[t] || [1,5,10,50]; return pick(a); };
const makeTx = (tsOffset = 0) => {
  const [from, to] = pick(PAIRS);
  return { id: Math.random().toString(36).slice(2), from, to, amount: rndAmt(from), ts: Date.now() - tsOffset };
};

const fmtAgo = ms => {
  const s = Math.floor(ms / 1000);
  if (s < 10) return "только что";
  if (s < 60) return `${s}с назад`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}м назад`;
  return `${Math.floor(m / 60)}ч назад`;
};

const LiveTicker = memo(function LiveTicker({ currencies, siteSettings }) {
  const [items, setItems]   = useState([]);
  const [tick,  setTick]    = useState(0);
  const timerRef  = useRef(null);
  const tickRef   = useRef(null);

  // Секундный тик для обновления времён
  useEffect(() => {
    tickRef.current = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(tickRef.current);
  }, []);

  // Генератор транзакций
  useEffect(() => {
    if (siteSettings.ticker_visible === "false" || currencies.length < 2) {
      setItems([]); return;
    }

    const minSec = Math.max(1, parseInt(siteSettings.ticker_interval_sec    || "8",  10));
    const rawMax =             parseInt(siteSettings.ticker_interval_max_sec || "0",  10);
    const maxSec = rawMax > minSec ? rawMax : minSec * 2;

    // Начальный пул — симулируем реальные интервалы по настройкам
    let cumOffset = 0;
    setItems(Array.from({ length: 8 }, (_, i) => {
      if (i > 0) cumOffset += (minSec + Math.random() * (maxSec - minSec)) * 1000;
      return makeTx(cumOffset);
    }));

    const schedule = () => {
      const delay = (minSec + Math.random() * (maxSec - minSec)) * 1000;
      timerRef.current = setTimeout(() => {
        setItems(prev => [makeTx(), ...prev.slice(0, 7)]);
        schedule();
      }, delay);
    };
    schedule();

    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [currencies.length, siteSettings.ticker_visible, siteSettings.ticker_interval_sec, siteSettings.ticker_interval_max_sec]); // eslint-disable-line

  if (!items.length || siteSettings.ticker_visible === "false") return null;

  void tick; // Принудительный ре-рендер для обновления времени

  return (
    <section style={{ padding: "52px 0 52px", borderTop: "1px solid rgba(40,80,180,0.1)" }}>
      <style>{`
        @keyframes tickerSlideIn {
          from { opacity: 0; transform: translateY(-18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes tickerNewDot {
          0%   { opacity: 0; transform: scale(0); }
          50%  { opacity: 1; transform: scale(1.4); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 48px" }}>
        {/* Заголовок */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, color: "#00D4B4", fontWeight: 700, letterSpacing: 2.5,
                textTransform: "uppercase", marginBottom: 4, opacity: 0.7 }}>Активность</div>
              <h2 style={{ fontFamily: "var(--cs-font)", fontSize: 20, fontWeight: 800,
                color: "#E8F4F0", margin: 0, letterSpacing: -0.4 }}>Последние обмены</h2>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 12px 5px 9px",
            borderRadius: 8, background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.15)" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#22C55E",
              boxShadow: "0 0 7px rgba(34,197,94,0.9)", flexShrink: 0, animation: "pulse 2s infinite" }}/>
            <span style={{ fontSize: 11, fontWeight: 600, color: "rgba(34,197,94,0.85)" }}>live</span>
          </div>
        </div>

        {/* Список транзакций */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 10 }}>
          {items.map((tx, i) => {
            const fc = currencies.find(c => c.ticker === tx.from);
            const tc = currencies.find(c => c.ticker === tx.to);
            const isNew = i === 0;

            const toAmt = fc && tc && tc.rate_usd > 0
              ? ((tx.amount * fc.rate_usd) / tc.rate_usd).toFixed(
                  tc.rate_usd >= 1000 ? 5 : tc.rate_usd >= 1 ? 3 : 1
                )
              : null;

            const usdVal = fc?.rate_usd > 0
              ? Math.round(tx.amount * fc.rate_usd)
              : null;

            const diffMs = Date.now() - tx.ts;

            return (
              <div
                key={tx.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
                  borderRadius: 14,
                  background: isNew
                    ? "rgba(0,212,180,0.07)"
                    : "rgba(255,255,255,0.03)",
                  border: `1px solid ${isNew ? "rgba(0,212,180,0.2)" : "rgba(255,255,255,0.06)"}`,
                  animation: isNew ? "tickerSlideIn 0.35s ease" : "none",
                  transition: "background 0.4s",
                }}
              >
                {/* Новая транзакция — dot */}
                {isNew && (
                  <span style={{ width: 5, height: 5, borderRadius: "50%", flexShrink: 0,
                    background: "#00D4B4", boxShadow: "0 0 6px #00D4B4",
                    animation: "tickerNewDot 0.4s ease" }} />
                )}

                {/* FROM */}
                <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                  {fc
                    ? <CoinIcon c={fc} size={26} />
                    : <div style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(255,255,255,0.08)", flexShrink: 0 }}/>
                  }
                  <div style={{ lineHeight: 1.2, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#E8F4F0", whiteSpace: "nowrap" }}>
                      {tx.amount}{" "}
                      <span style={{ fontSize: 10, fontWeight: 500, color: "rgba(232,244,240,0.4)" }}>{tx.from}</span>
                    </div>
                    {usdVal !== null && (
                      <div style={{ fontSize: 9, color: "rgba(232,244,240,0.25)" }}>≈${usdVal}</div>
                    )}
                  </div>
                </div>

                {/* Arrow */}
                <svg width="16" height="10" viewBox="0 0 16 10" fill="none" style={{ opacity: 0.2, flexShrink: 0 }}>
                  <path d="M1 5h14M10 1l4 4-4 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>

                {/* TO */}
                <div style={{ display: "flex", alignItems: "center", gap: 7, flex: 1, minWidth: 0 }}>
                  {tc
                    ? <CoinIcon c={tc} size={26} />
                    : <div style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(255,255,255,0.08)", flexShrink: 0 }}/>
                  }
                  <div style={{ lineHeight: 1.2, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700,
                      color: isNew ? "#00D4B4" : "rgba(110,231,212,0.85)", whiteSpace: "nowrap" }}>
                      {toAmt ?? "—"}{" "}
                      <span style={{ fontSize: 10, fontWeight: 500,
                        color: isNew ? "rgba(0,212,180,0.5)" : "rgba(110,231,212,0.35)" }}>{tx.to}</span>
                    </div>
                  </div>
                </div>

                {/* Время */}
                <div style={{ fontSize: 10, color: "rgba(232,244,240,0.22)", flexShrink: 0, textAlign: "right" }}>
                  {fmtAgo(diffMs)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

export default LiveTicker;
