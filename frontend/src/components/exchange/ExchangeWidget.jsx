import { useState, useEffect, memo } from "react";
import { apiPost } from "../../api";
import CoinPicker from "../ui/CoinPicker";

// Выбор сети — компактная строка кнопок
function NetworkSelector({ networks, selected, onSelect }) {
  if (!networks || networks.length === 0) return null;
  if (networks.length === 1) {
    return (
      <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 10, color: "rgba(232,244,240,0.25)", textTransform: "uppercase", letterSpacing: 0.8 }}>Сеть:</span>
        <span style={{ fontSize: 11, color: "rgba(232,244,240,0.5)", fontWeight: 600 }}>{networks[0].network_name}</span>
      </div>
    );
  }
  return (
    <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
      <span style={{ fontSize: 10, color: "rgba(232,244,240,0.25)", textTransform: "uppercase", letterSpacing: 0.8, marginRight: 2 }}>Сеть:</span>
      {networks.map(n => {
        const active = selected === n.network_code;
        return (
          <button key={n.network_code} onClick={() => onSelect(n.network_code)}
            style={{
              padding: "3px 10px", borderRadius: 6, border: "none", cursor: "pointer",
              fontFamily: "var(--cs-font)", fontSize: 11, fontWeight: active ? 700 : 500,
              background: active ? "rgba(0,212,180,0.15)" : "rgba(255,255,255,0.05)",
              color: active ? "#00D4B4" : "rgba(232,244,240,0.4)",
              outline: active ? "1px solid rgba(0,212,180,0.35)" : "1px solid transparent",
              transition: "all 0.15s",
            }}
            onMouseEnter={e => { if (!active) { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.color = "rgba(232,244,240,0.7)"; } }}
            onMouseLeave={e => { if (!active) { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "rgba(232,244,240,0.4)"; } }}
          >
            {n.network_code}
          </button>
        );
      })}
    </div>
  );
}

