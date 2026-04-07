import { useState, useEffect, useRef } from "react";
import { apiGet } from "../api";
import SpaceBg from "../components/ui/SpaceBg";
import FontInjector from "../components/ui/FontInjector";
import LogoSVG from "../components/ui/LogoSVG";

const POLL_INTERVAL = 8000;

function GaugeRing({ value, max, color, label, sub, size = 64 }) {
  const r = size * 0.37;
  const cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  const arcLen = circ * 0.75;
  const gapLen = circ * 0.25;
  const progress = max > 0 ? Math.min(1, value / max) : 0;
  const fillLen  = arcLen * progress;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:14 }}>
      <div style={{ flexShrink:0, width:size, height:size }}>
        <svg width={size} height={size} style={{ transform:"rotate(135deg)" }}>
          <circle cx={cx} cy={cy} r={r} fill="none"
            stroke="rgba(255,255,255,0.08)" strokeWidth="5"
            strokeDasharray={`${arcLen} ${gapLen}`} strokeLinecap="round"/>
          {progress > 0 && (
            <circle cx={cx} cy={cy} r={r} fill="none"
              stroke={color} strokeWidth="5"
              strokeDasharray={`${fillLen} ${circ}`} strokeLinecap="round"
              style={{ filter:`drop-shadow(0 0 6px ${color}80)`, transition:"stroke-dasharray 0.8s ease" }}/>
          )}
        </svg>
      </div>
      <div>
        <div style={{ fontSize:12, color:"rgba(232,244,240,0.4)", marginBottom:4, fontWeight:600 }}>{label}</div>
        <div style={{ fontSize:22, fontWeight:900, color, letterSpacing:-0.5 }}>{sub}</div>
      </div>
    </div>
  );
}

function CopyBtn({ label, copied, onClick, mini = false }) {
  const done = copied;
  if (mini) {
    // Иконка-кнопка рядом с текстом
    return (
      <button onClick={onClick} title={done ? "Скопировано" : label}
        style={{
          display:"inline-flex", alignItems:"center", justifyContent:"center",
          width:26, height:26, borderRadius:6, cursor:"pointer", flexShrink:0,
          background: done ? "rgba(34,197,94,0.1)" : "rgba(255,255,255,0.06)",
          border: `1px solid ${done ? "rgba(34,197,94,0.25)" : "rgba(255,255,255,0.09)"}`,
          color: done ? "#22C55E" : "rgba(232,244,240,0.45)",
          transition:"all 0.13s", padding:0,
        }}
        onMouseEnter={e => { if (!done) { e.currentTarget.style.background="rgba(255,255,255,0.1)"; e.currentTarget.style.color="rgba(232,244,240,0.8)"; }}}
        onMouseLeave={e => { if (!done) { e.currentTarget.style.background="rgba(255,255,255,0.06)"; e.currentTarget.style.color="rgba(232,244,240,0.45)"; }}}>
        {done
          ? <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
          : <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><rect x="4" y="4" width="8" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M2.5 2.5H2A1.5 1.5 0 00.5 4v8A1.5 1.5 0 002 13.5h8A1.5 1.5 0 0011.5 12V11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
        }
      </button>
    );
  }
  // Полная кнопка — небольшая, строчная, не во весь блок
  return (
    <button onClick={onClick}
      style={{
        display:"inline-flex", alignItems:"center", gap:6, cursor:"pointer", fontFamily:"inherit",
        padding:"6px 14px", borderRadius:7,
        background:"none",
        border: `1px solid ${done ? "rgba(34,197,94,0.3)" : "rgba(255,255,255,0.13)"}`,
        color: done ? "#22C55E" : "rgba(232,244,240,0.5)",
        fontSize:12, fontWeight:500,
        transition:"all 0.13s",
        whiteSpace:"nowrap",
      }}
      onMouseEnter={e => { if (!done) { e.currentTarget.style.borderColor="rgba(255,255,255,0.25)"; e.currentTarget.style.color="rgba(232,244,240,0.85)"; }}}
      onMouseLeave={e => { if (!done) { e.currentTarget.style.borderColor="rgba(255,255,255,0.13)"; e.currentTarget.style.color="rgba(232,244,240,0.5)"; }}}>
      {done
        ? <><svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="#22C55E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>Скопировано</>
        : <><svg width="11" height="11" viewBox="0 0 14 14" fill="none"><rect x="4" y="4" width="8" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M2.5 2.5H2A1.5 1.5 0 00.5 4v8A1.5 1.5 0 002 13.5h8A1.5 1.5 0 0011.5 12V11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>{label}</>
      }
    </button>
  );
}

