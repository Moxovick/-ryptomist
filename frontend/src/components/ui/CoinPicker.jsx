import { useState, useEffect, useRef } from "react";
import CoinIcon from "./CoinIcon";

export default function CoinPicker({ currencies, selected, onSelect }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const cur = currencies.find(c => c.ticker === selected) || currencies[0];
  if (!cur) return null;

  const list = currencies.filter(c =>
    c.ticker.toLowerCase().includes(q.toLowerCase()) ||
    c.name.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div ref={ref} style={{ position: "relative", flexShrink: 0 }}>
      <button
        onClick={() => { setOpen(!open); setQ(""); }}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "4px 2px", borderRadius: 4, cursor: "pointer",
          background: "none", border: "none",
          transition: "opacity 0.12s", fontFamily: "var(--cs-font)",
          whiteSpace: "nowrap", opacity: open ? 0.75 : 1,
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = "0.7"}
        onMouseLeave={e => e.currentTarget.style.opacity = "1"}
      >
        <CoinIcon c={cur} size={26} />
        <div style={{ textAlign: "left" }}>
          <div style={{ color: "#E8F4F0", fontWeight: 700, fontSize: 14, letterSpacing: -0.2, lineHeight: 1.15 }}>
            {cur.ticker}
          </div>
          <div style={{ color: "rgba(232,244,240,0.28)", fontSize: 9.5, lineHeight: 1 }}>
            {cur.name.length > 10 ? cur.name.slice(0, 9) + "…" : cur.name}
          </div>
        </div>
        <svg width="8" height="5" viewBox="0 0 8 5" style={{
          opacity: 0.3, transform: open ? "rotate(180deg)" : "none",
          transition: "0.15s", marginLeft: 1, flexShrink: 0,
        }}>
          <path d="M1 1L4 4L7 1" stroke="#fff" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 5px)", right: 0, width: 240, zIndex: 500,
          background: "#0A1020", border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 8, boxShadow: "0 16px 48px rgba(0,0,0,0.9)",
          maxHeight: 300, display: "flex", flexDirection: "column",
        }}>
          <div style={{ padding: "7px 7px 3px", flexShrink: 0 }}>
            <input
              autoFocus
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Поиск…"
              style={{
                width: "100%", padding: "6px 10px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 5, color: "#E8F4F0", fontSize: 12,
                outline: "none", boxSizing: "border-box", fontFamily: "var(--cs-font)",
              }}
            />
          </div>
          <div style={{ overflowY: "auto", flex: 1 }}>
            {list.map(c => (
              <button
                key={c.ticker}
                onClick={() => { onSelect(c.ticker); setOpen(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: 9,
                  padding: "7px 10px", width: "100%", border: "none",
                  background: c.ticker === selected ? "rgba(0,212,180,0.07)" : "transparent",
                  cursor: "pointer", fontFamily: "var(--cs-font)",
                  boxSizing: "border-box", transition: "background 0.1s",
                }}
                onMouseEnter={e => { if (c.ticker !== selected) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                onMouseLeave={e => { if (c.ticker !== selected) e.currentTarget.style.background = "transparent"; }}
              >
                <CoinIcon c={c} size={20} />
                <div style={{ flex: 1, textAlign: "left" }}>
                  <div style={{ color: "#E8F4F0", fontWeight: 600, fontSize: 12 }}>{c.ticker}</div>
                  <div style={{ color: "rgba(232,244,240,0.28)", fontSize: 9.5 }}>{c.name}</div>
                </div>
                {c.ticker === selected && <span style={{ color: "#00D4B4", fontSize: 10 }}>✓</span>}
              </button>
            ))}
            {!list.length && (
              <div style={{ padding: 14, textAlign: "center", color: "rgba(255,255,255,0.2)", fontSize: 12 }}>
                Не найдено
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