const ExchangeWidget = memo(function ExchangeWidget({ currencies, siteSettings, onOrderCreated }) {
  const [fromTicker,   setFromTicker]   = useState("");
  const [toTicker,     setToTicker]     = useState("");
  const [fromAmt,      setFromAmt]      = useState("0.1");
  const [toAmt,        setToAmt]        = useState("");
  const [calcDir,      setCalcDir]      = useState("from");
  const [isCalc,       setIsCalc]       = useState(false);
  const [fromNetwork,  setFromNetwork]  = useState("");
  const [toNetwork,    setToNetwork]    = useState("");
  const [wallet,       setWallet]       = useState("");
  const [email,        setEmail]        = useState("");
  const [walletErr,    setWalletErr]    = useState("");
  const [emailErr,     setEmailErr]     = useState("");
  const [submitting,   setSubmitting]   = useState(false);
  const [orderErr,     setOrderErr]     = useState("");

  const fee = 0;

  useEffect(() => {
    if (currencies.length < 2) return;
    if (!fromTicker) setFromTicker(currencies[0]?.ticker || "");
    if (!toTicker)   setToTicker(currencies[2]?.ticker || currencies[1]?.ticker || "");
  }, [currencies.length]); // eslint-disable-line

  useEffect(() => {
    const cur = currencies.find(c => c.ticker === fromTicker);
    const def = cur?.networks?.find(n => n.is_default) || cur?.networks?.[0];
    setFromNetwork(def?.network_code || "");
  }, [fromTicker, currencies]);

  useEffect(() => {
    const cur = currencies.find(c => c.ticker === toTicker);
    const def = cur?.networks?.find(n => n.is_default) || cur?.networks?.[0];
    setToNetwork(def?.network_code || "");
  }, [toTicker, currencies]);

  const fromCur = currencies.find(c => c.ticker === fromTicker);
  const toCur   = currencies.find(c => c.ticker === toTicker);
  const sameCurrency = fromTicker && toTicker && fromTicker === toTicker;

  const MIN_USD = 10;
  const MAX_USD = 1_000_000;
  const amountUsd = fromCur && parseFloat(fromAmt) > 0 ? parseFloat(fromAmt) * fromCur.rate_usd : 0;
  const belowMin = fromCur && parseFloat(fromAmt) > 0 && amountUsd < MIN_USD;
  const aboveMax = fromCur && parseFloat(fromAmt) > 0 && amountUsd > MAX_USD;
  const amountErr = belowMin || aboveMax;

  const canSubmit = fromAmt && parseFloat(fromAmt) > 0 && toAmt && !isCalc && !sameCurrency && !amountErr;

  useEffect(() => {
    if (!fromCur || !toCur) return;
    if (calcDir === "from") {
      if (!fromAmt || isNaN(fromAmt) || parseFloat(fromAmt) <= 0) { setToAmt(""); return; }
      setIsCalc(true);
      const t = setTimeout(() => {
        const prec = toCur.rate_usd >= 100 ? 6 : toCur.rate_usd >= 1 ? 4 : 2;
        setToAmt(((parseFloat(fromAmt) * fromCur.rate_usd * (1 - fee)) / toCur.rate_usd).toFixed(prec));
        setIsCalc(false);
      }, 280);
      return () => clearTimeout(t);
    } else {
      if (!toAmt || isNaN(toAmt) || parseFloat(toAmt) <= 0) { setFromAmt(""); return; }
      setIsCalc(true);
      const t = setTimeout(() => {
        const prec = fromCur.rate_usd >= 100 ? 6 : fromCur.rate_usd >= 1 ? 4 : 2;
        setFromAmt(((parseFloat(toAmt) * toCur.rate_usd) / (fromCur.rate_usd * (1 - fee))).toFixed(prec));
        setIsCalc(false);
      }, 280);
      return () => clearTimeout(t);
    }
  }, [fromAmt, toAmt, fromTicker, toTicker, fee, fromCur?.rate_usd, toCur?.rate_usd]); // eslint-disable-line

  const swap = () => {
    setFromTicker(toTicker);
    setToTicker(fromTicker);
    setFromAmt(toAmt || "0.1");
    setCalcDir("from");
  };

  const submit = async () => {
    let ok = true;
    if (!wallet.trim()) { setWalletErr("Введите адрес кошелька"); ok = false; }
    else if (wallet.trim().length < 20) { setWalletErr("Адрес слишком короткий"); ok = false; }
    if (!email.trim()) { setEmailErr("Email обязателен"); ok = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEmailErr("Некорректный email"); ok = false; }
    if (!ok) return;

    setSubmitting(true);
    setOrderErr("");
    try {
      const data = await apiPost("/orders", {
        from_currency: fromTicker,
        to_currency: toTicker,
        from_amount: parseFloat(fromAmt),
        client_wallet: wallet.trim(),
        client_email: email.trim(),
      });
      window.location.href = `/pay/${data.id}`;
    } catch (e) {
      setOrderErr(e.message);
    }
    setSubmitting(false);
  };

  const INP = { background: "none", border: "none", outline: "none", fontFamily: "var(--cs-font)", color: "#E8F4F0" };
  const active = canSubmit && !submitting;

  return (
    <>
      <style>{`
        @keyframes widgetSpin   { to { transform: rotate(360deg); } }
        @keyframes btnGlowPulse { 0%,100%{filter:brightness(1)} 50%{filter:brightness(1.12)} }
        @keyframes btnShimmer   { 0%{background-position:200% center} 100%{background-position:-200% center} }
      `}</style>

      {/* ── Rotating gradient border wrapper ── */}
      <div style={{ position: "relative", borderRadius: 21, padding: "1.5px" }}>
        {/* Animated border layer */}
        <div style={{ position: "absolute", inset: 0, borderRadius: 21, overflow: "hidden", pointerEvents: "none" }}>
          <div style={{
            position: "absolute",
            top: "50%", left: "50%",
            width: "210%", height: "210%",
            transform: "translate(-50%, -50%)",
            background: "conic-gradient(from 0deg, transparent 0deg, rgba(0,212,180,0.55) 60deg, rgba(0,160,220,0.35) 120deg, transparent 180deg, transparent 300deg, rgba(0,212,180,0.3) 360deg)",
            animation: "widgetSpin 5s linear infinite",
          }}/>
        </div>

        {/* Card content */}
        <div style={{ position: "relative", borderRadius: 20, background: "rgba(8,12,26,0.99)", backdropFilter: "blur(40px)", boxShadow: "0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.03)" }}>

          {/* Currency rows */}
          <div style={{ padding: "6px 6px 0" }}>

            {/* FROM */}
            <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 14, padding: "14px 18px 14px", transition: "background 0.2s" }}
              onFocusCapture={e => e.currentTarget.style.background = "rgba(255,255,255,0.055)"}
              onBlurCapture={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}>
              <div style={{ fontSize: 11, color: "rgba(232,244,240,0.35)", fontWeight: 500, marginBottom: 10 }}>Отправляете</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input
                  value={fromAmt}
                  type="text"
                  inputMode="decimal"
                  onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ""); setFromAmt(v); setCalcDir("from"); }}
                  style={{ ...INP, fontSize: 30, fontWeight: 700, letterSpacing: -1, flex: 1, minWidth: 0, width: "100%" }}
                  placeholder="0"
                />
                <CoinPicker currencies={currencies} selected={fromTicker} onSelect={t => { setFromTicker(t); setCalcDir("from"); }} />
              </div>
              <NetworkSelector
                networks={fromCur?.networks || []}
                selected={fromNetwork}
                onSelect={setFromNetwork}
              />
              {fromCur && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                  {belowMin ? (
                    <span style={{ fontSize: 11, color: "#EF4444" }}>
                      Минимум ${MIN_USD} ≈ {(MIN_USD / fromCur.rate_usd < 1
                        ? (MIN_USD / fromCur.rate_usd).toFixed(6)
                        : (MIN_USD / fromCur.rate_usd).toFixed(4)
                      )} {fromCur.ticker}
                    </span>
                  ) : aboveMax ? (
                    <span style={{ fontSize: 11, color: "#EF4444" }}>
                      Максимум ${MAX_USD.toLocaleString()} ≈ {(MAX_USD / fromCur.rate_usd).toFixed(2)} {fromCur.ticker}
                    </span>
                  ) : (
                    <span style={{ fontSize: 11, color: "rgba(232,244,240,0.25)" }}>
                      Мин. ${MIN_USD} · Макс. ${MAX_USD.toLocaleString()}
                    </span>
                  )}
                  {amountUsd > 0 && (
                    <span style={{ fontSize: 11, color: amountErr ? "#EF4444" : "rgba(232,244,240,0.35)" }}>
                      ≈ ${amountUsd < 1 ? amountUsd.toFixed(4) : amountUsd.toLocaleString("en", { maximumFractionDigits: 2 })}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Swap */}
            <div style={{ display: "flex", justifyContent: "center", margin: "-1px 0", position: "relative", zIndex: 1 }}>
              <button
                onClick={swap}
                title="Поменять"
                style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(8,12,26,0.99)", border: "1px solid rgba(255,255,255,0.1)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "transform 0.25s cubic-bezier(.34,1.56,.64,1), border-color 0.2s, box-shadow 0.2s", padding: 0, boxShadow: "0 2px 8px rgba(0,0,0,0.4)" }}
                onMouseEnter={e => { e.currentTarget.style.transform = "rotate(180deg)"; e.currentTarget.style.borderColor = "rgba(0,212,180,0.5)"; e.currentTarget.style.boxShadow = "0 0 12px rgba(0,212,180,0.2)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "rotate(0deg)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.4)"; }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2v12M8 2L5 5M8 2l3 3" stroke="rgba(232,244,240,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M8 14l-3-3M8 14l3-3" stroke="rgba(232,244,240,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>

            {/* TO */}
            <div style={{ background: "rgba(0,212,180,0.05)", borderRadius: 14, padding: "14px 18px 14px", marginBottom: 6, border: "1px solid rgba(0,212,180,0.08)", transition: "border-color 0.2s" }}
              onFocusCapture={e => e.currentTarget.style.borderColor = "rgba(0,212,180,0.18)"}
              onBlurCapture={e => e.currentTarget.style.borderColor = "rgba(0,212,180,0.08)"}>
              <div style={{ fontSize: 11, color: "rgba(0,212,180,0.55)", fontWeight: 500, marginBottom: 10 }}>Получаете</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input
                  value={toAmt}
                  type="text"
                  inputMode="decimal"
                  readOnly={isCalc}
                  onChange={e => { if (!isCalc) { const v = e.target.value.replace(/[^0-9.]/g, ""); setToAmt(v); setCalcDir("to"); } }}
                  style={{ ...INP, fontSize: 30, fontWeight: 700, letterSpacing: -1, flex: 1, minWidth: 0, width: "100%", color: "#00D4B4" }}
                  placeholder="0"
                />
                <CoinPicker currencies={currencies} selected={toTicker} onSelect={t => { setToTicker(t); setCalcDir("from"); }} />
              </div>
              <NetworkSelector
                networks={toCur?.networks || []}
                selected={toNetwork}
                onSelect={setToNetwork}
              />
            </div>
          </div>

          {/* Address + Email + Submit */}
          <div style={{ padding: "10px 14px 14px", display: "flex", flexDirection: "column", gap: 8 }}>

            {/* Wallet */}
            <div style={{ position: "relative" }}>
              <input
                value={wallet}
                onChange={e => { setWallet(e.target.value); setWalletErr(""); }}
                placeholder={toCur ? `${toCur.ticker}${toNetwork ? ` (${toNetwork})` : ""} адрес получателя` : "Адрес кошелька"}
                style={{
                  width: "100%", padding: "13px 44px 13px 14px",
                  background: "rgba(255,255,255,0.04)",
                  border: `1.5px solid ${walletErr ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.07)"}`,
                  borderRadius: 12, color: "#E8F4F0", fontSize: 13, outline: "none",
                  fontFamily: "var(--cs-font)", letterSpacing: 0.2,
                  boxSizing: "border-box", transition: "border-color 0.18s, box-shadow 0.18s",
                }}
                onFocus={e => { e.target.style.borderColor = "rgba(0,212,180,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(0,212,180,0.07)"; }}
                onBlur={e => { e.target.style.borderColor = walletErr ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.07)"; e.target.style.boxShadow = "none"; }}
              />
              <button
                onClick={() => navigator.clipboard?.readText().then(t => { if (t) setWallet(t); }).catch(() => {})}
                title="Вставить из буфера"
                style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.2)", padding: 4, display: "flex", transition: "color 0.15s" }}
                onMouseEnter={e => e.currentTarget.style.color = "#00D4B4"}
                onMouseLeave={e => e.currentTarget.style.color = "rgba(255,255,255,0.2)"}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="5" y="2" width="8" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                  <path d="M3 4H2.5A1.5 1.5 0 001 5.5v8A1.5 1.5 0 002.5 15H10a1.5 1.5 0 001.5-1.5V13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>
              </button>
              {walletErr && <div style={{ fontSize: 11, color: "#EF4444", marginTop: 4 }}>{walletErr}</div>}
            </div>

            {/* Email */}
            <input
              value={email}
              onChange={e => { setEmail(e.target.value); setEmailErr(""); }}
              placeholder="Email для уведомлений"
              type="email"
              style={{
                width: "100%", padding: "13px 14px",
                background: "rgba(255,255,255,0.03)",
                border: `1.5px solid ${emailErr ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.06)"}`,
                borderRadius: 12, color: "rgba(232,244,240,0.6)", fontSize: 13,
                outline: "none", fontFamily: "var(--cs-font)",
                boxSizing: "border-box", transition: "border-color 0.18s, box-shadow 0.18s",
              }}
              onFocus={e => { e.target.style.borderColor = "rgba(0,212,180,0.4)"; e.target.style.boxShadow = "0 0 0 3px rgba(0,212,180,0.06)"; }}
              onBlur={e => { e.target.style.borderColor = emailErr ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.06)"; e.target.style.boxShadow = "none"; }}
            />
            {emailErr && <div style={{ fontSize: 11, color: "#EF4444", marginTop: -4 }}>{emailErr}</div>}

            {sameCurrency && (
              <div style={{ padding: "9px 13px", background: "rgba(239,68,68,0.07)", borderRadius: 10, color: "#EF4444", fontSize: 12 }}>
                Выберите разные валюты
              </div>
            )}
            {orderErr && (
              <div style={{ padding: "9px 13px", background: "rgba(239,68,68,0.07)", borderRadius: 10, color: "#EF4444", fontSize: 12 }}>
                {orderErr}
              </div>
            )}

            {/* Submit — with glow pulse when active */}
            <button
              onClick={submit}
              disabled={!canSubmit || submitting}
              style={{
                width: "100%", padding: "16px", border: "none", borderRadius: 14,
                fontSize: 15, fontWeight: 800, marginTop: 4,
                cursor: active ? "pointer" : "default",
                fontFamily: "var(--cs-font)",
                background: active
                  ? "linear-gradient(135deg, #00B386 0%, #00D4B4 50%, #00C4A8 100%)"
                  : "rgba(255,255,255,0.05)",
                backgroundSize: active ? "200% auto" : "unset",
                color: active ? "#001f18" : "rgba(232,244,240,0.18)",
                animation: active ? "btnGlowPulse 2.5s ease-in-out infinite" : "none",
                boxShadow: active ? "0 8px 28px rgba(0,212,180,0.3)" : "none",
                transition: "background 0.3s, color 0.3s, box-shadow 0.2s, filter 0.2s",
                letterSpacing: 0.2,
              }}
              onMouseEnter={e => { if (active) { e.currentTarget.style.animation = "none"; e.currentTarget.style.filter = "brightness(1.15)"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 12px 36px rgba(0,212,180,0.45)"; } }}
              onMouseLeave={e => { if (active) { e.currentTarget.style.animation = "btnGlowPulse 2.5s ease-in-out infinite"; e.currentTarget.style.filter = ""; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 8px 28px rgba(0,212,180,0.3)"; } }}
            >
              {submitting ? "Создаём заявку…" : sameCurrency ? "Выберите разные валюты" : !toAmt ? "Введите сумму" : "Начать обмен →"}
            </button>

            <p style={{ textAlign: "center", fontSize: 10, color: "rgba(232,244,240,0.12)", margin: 0 }}>
              Используя сайт, вы соглашаетесь с Условиями использования
            </p>
          </div>
        </div>
      </div>
    </>
  );
});

export default ExchangeWidget;