export default function PayPage({ orderId }) {
  const [order,    setOrder]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [copied,   setCopied]   = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalSec, setTotalSec] = useState(0);
  const [settings, setSettings] = useState({});
  const pollRef = useRef(null);
  const tickRef = useRef(null);

  const fetchOrder = async () => {
    try {
      const d = await apiGet(`/orders/${orderId}`);
      setOrder(d);
      if (!totalSec && d.expires_at && d.created_at) {
        setTotalSec(Math.round((new Date(d.expires_at) - new Date(d.created_at)) / 1000));
      }
      return d;
    } catch (e) { setError(e.message); return null; }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchOrder();
    apiGet("/settings/public").then(s => setSettings(s || {})).catch(() => {});
    pollRef.current = setInterval(fetchOrder, POLL_INTERVAL);
    return () => clearInterval(pollRef.current);
  }, []); // eslint-disable-line

  useEffect(() => {
    if (!order?.expires_at) return;
    const calc = () => Math.max(0, Math.round((new Date(order.expires_at) - Date.now()) / 1000));
    setTimeLeft(calc());
    tickRef.current = setInterval(() => setTimeLeft(calc()), 1000);
    return () => clearInterval(tickRef.current);
  }, [order?.expires_at]); // eslint-disable-line

  const copy = (text, key) => {
    const done = () => { setCopied(key); setTimeout(() => setCopied(""), 2500); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(() => {});
    else {
      try { const el = document.createElement("textarea"); el.value = text; el.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el); } catch {}
      done();
    }
  };

  const fmt = s => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2,"0")}:${m.toString().padStart(2,"0")}:${sec.toString().padStart(2,"0")}`;
  };
  const fmtD = d => new Date(d).toLocaleString("ru", { day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit" });

  const expired        = order?.status === "cancelled" || (timeLeft === 0 && totalSec > 0 && order?.status === "pending");
  const confirmsNeeded = order?.confirms_needed || 15;
  const confirmsGot    = order?.confirmations || 0;
  const completed = order?.status === "completed" || confirmsGot >= confirmsNeeded;
  const urgent = !expired && !completed && timeLeft < 300 && timeLeft > 0;
  const networkLabel = order?.from?.network || order?.from?.ticker;

  const supportTg    = settings.support_telegram || "";
  const supportEmail = settings.support_email || "";

  const qrUrl = order?.deposit_address
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(order.deposit_address)}&margin=6`
    : null;

  return (
    <div style={{ minHeight:"100vh", background:"transparent", color:"#E8F4F0", fontFamily:"'Outfit',-apple-system,sans-serif" }}>
      <FontInjector />
      <SpaceBg />
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:#030710}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
        @keyframes scalePop{0%{transform:scale(0.7);opacity:0}60%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}
        @keyframes drawCheck{from{stroke-dashoffset:56}to{stroke-dashoffset:0}}
        @keyframes payShimmer{0%{background-position:200% center}100%{background-position:-200% center}}
        @keyframes headerGlow{0%,100%{box-shadow:0 1px 0 rgba(0,212,180,0.06)}50%{box-shadow:0 1px 0 rgba(0,212,180,0.14)}}
        @keyframes confirmBar{0%{background-position:-100% 0}100%{background-position:200% 0}}
        ::selection{background:rgba(0,212,180,0.22)}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-thumb{background:rgba(0,212,180,0.18);border-radius:4px}
      `}</style>

      {/* Header */}
      <div style={{ position:"fixed", top:0, left:0, right:0, zIndex:100, height:56,
        display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 20px",
        background:"rgba(2,4,14,0.97)", backdropFilter:"blur(28px)",
        borderBottom:"1px solid rgba(255,255,255,0.06)",
        animation:"headerGlow 4s ease-in-out infinite" }}>
        <a href="/" style={{ display:"flex", alignItems:"center", gap:8, textDecoration:"none" }}>
          <LogoSVG size={24} />
          <span style={{ fontSize:15, fontWeight:800, color:"#E8F4F0", letterSpacing:-0.3 }}>
            Coinn<span style={{ color:"#00D4B4" }}>swap</span>
          </span>
        </a>
        {order && (
          <button onClick={() => copy(window.location.href, "link")}
            style={{ padding:"6px 14px", background:copied==="link"?"rgba(34,197,94,0.12)":"rgba(255,255,255,0.06)",
              border:"none", borderRadius:8, color:copied==="link"?"#22C55E":"rgba(232,244,240,0.4)",
              fontSize:12, cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" }}>
            {copied==="link" ? "✓ Скопировано" : "Поделиться ссылкой"}
          </button>
        )}
      </div>

      <div style={{ paddingTop:72, paddingBottom:56, display:"flex", justifyContent:"center" }}>
        <div style={{ width:"100%", maxWidth:520, padding:"0 16px", animation:"fadeUp 0.35s ease" }}>

          {/* Loading */}
          {loading && (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:18, paddingTop:120 }}>
              <div style={{ width:40, height:40, border:"3px solid rgba(0,212,180,0.15)", borderTopColor:"#00D4B4", borderRadius:"50%", animation:"spin 0.8s linear infinite" }}/>
              <span style={{ color:"rgba(232,244,240,0.35)", fontSize:14 }}>Загружаем заявку…</span>
            </div>
          )}

          {/* Not found */}
          {!loading && error && (
            <div style={{ background:"rgba(10,14,28,0.97)", borderRadius:20, padding:"40px 28px", textAlign:"center", border:"1px solid rgba(239,68,68,0.15)" }}>
              <div style={{ fontSize:48, marginBottom:16 }}>🔍</div>
              <div style={{ fontSize:20, fontWeight:800, marginBottom:10 }}>Заявка не найдена</div>
              <div style={{ fontSize:14, color:"rgba(232,244,240,0.4)", marginBottom:28 }}>Проверьте номер заявки или создайте новую</div>
              <a href="/" style={{ display:"inline-block", padding:"13px 32px", background:"linear-gradient(135deg,#00B386,#00D4B4)", borderRadius:12, color:"#002a20", fontSize:14, fontWeight:800, textDecoration:"none" }}>Создать заявку</a>
            </div>
          )}

          {/* ═══ COMPLETED ═══ */}
          {!loading && !error && order && completed && (
            <div style={{ animation:"fadeUp 0.5s ease" }}>
              <div style={{ background:"rgba(8,14,28,0.99)", borderRadius:22, border:"1px solid rgba(34,197,94,0.22)", overflow:"hidden", boxShadow:"0 0 60px rgba(34,197,94,0.08), 0 32px 80px rgba(0,0,0,0.5)" }}>
                <div style={{ height:2, background:"linear-gradient(90deg,transparent 0%,#22C55E 35%,#00D4B4 65%,transparent 100%)", animation:"payShimmer 3s linear infinite", backgroundSize:"200% 100%" }}/>
                <div style={{ padding:"40px 32px 34px", textAlign:"center" }}>
                  <div style={{ margin:"0 auto 24px", width:84, height:84, animation:"scalePop 0.45s cubic-bezier(.34,1.4,.64,1) both" }}>
                    <svg width="84" height="84" viewBox="0 0 84 84" fill="none">
                      <circle cx="42" cy="42" r="40" fill="rgba(34,197,94,0.1)" stroke="rgba(34,197,94,0.3)" strokeWidth="1.5"/>
                      <path d="M26 43l12 12 20-20" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                        strokeDasharray="56" style={{ animation:"drawCheck 0.35s ease 0.3s both" }}/>
                    </svg>
                  </div>
                  <div style={{ fontSize:28, fontWeight:900, color:"#E8F4F0", letterSpacing:-0.5, marginBottom:8 }}>Обмен завершён</div>
                  <div style={{ fontSize:14, color:"rgba(232,244,240,0.4)", marginBottom:32 }}>Средства отправлены на ваш кошелёк</div>

                  <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"20px 22px", marginBottom:14, textAlign:"left" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:14 }}>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:11, color:"rgba(232,244,240,0.3)", fontWeight:700, textTransform:"uppercase", letterSpacing:1, marginBottom:6 }}>Отправлено</div>
                        <div style={{ fontSize:26, fontWeight:900, color:"rgba(232,244,240,0.9)", letterSpacing:-0.5, lineHeight:1 }}>{order.from?.amount}</div>
                        <div style={{ fontSize:14, fontWeight:700, color: order.from?.color || "rgba(232,244,240,0.4)", marginTop:4 }}>{order.from?.ticker}</div>
                      </div>
                      <div style={{ width:38, height:38, borderRadius:"50%", background:"rgba(0,212,180,0.08)", border:"1px solid rgba(0,212,180,0.18)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                          <path d="M3 9h12M9 4l5 5-5 5" stroke="#00D4B4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                      <div style={{ flex:1, textAlign:"right" }}>
                        <div style={{ fontSize:11, color:"rgba(0,212,180,0.5)", fontWeight:700, textTransform:"uppercase", letterSpacing:1, marginBottom:6 }}>Получено</div>
                        <div style={{ fontSize:26, fontWeight:900, color:"#00D4B4", letterSpacing:-0.5, lineHeight:1 }}>{order.to?.amount}</div>
                        <div style={{ fontSize:14, fontWeight:700, color:"rgba(0,212,180,0.6)", marginTop:4 }}>{order.to?.ticker}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.05)", borderRadius:10, padding:"12px 16px", marginBottom:28, textAlign:"left" }}>
                    {[
                      { l:"Заявка", v:order.id, mono:true },
                      { l:"Кошелёк получателя", v:order.client_wallet ? order.client_wallet.slice(0,10)+"…"+order.client_wallet.slice(-6) : "—", mono:true },
                    ].map((row,i) => (
                      <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", ...(i>0 ? { marginTop:8, paddingTop:8, borderTop:"1px solid rgba(255,255,255,0.04)" } : {}) }}>
                        <span style={{ fontSize:12, color:"rgba(232,244,240,0.28)", fontWeight:600 }}>{row.l}</span>
                        <span style={{ fontSize:12, color:"rgba(232,244,240,0.6)", fontFamily:row.mono?"monospace":"inherit", fontWeight:700 }}>{row.v}</span>
                      </div>
                    ))}
                  </div>

                  <a href="/" style={{ display:"block", padding:"15px", background:"linear-gradient(135deg,#00B386,#00D4B4)", borderRadius:13, color:"#001a14", fontSize:15, fontWeight:800, textDecoration:"none", textAlign:"center" }}>
                    Новый обмен →
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* ═══ EXPIRED ═══ */}
          {!loading && !error && order && !completed && expired && (
            <div style={{ background:"rgba(10,14,28,0.97)", borderRadius:22, padding:"40px 28px", textAlign:"center", border:"1px solid rgba(239,68,68,0.15)" }}>
              <div style={{ width:72, height:72, borderRadius:"50%", background:"rgba(239,68,68,0.08)", border:"1.5px solid rgba(239,68,68,0.25)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px" }}>
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none"><path d="M6 6l18 18M24 6L6 24" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round"/></svg>
              </div>
              <div style={{ fontSize:22, fontWeight:800, marginBottom:10 }}>Время вышло</div>
              <div style={{ fontSize:14, color:"rgba(232,244,240,0.4)", lineHeight:1.7, marginBottom:24 }}>Создайте новую заявку — курс пересчитается</div>
              <a href="/" style={{ display:"block", padding:"14px", background:"linear-gradient(135deg,#00B386,#00D4B4)", borderRadius:13, color:"#002a20", fontSize:14, fontWeight:800, textDecoration:"none", textAlign:"center", marginBottom:12 }}>Создать новую заявку →</a>
              <div style={{ fontSize:12, color:"rgba(232,244,240,0.2)" }}>Если оплата была отправлена — напишите в поддержку: <span style={{ fontFamily:"monospace", color:"rgba(232,244,240,0.4)" }}>{order.id}</span></div>
            </div>
          )}

          {/* ═══ MAIN PAYMENT SCREEN ═══ */}
          {!loading && !error && order && !completed && !expired && (
            <div>

              {/* ── FROM → TO header ── */}
              <div style={{ background:"rgba(10,14,28,0.98)", borderRadius:20, border:"1px solid rgba(0,212,180,0.12)", padding:"22px 22px 18px", marginBottom:12, boxShadow:"0 0 30px rgba(0,212,180,0.04)" }}>
                {/* Shimmer accent line */}
                <div style={{ height:2, borderRadius:2, marginBottom:18,
                  backgroundImage:"linear-gradient(90deg, transparent 0%, rgba(0,212,180,0.5) 30%, rgba(0,180,220,0.6) 50%, rgba(0,212,180,0.5) 70%, transparent 100%)",
                  backgroundSize:"200% 100%", animation:"payShimmer 4s linear infinite" }}/>

                {/* Amount block — vertical */}
                {(() => {
                  const fromLen = String(order.from?.amount || "").length;
                  const toLen   = String(order.to?.amount   || "").length;
                  const fromFs  = fromLen <= 7 ? 44 : fromLen <= 10 ? 34 : fromLen <= 13 ? 26 : 20;
                  const toFs    = toLen   <= 7 ? 44 : toLen   <= 10 ? 34 : toLen   <= 13 ? 26 : 20;
                  return (
                <div style={{ marginBottom:16 }}>
                  {/* FROM */}
                  <div style={{ marginBottom:10 }}>
                    <div style={{ fontSize:11, color:"rgba(232,244,240,0.3)", fontWeight:700, textTransform:"uppercase", letterSpacing:1.2, marginBottom:5 }}>Вы отправляете</div>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <span style={{ fontSize:fromFs, fontWeight:900, color:"#E8F4F0", letterSpacing:-1, lineHeight:1 }}>{order.from?.amount}</span>
                      <span style={{ fontSize:Math.round(fromFs * 0.42), fontWeight:700, color: order.from?.color || "rgba(232,244,240,0.4)", alignSelf:"flex-end", paddingBottom:2 }}>{order.from?.ticker}</span>
                      <CopyBtn label="Копировать" copied={copied==="amount"} onClick={() => copy(String(order.from?.amount), "amount")} mini />
                    </div>
                  </div>
                  {/* Divider arrow */}
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                    <div style={{ flex:1, height:1, background:"rgba(255,255,255,0.05)" }}/>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <path d="M9 3v12M4 10l5 5 5-5" stroke="rgba(0,212,180,0.35)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div style={{ flex:1, height:1, background:"rgba(255,255,255,0.05)" }}/>
                  </div>
                  {/* TO */}
                  <div>
                    <div style={{ fontSize:11, color:"rgba(0,212,180,0.5)", fontWeight:700, textTransform:"uppercase", letterSpacing:1.2, marginBottom:5 }}>Вы получаете</div>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <span style={{ fontSize:toFs, fontWeight:900, color:"#00D4B4", letterSpacing:-1, lineHeight:1 }}>{order.to?.amount}</span>
                      <span style={{ fontSize:Math.round(toFs * 0.42), fontWeight:700, color:"rgba(0,212,180,0.55)", alignSelf:"flex-end", paddingBottom:2 }}>{order.to?.ticker}</span>
                    </div>
                  </div>
                </div>
                  );
                })()}

                {/* Network + urgent row */}
                <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 12px", background:"rgba(255,255,255,0.04)", borderRadius:8, border:"1px solid rgba(255,255,255,0.07)" }}>
                    <span style={{ fontSize:11, color:"rgba(232,244,240,0.3)", fontWeight:600 }}>Сеть:</span>
                    <span style={{ fontSize:12, fontWeight:700, color:"rgba(232,244,240,0.7)" }}>{networkLabel}</span>
                  </div>
                  {urgent && (
                    <div style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 12px", background:"rgba(239,68,68,0.08)", borderRadius:8, border:"1px solid rgba(239,68,68,0.2)", flex:1 }}>
                      <span style={{ width:6, height:6, borderRadius:"50%", background:"#EF4444", boxShadow:"0 0 8px #EF4444", animation:"pulse 1.2s infinite", flexShrink:0 }}/>
                      <span style={{ fontSize:12, fontWeight:700, color:"#EF4444" }}>Срочно! Осталось меньше 5 минут</span>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Address ── */}
              <div style={{ background:"rgba(10,14,28,0.98)", borderRadius:20, border:"1px solid rgba(0,212,180,0.1)", padding:"22px 22px", marginBottom:12, boxShadow:"0 0 24px rgba(0,212,180,0.03)" }}>
                <div style={{ fontSize:11, color:"rgba(232,244,240,0.3)", fontWeight:700, textTransform:"uppercase", letterSpacing:1.2, marginBottom:16, textAlign:"center" }}>
                  Адрес для оплаты
                </div>

                <div style={{ display:"flex", gap:16, alignItems:"center" }}>
                  {/* QR LEFT */}
                  {qrUrl && (
                    <div style={{ flexShrink:0, width:120, height:120, borderRadius:14, overflow:"hidden", background:"#fff", padding:5,
                      boxShadow:"0 0 0 1px rgba(0,212,180,0.2), 0 0 20px rgba(0,212,180,0.12)",
                      animation:"qrGlow 3s ease-in-out infinite" }}>
                      <style>{`@keyframes qrGlow{0%,100%{box-shadow:0 0 0 1px rgba(0,212,180,0.2),0 0 20px rgba(0,212,180,0.12)}50%{box-shadow:0 0 0 1px rgba(0,212,180,0.35),0 0 30px rgba(0,212,180,0.22)}}`}</style>
                      <img src={qrUrl} alt="QR" width={110} height={110} style={{ display:"block", imageRendering:"pixelated" }} onError={e=>{ e.target.parentNode.style.display="none"; }}/>
                    </div>
                  )}

                  {/* Address + warning RIGHT, centered */}
                  <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", gap:10 }}>
                    <code style={{ fontSize:14, color:"#E8F4F0", wordBreak:"break-all", lineHeight:1.75, fontWeight:700, letterSpacing:0.3 }}>
                      {order.deposit_address}
                    </code>
                    <CopyBtn label="Скопировать адрес" copied={copied==="addr"} onClick={() => copy(order.deposit_address, "addr")} />
                    <div style={{ fontSize:12, color:"rgba(232,244,240,0.28)", lineHeight:1.6, background:"rgba(255,165,0,0.05)", borderRadius:8, padding:"8px 12px", border:"1px solid rgba(255,165,0,0.1)", width:"100%" }}>
                      ⚠ Отправьте ровно <b style={{ color:"rgba(232,244,240,0.65)" }}>{order.from?.amount} {order.from?.ticker}</b> одной транзакцией
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Timer only ── */}
              <div style={{ background:"rgba(10,14,28,0.98)", borderRadius:16, border:"1px solid rgba(0,212,180,0.08)", padding:"16px 20px", marginBottom:12, display:"flex", justifyContent:"center" }}>
                <GaugeRing
                  value={timeLeft} max={totalSec}
                  color={urgent ? "#EF4444" : "#F59E0B"}
                  label="Истекает через"
                  sub={timeLeft > 0 ? fmt(timeLeft) : "00:00:00"}
                  size={64}
                />
              </div>

              {/* ── Confirmation blocks ── */}
              <div style={{ background:"rgba(10,14,28,0.98)", borderRadius:16, border:"1px solid rgba(0,212,180,0.08)", padding:"16px 18px", marginBottom:12 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                  <span style={{ fontSize:12, color:"rgba(232,244,240,0.4)", fontWeight:700, textTransform:"uppercase", letterSpacing:0.8 }}>
                    Блоки подтверждения
                  </span>
                  <span style={{ fontSize:13, fontWeight:800, color: confirmsGot >= confirmsNeeded ? "#22C55E" : "#00D4B4" }}>
                    {confirmsGot} / {confirmsNeeded}
                  </span>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
                  {Array.from({ length: confirmsNeeded }).map((_, i) => {
                    const filled = i < confirmsGot;
                    const done   = confirmsGot >= confirmsNeeded;
                    return (
                      <div key={i} style={{
                        height: 14,
                        width: `calc((100% - ${Math.min(confirmsNeeded - 1, 49) * 3}px) / ${Math.min(confirmsNeeded, 50)})`,
                        minWidth: 10,
                        borderRadius: 4,
                        background: filled ? (done ? "#22C55E" : "#00D4B4") : "rgba(255,255,255,0.07)",
                        boxShadow: filled && i === confirmsGot - 1 && !done ? "0 0 8px rgba(0,212,180,0.6)" : "none",
                        transition: `background 0.3s ease ${i * 0.025}s`,
                      }}/>
                    );
                  })}
                </div>
                <div style={{ marginTop:10, fontSize:13 }}>
                  {confirmsGot === 0 && <span style={{ color:"rgba(232,244,240,0.25)" }}>Ожидаем транзакцию в сети…</span>}
                  {confirmsGot > 0 && confirmsGot < confirmsNeeded && <span style={{ color:"#00D4B4" }}>Подтверждается… осталось {confirmsNeeded - confirmsGot}</span>}
                  {confirmsGot >= confirmsNeeded && <span style={{ color:"#22C55E", fontWeight:700 }}>✓ Подтверждения получены</span>}
                </div>
              </div>

              {/* ── Order details ── */}
              <div style={{ background:"rgba(10,14,28,0.98)", borderRadius:14, border:"1px solid rgba(255,255,255,0.06)", padding:"18px 20px", marginBottom:12 }}>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"14px 20px" }}>
                  {[
                    { l:"Заявка",   v:order.id, mono:true },
                    { l:"Создана",  v:order.created_at ? fmtD(order.created_at) : "—" },
                    { l:"Кошелёк",  v:order.client_wallet ? order.client_wallet.slice(0,8)+"…"+order.client_wallet.slice(-5) : "—", mono:true },
                    { l:"Истекает", v:order.expires_at ? fmtD(order.expires_at) : "—" },
                  ].map((r,i) => (
                    <div key={i}>
                      <div style={{ fontSize:11, color:"rgba(232,244,240,0.3)", fontWeight:700, letterSpacing:1, textTransform:"uppercase", marginBottom:5 }}>{r.l}</div>
                      <div style={{ fontSize:15, color:"rgba(232,244,240,0.75)", fontFamily:r.mono?"'Courier New',monospace":"inherit", fontWeight:r.mono?700:500, letterSpacing:r.mono?0.2:0 }}>{r.v}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Support ── */}
              {(supportTg || supportEmail) && (
                <div style={{ background:"rgba(10,14,28,0.98)", borderRadius:14, border:"1px solid rgba(0,212,180,0.09)", padding:"16px 18px", marginBottom:12 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                    <div style={{ width:32, height:32, borderRadius:"50%", background:"rgba(0,212,180,0.08)", border:"1px solid rgba(0,212,180,0.18)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <circle cx="8" cy="8" r="6.5" stroke="#00D4B4" strokeWidth="1.4"/>
                        <path d="M8 7.5v4M8 5.5v.5" stroke="#00D4B4" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <div>
                      <div style={{ fontSize:13, fontWeight:700, color:"#E8F4F0" }}>Нужна помощь?</div>
                      <div style={{ fontSize:11, color:"rgba(232,244,240,0.35)" }}>Укажите номер заявки: <span style={{ fontFamily:"monospace", color:"rgba(232,244,240,0.5)" }}>{order.id}</span></div>
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                    {supportTg && (
                      <a href={supportTg.startsWith("http") ? supportTg : `https://t.me/${supportTg.replace("@","")}`}
                        target="_blank" rel="noopener noreferrer"
                        style={{ display:"flex", alignItems:"center", gap:7, flex:1, padding:"10px 14px", background:"rgba(0,136,204,0.1)", border:"1px solid rgba(0,136,204,0.25)", borderRadius:10, textDecoration:"none", minWidth:130 }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="#0088CC">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8l-1.68 7.92c-.13.6-.47.75-.96.47l-2.64-1.95-1.27 1.23c-.14.14-.26.26-.54.26l.19-2.71 4.93-4.46c.21-.19-.05-.3-.33-.1L7.3 14.67l-2.59-.81c-.56-.18-.57-.56.12-.83l10.1-3.9c.47-.17.88.11.71.67z"/>
                        </svg>
                        <span style={{ fontSize:13, fontWeight:700, color:"#4FB3D6" }}>Telegram</span>
                      </a>
                    )}
                    {supportEmail && (
                      <a href={`mailto:${supportEmail}?subject=Помощь по заявке ${order.id}`}
                        style={{ display:"flex", alignItems:"center", gap:7, flex:1, padding:"10px 14px", background:"rgba(0,212,180,0.07)", border:"1px solid rgba(0,212,180,0.18)", borderRadius:10, textDecoration:"none", minWidth:130 }}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z" stroke="#00D4B4" strokeWidth="1.5"/>
                          <path d="M22 6l-10 7L2 6" stroke="#00D4B4" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                        <span style={{ fontSize:13, fontWeight:700, color:"#00D4B4" }}>Email</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* ── Footer links ── */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"6px 4px" }}>
                <a href="/" style={{ fontSize:12, color:"rgba(232,244,240,0.2)", textDecoration:"none" }}
                  onMouseEnter={e => e.currentTarget.style.color="rgba(232,244,240,0.5)"}
                  onMouseLeave={e => e.currentTarget.style.color="rgba(232,244,240,0.2)"}>
                  ← На главную
                </a>
                <a href="/aml" target="_blank" rel="noopener noreferrer"
                  style={{ fontSize:12, color:"rgba(232,244,240,0.2)", textDecoration:"none", display:"flex", alignItems:"center", gap:4 }}
                  onMouseEnter={e => e.currentTarget.style.color="rgba(34,197,94,0.6)"}
                  onMouseLeave={e => e.currentTarget.style.color="rgba(232,244,240,0.2)"}>
                  <span style={{ width:5, height:5, borderRadius:"50%", background:"rgba(34,197,94,0.4)", display:"inline-block" }}/>
                  AML Политика
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
