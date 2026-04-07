import { useState } from "react";
import { COINCAP_MAP } from "../../constants";

export default function CoinIcon({ c, size = 28 }) {
  const [err, setErr] = useState(false);
  const cid = c?.ticker ? COINCAP_MAP[c.ticker] : null;
  const src = !err && (c?.icon_url || (cid ? `https://assets.coincap.io/assets/icons/${cid}@2x.png` : null));

  if (src) {
    return (
      <img
        src={src}
        alt={c?.ticker}
        onError={() => setErr(true)}
        style={{ width: size, height: size, borderRadius: "50%", objectFit: "contain", flexShrink: 0 }}
      />
    );
  }

  const color = c?.color || "#6366F1";
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: `linear-gradient(135deg,${color}44,${color}18)`,
      border: `1.5px solid ${color}50`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: Math.round(size * 0.42), color, fontWeight: 800,
    }}>
      {c?.icon_symbol || c?.ticker?.[0] || "?"}
    </div>
  );
}
