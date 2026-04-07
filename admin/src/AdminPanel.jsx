import { useState, useEffect, useCallback } from "react";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

/* ─── API ─── */
function useApi() {
  const [token, setToken] = useState(() => { try { return localStorage.getItem("cs_admin_token") || ""; } catch { return ""; } });
  const save = (t) => { try { t ? localStorage.setItem("cs_admin_token", t) : localStorage.removeItem("cs_admin_token"); } catch {} setToken(t); };
  const req = async (method, path, body) => {
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (token) opts.headers["Authorization"] = "Bearer " + token;
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API_URL + "/api" + path, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Ошибка " + res.status);
    return data;
  };
  return { token, saveToken: save, logout: () => save(""),
    get: (p) => req("GET", p), post: (p, b) => req("POST", p, b),
    put: (p, b) => req("PUT", p, b), del: (p) => req("DELETE", p) };
}

/* ─── TOKENS ─── */
const C = {
  bg: "#08090F", sidebar: "#0B0D17", card: "#0F1120",
  border: "rgba(255,255,255,0.07)", borderHover: "rgba(255,255,255,0.13)",
  accent: "#3B7BF6", accentDim: "rgba(59,123,246,0.12)",
  green: "#22C55E", greenDim: "rgba(34,197,94,0.1)",
  red: "#EF4444", redDim: "rgba(239,68,68,0.08)",
  yellow: "#F59E0B", yellowDim: "rgba(245,158,11,0.1)",
  text: "#E4EBF5", sub: "rgba(228,235,245,0.5)", muted: "rgba(228,235,245,0.25)",
};
const STATUS = {
  pending:    { label: "Ожидание",      color: C.yellow },
  confirming: { label: "Подтверждение", color: "#60A5FA" },
  exchanging: { label: "Обмен",         color: "#A78BFA" },
  sending:    { label: "Отправка",      color: C.accent },
  completed:  { label: "Завершено",     color: C.green },
  cancelled:  { label: "Отменено",      color: C.red },
};

/* ─── SHARED ─── */
const inp = { width: "100%", padding: "9px 12px", background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit", transition: "border-color 0.15s" };

function Input({ label, ...p }) {
  return <div style={{ marginBottom: 12 }}>
    {label && <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 5 }}>{label}</div>}
    <input style={inp} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} {...p} />
  </div>;
}
function Textarea({ label, ...p }) {
  return <div style={{ marginBottom: 12 }}>
    {label && <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 5 }}>{label}</div>}
    <textarea style={{ ...inp, minHeight: 80, resize: "vertical", lineHeight: 1.5 }} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} {...p} />
  </div>;
}
function Btn({ children, variant = "primary", size = "md", style: s, ...p }) {
  const vs = { primary: { background: C.accent, color: "#fff", border: "none" }, ghost: { background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, color: C.sub }, danger: { background: C.redDim, border: `1px solid ${C.red}22`, color: C.red }, success: { background: C.greenDim, border: `1px solid ${C.green}22`, color: C.green } };
  const sz = { sm: { padding: "5px 10px", fontSize: 12 }, md: { padding: "8px 16px", fontSize: 13 }, lg: { padding: "11px 22px", fontSize: 14 } };
  return <button style={{ ...{ border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "opacity 0.15s", display: "inline-flex", alignItems: "center", gap: 5 }, ...vs[variant], ...sz[size], ...s }} onMouseEnter={e => e.currentTarget.style.opacity = "0.82"} onMouseLeave={e => e.currentTarget.style.opacity = "1"} {...p}>{children}</button>;
}
function Badge({ status }) {
  const s = STATUS[status] || { label: status, color: C.muted };
  return <span style={{ padding: "3px 9px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: s.color + "14", color: s.color, border: `1px solid ${s.color}22`, display: "inline-flex", alignItems: "center", gap: 4 }}>
    <span style={{ width: 4, height: 4, borderRadius: "50%", background: s.color }} />{s.label}
  </span>;
}
function Modal({ title, onClose, children, width = 560 }) {
  return <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }} onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{ background: "#0D1020", border: `1px solid rgba(255,255,255,0.09)`, borderRadius: 16, width: "100%", maxWidth: width, maxHeight: "90vh", overflow: "auto", padding: 26, boxShadow: "0 24px 60px rgba(0,0,0,0.7)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>{title}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 18 }}>✕</button>
      </div>
      {children}
    </div>
  </div>;
}
function useToast() {
  const [t, setT] = useState(null);
  const show = (msg, type = "success") => { setT({ msg, type }); setTimeout(() => setT(null), 3000); };
  return { toast: t, show };
}
function Toast({ msg, type }) {
  if (!msg) return null;
  const c = type === "error" ? C.red : C.green;
  return <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 2000, padding: "10px 18px", background: C.card, border: `1px solid ${c}30`, borderRadius: 10, color: c, fontSize: 13, fontWeight: 600, boxShadow: "0 8px 24px rgba(0,0,0,0.4)", display: "flex", gap: 8 }}>{type === "error" ? "✕" : "✓"} {msg}</div>;
}
function ErrBox({ msg }) {
  if (!msg) return null;
  return <div style={{ padding: "12px 16px", background: C.redDim, border: `1px solid ${C.red}25`, borderRadius: 10, color: C.red, fontSize: 13, marginBottom: 16 }}>⚠ {msg}</div>;
}

/* ─── DASHBOARD ─── */
function Dashboard({ api }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    setErr("");
    try { setData(await api.get("/admin/dashboard")); }
    catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, []);

  if (err) return <div style={{ padding: 32 }}>
    <ErrBox msg={"Не удалось загрузить дашборд: " + err} />
    <Btn variant="ghost" onClick={load}>↺ Попробовать снова</Btn>
  </div>;
  if (!data) return <div style={{ color: C.muted, padding: 32, fontSize: 14 }}>Загрузка...</div>;

  const { stats, recent_orders } = data;
  const cards = [
    { label: "Всего заявок", value: stats.total_orders, color: C.accent },
    { label: "В обработке", value: stats.pending_orders, color: C.yellow },
    { label: "Завершено", value: stats.completed_orders, color: C.green },
    { label: "Сегодня", value: stats.today_orders, color: "#A78BFA" },
  ];
  return <div>
    <div style={{ marginBottom: 28 }}>
      <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: C.text }}>Дашборд</h2>
      <div style={{ fontSize: 13, color: C.muted }}>Общая статистика обменника</div>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 28 }}>
      {cards.map(c => (
        <div key={c.label} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 20px" }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: c.color, letterSpacing: -1, marginBottom: 4 }}>{c.value ?? "—"}</div>
          <div style={{ fontSize: 12, color: C.muted }}>{c.label}</div>
        </div>
      ))}
    </div>
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, fontSize: 13, fontWeight: 700, color: C.sub }}>Последние заявки</div>
      {recent_orders.length === 0
        ? <div style={{ padding: 28, textAlign: "center", color: C.muted, fontSize: 13 }}>Нет заявок</div>
        : recent_orders.map((r, i) => (
          <div key={r.id} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12, padding: "11px 18px", borderBottom: i < recent_orders.length - 1 ? `1px solid ${C.border}` : "none", alignItems: "center" }}>
            <span style={{ fontFamily: "monospace", fontSize: 12, color: C.accent, fontWeight: 700 }}>{r.id}</span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{r.from_ticker} → {r.to_ticker}</span>
            <Badge status={r.status} />
            <span style={{ fontSize: 11, color: C.muted, textAlign: "right" }}>{new Date(r.created_at).toLocaleString("ru")}</span>
          </div>
        ))}
    </div>
  </div>;
}

/* ─── ORDERS ─── */
function OrdersPage({ api }) {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const { toast, show } = useToast();

  const load = useCallback(async () => {
    setErr("");
    try {
      let q = "/admin/orders?limit=100";
      if (filter) q += "&status=" + filter;
      if (search) q += "&search=" + encodeURIComponent(search);
      const d = await api.get(q);
      setOrders(d.orders || []);
    } catch (e) { setErr(e.message); }
  }, [filter, search]);

  useEffect(() => { load(); }, [filter]);

  const save = async () => {
    setSaving(true);
    try {
      const { admin_notes, confirmations } = form;
      await api.put("/admin/orders/" + editing.id, { admin_notes, confirmations });
      show("Сохранено"); load();
    }
    catch (e) { show(e.message, "error"); }
    setSaving(false);
  };

  const statuses = ["", "pending", "confirming", "exchanging", "sending", "completed", "cancelled"];
  return <div>
    <div style={{ marginBottom: 22 }}>
      <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: C.text }}>Заявки</h2>
      <div style={{ fontSize: 13, color: C.muted }}>Управление заявками на обмен</div>
    </div>
    <ErrBox msg={err} />
    <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 3, background: C.card, border: `1px solid ${C.border}`, borderRadius: 9, padding: 3 }}>
        {statuses.map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{ padding: "5px 11px", borderRadius: 6, border: "none", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", background: filter === s ? C.accent : "transparent", color: filter === s ? "#fff" : C.muted }}>
            {s ? (STATUS[s]?.label || s) : "Все"}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Поиск по ID, email..." style={{ ...inp, width: 200 }}
          onKeyDown={e => e.key === "Enter" && load()} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = C.border} />
        <Btn variant="ghost" onClick={load}>Найти</Btn>
      </div>
    </div>
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ background: "rgba(255,255,255,0.02)" }}>
          {["ID", "Пара", "Сумма", "Email", "Статус", "Дата", ""].map(h => (
            <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: 10, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, borderBottom: `1px solid ${C.border}` }}>{h}</th>
          ))}
        </tr></thead>
        <tbody>
          {orders.length === 0
            ? <tr><td colSpan={7} style={{ padding: 32, textAlign: "center", color: C.muted, fontSize: 13 }}>Заявок не найдено</td></tr>
            : orders.map((r, i) => (
              <tr key={r.id} style={{ borderBottom: `1px solid ${C.border}` }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.01)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <td style={{ padding: "10px 14px" }}><span style={{ fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: C.accent }}>{r.id}</span></td>
                <td style={{ padding: "10px 14px", fontWeight: 600, fontSize: 13 }}>{r.from_ticker} → {r.to_ticker}</td>
                <td style={{ padding: "10px 14px", fontSize: 12, color: C.sub }}>{parseFloat(r.from_amount).toFixed(6)} {r.from_ticker}</td>
                <td style={{ padding: "10px 14px", fontSize: 12, color: C.sub }}>{r.client_email}</td>
                <td style={{ padding: "10px 14px" }}><Badge status={r.status} /></td>
                <td style={{ padding: "10px 14px", fontSize: 11, color: C.muted }}>{new Date(r.created_at).toLocaleString("ru")}</td>
                <td style={{ padding: "10px 14px" }}><Btn size="sm" variant="ghost" onClick={() => { setEditing(r); const cn = r.confirms_needed || 15; setForm({ admin_notes: r.admin_notes || "", tx_hash_in: r.tx_hash_in || "", tx_hash_out: r.tx_hash_out || "", confirmations: r.status === 'completed' ? Math.max(r.confirmations || 0, cn) : (r.confirmations || 0), confirms_needed: cn }); }}>Открыть</Btn></td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
    {editing && (() => {
      const confirmsNeeded = form.confirms_needed || editing.confirms_needed || 15;
      const confirmsGot    = form.confirmations ?? 0;
      const done = confirmsGot >= confirmsNeeded;
      const currentStatus = (done || editing.status === 'completed') ? 'completed' : editing.status;
      const statusInfo = STATUS[currentStatus] || { color: C.muted, label: currentStatus };
      return (
      <Modal title="" onClose={() => setEditing(null)} width={620}>

        {/* ── Header: amount + direction ── */}
        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: "16px 18px", marginBottom: 16, border: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontFamily: "monospace", fontSize: 12, color: C.accent, fontWeight: 700 }}>{editing.id}</span>
              <span style={{ padding: "3px 9px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: statusInfo.color + "18", color: statusInfo.color, border: `1px solid ${statusInfo.color}30` }}>{statusInfo.label}</span>
            </div>
            <span style={{ fontSize: 11, color: C.muted }}>{new Date(editing.created_at).toLocaleString("ru")}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 3 }}>Отправил</div>
              <div style={{ fontSize: 20, fontWeight: 900, color: C.text }}>{parseFloat(editing.from_amount).toFixed(6)}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: editing.from_color || C.accent }}>{editing.from_ticker}</div>
            </div>
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, fontSize: 20 }}>→</div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 3 }}>Получает</div>
              <div style={{ fontSize: 20, fontWeight: 900, color: C.text }}>{parseFloat(editing.to_amount || 0).toFixed(6)}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: editing.to_color || "#00D4B4" }}>{editing.to_ticker}</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px" }}>
            {[
              { l: "Email",   v: editing.client_email },
              { l: "Создана", v: new Date(editing.created_at).toLocaleString("ru") },
              { l: "Кошелёк клиента", v: editing.client_wallet, mono: true, full: true },
              { l: "Адрес депозита",  v: editing.deposit_address, mono: true, full: true },
            ].map(({ l, v, mono, full }) => (
              <div key={l} style={{ gridColumn: full ? "1/-1" : "auto" }}>
                <div style={{ fontSize: 9, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>{l}</div>
                <div style={{ fontSize: 11, color: C.sub, fontFamily: mono ? "monospace" : "inherit", wordBreak: "break-all", lineHeight: 1.5 }}>{v || "—"}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Confirmations — main section ── */}
        <div style={{ background: done ? `${C.green}08` : "rgba(0,212,180,0.04)", borderRadius: 14, border: `1px solid ${done ? C.green + "30" : "rgba(0,212,180,0.18)"}`, padding: "16px 18px", marginBottom: 14 }}>

          {/* Count display */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 10, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>Подтверждения сети</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: done ? C.green : "#00D4B4", letterSpacing: -0.5, lineHeight: 1 }}>
                {confirmsGot}
                <span style={{ fontSize: 16, fontWeight: 600, color: C.muted, marginLeft: 6 }}>/ {confirmsNeeded}</span>
              </div>
            </div>
            {done && (
              <div style={{ width: 44, height: 44, borderRadius: "50%", background: `${C.green}18`, border: `2px solid ${C.green}40`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3 10l5 5 9-9" stroke={C.green} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            )}
          </div>

          {/* Blocks visualization */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 3, marginBottom: 14 }}>
            {Array.from({ length: confirmsNeeded }).map((_, i) => {
              const filled = i < confirmsGot;
              return (
                <div key={i} style={{
                  height: 14,
                  width: `calc((100% - ${Math.min(confirmsNeeded - 1, 59) * 3}px) / ${Math.min(confirmsNeeded, 60)})`,
                  minWidth: 8,
                  borderRadius: 3,
                  background: filled ? (done ? C.green : "#00D4B4") : "rgba(255,255,255,0.07)",
                  boxShadow: filled && i === confirmsGot - 1 && !done ? "0 0 8px rgba(0,212,180,0.7)" : "none",
                  transition: `background 0.25s ease ${i * 0.02}s`,
                  cursor: "pointer",
                }}
                onClick={() => setForm(f => ({ ...f, confirmations: i + 1 }))}
                title={`Установить ${i + 1}`}
                />
              );
            })}
          </div>

          {/* +/- buttons */}
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="number" min="0" max="10000"
              value={confirmsGot}
              onChange={e => setForm({ ...form, confirmations: Math.max(0, parseInt(e.target.value) || 0) })}
              style={{ ...inp, width: 72, textAlign: "center", fontWeight: 800, fontSize: 16, padding: "8px 6px", color: done ? C.green : "#00D4B4", border: `1.5px solid ${done ? C.green + "40" : "rgba(0,212,180,0.3)"}` }}
            />
            {[-1, +1, +5, +10, +20].map(d => (
              <button key={d}
                onClick={() => setForm(f => ({ ...f, confirmations: Math.max(0, (f.confirmations ?? 0) + d) }))}
                style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${d < 0 ? C.red + "40" : "rgba(0,212,180,0.25)"}`, background: d < 0 ? C.redDim : "rgba(0,212,180,0.07)", color: d < 0 ? C.red : "#00D4B4", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", transition: "all 0.12s" }}
                onMouseEnter={e => e.currentTarget.style.opacity = "0.75"}
                onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
            <button onClick={() => setForm(f => ({ ...f, confirmations: 0 }))}
              style={{ padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.border}`, background: "transparent", color: C.muted, fontWeight: 600, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              ×0
            </button>
            <button onClick={() => setForm(f => ({ ...f, confirmations: confirmsNeeded }))}
              style={{ padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.green}35`, background: `${C.green}08`, color: C.green, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              ✓ Все
            </button>
          </div>
        </div>

        <Textarea label="Заметки" value={form.admin_notes} onChange={e => setForm({ ...form, admin_notes: e.target.value })} />

        <Btn style={{ width: "100%", justifyContent: "center" }} onClick={save} disabled={saving} size="lg">
          {saving ? "Сохранение..." : "Сохранить изменения"}
        </Btn>
      </Modal>
      );
    })()}
    <Toast {...(toast || { msg: null })} />
  </div>;
}

const GECKO_IDS = {
  BTC:'bitcoin', ETH:'ethereum', USDT:'tether', USDC:'usd-coin',
  LTC:'litecoin', XRP:'ripple', SOL:'solana', BNB:'binancecoin',
  DOGE:'dogecoin', TRX:'tron', ADA:'cardano', MATIC:'matic-network',
  AVAX:'avalanche-2', TON:'the-open-network', APT:'aptos',
  ARB:'arbitrum', OP:'optimism', SUI:'sui',
  DOT:'polkadot', LINK:'chainlink', UNI:'uniswap',
  ATOM:'cosmos', NEAR:'near', FTM:'fantom',
};

/* ─── CURRENCIES ─── */
function CurrenciesPage({ api }) {
  const [items, setItems] = useState([]);
  const [liveRates, setLiveRates] = useState({});
  const [ratesLoading, setRatesLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const { toast, show } = useToast();

  const load = useCallback(async () => { try { setItems(await api.get("/admin/currencies")); } catch (e) { setErr(e.message); } }, []); // eslint-disable-line

  // Fetch live prices directly from CoinGecko (bypasses DB cache)
  const fetchRates = async () => {
    setRatesLoading(true);
    try {
      const ids = Object.values(GECKO_IDS).join(',');
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=' + ids + '&vs_currencies=usd',
        { headers: { 'Accept': 'application/json' } }
      );
      const data = await res.json();
      if (data && !data.status) {
        const mapped = {};
        Object.entries(GECKO_IDS).forEach(([ticker, geckoId]) => {
          if (data[geckoId] && data[geckoId].usd) mapped[ticker] = data[geckoId].usd;
        });
        if (Object.keys(mapped).length > 0) setLiveRates(mapped);
      }
    } catch {}
    setRatesLoading(false);
  };

  useEffect(() => {
    load();
    fetchRates();
    const t = setInterval(fetchRates, 60 * 1000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line

  const save = async () => {
    setSaving(true);
    try {
      // In auto mode don't overwrite rate_usd — let CoinGecko handle it
      const payload = { ...form };
      if (payload.price_mode === "auto" && editing !== "new") {
        delete payload.rate_usd;
      }
      if (editing === "new") await api.post("/admin/currencies", payload);
      else await api.put("/admin/currencies/" + editing, payload);
      show("Сохранено"); setEditing(null); load();
    } catch (e) { show(e.message, "error"); }
    setSaving(false);
  };
  const remove = async (id) => { if (!window.confirm("Удалить?")) return; try { await api.del("/admin/currencies/" + id); show("Удалено"); load(); } catch (e) { show(e.message, "error"); } };
  // toggle only sends fields needed — avoids accidentally resending stale rate_usd
  const toggle = async (item) => {
    try {
      await api.put("/admin/currencies/" + item.id, { is_active: !item.is_active, price_mode: item.price_mode });
      load();
    } catch (e) { show(e.message, "error"); }
  };

  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
      <div><h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: C.text }}>Валюты</h2><div style={{ fontSize: 13, color: C.muted }}>Список поддерживаемых валют</div></div>
      <Btn onClick={() => { setEditing("new"); setForm({ ticker: "", name: "", icon_symbol: "", color: "#3B82F6", rate_usd: 0, min_amount: 0.001, max_amount: 100, sort_order: items.length, is_active: true, price_mode: "auto", confirms_needed: 15 }); fetchRates(); }}>+ Добавить</Btn>
    </div>
    <ErrBox msg={err} />
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ background: "rgba(255,255,255,0.02)" }}>
          {["Монета", "Курс USD", "Лимиты", "Статус", ""].map(h => <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: 10, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, borderBottom: `1px solid ${C.border}` }}>{h}</th>)}
        </tr></thead>
        <tbody>
          {items.map((c, i) => (
            <tr key={c.id} style={{ borderBottom: `1px solid ${C.border}` }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.01)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <td style={{ padding: "10px 14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {c.icon_url
                    ? <img src={c.icon_url} alt={c.ticker} style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "contain" }} onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "inline-flex"; }} />
                    : null}
                  <span style={{ width: 28, height: 28, borderRadius: "50%", background: `${c.color}20`, border: `1.5px solid ${c.color}30`, display: c.icon_url ? "none" : "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: c.color, fontWeight: 800 }}>{c.icon_symbol || c.ticker[0]}</span>
                  <div><div style={{ fontWeight: 700, fontSize: 13 }}>{c.ticker}</div><div style={{ fontSize: 11, color: C.muted }}>{c.name}</div></div>
                </div>
              </td>
              <td style={{ padding: "10px 14px" }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>${parseFloat(c.price_mode === 'manual' ? c.rate_usd : (liveRates[c.ticker] ?? c.rate_usd)).toLocaleString()}</div>
                <div style={{ fontSize: 10, marginTop: 2, color: c.price_mode === 'manual' ? "#F59E0B" : C.green, fontWeight: 600 }}>
                  {c.price_mode === 'manual' ? '⚙ вручную' : '⟳ авто'}
                </div>
              </td>
              <td style={{ padding: "10px 14px", fontSize: 12, color: C.muted }}>{c.min_amount} – {c.max_amount}</td>
              <td style={{ padding: "10px 14px" }}>
                <button onClick={() => toggle(c)} style={{ padding: "3px 10px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600, fontFamily: "inherit", background: c.is_active ? C.greenDim : C.redDim, color: c.is_active ? C.green : C.red }}>{c.is_active ? "✓ Активна" : "✗ Откл."}</button>
              </td>
              <td style={{ padding: "10px 14px" }}>
                <div style={{ display: "flex", gap: 5 }}>
                  <Btn size="sm" variant="ghost" onClick={() => { setEditing(c.id); setForm({ ...c }); fetchRates(); }}>Изменить</Btn>
                  <Btn size="sm" variant="danger" onClick={() => remove(c.id)}>✕</Btn>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {editing !== null && (
      <Modal title={editing === "new" ? "Новая валюта" : `Редактировать — ${form.ticker || ""}`} onClose={() => setEditing(null)} width={560}>
        {/* ── Base info ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 4 }}>
          <Input label="Тикер" value={form.ticker || ""} onChange={e => setForm({ ...form, ticker: e.target.value.toUpperCase() })} placeholder="BTC" />
          <Input label="Название" value={form.name || ""} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Bitcoin" />
          <Input label="Символ (иконка)" value={form.icon_symbol || ""} onChange={e => setForm({ ...form, icon_symbol: e.target.value })} placeholder="₿" />
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 5 }}>Цвет</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input type="color" value={form.color || "#3B82F6"} onChange={e => setForm({ ...form, color: e.target.value })} style={{ width: 40, height: 36, borderRadius: 7, border: `1px solid ${C.border}`, background: "none", cursor: "pointer", padding: 2 }} />
              <input value={form.color || "#3B82F6"} onChange={e => setForm({ ...form, color: e.target.value })} style={{ ...inp, fontFamily: "monospace" }} />
            </div>
          </div>
        </div>

        {/* ── Price mode toggle ── */}
        <div style={{ marginBottom: 14, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px" }}>
          <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 10 }}>Источник цены</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {[
              { val: "auto",   label: "Авто (CoinGecko)",   icon: "⟳", desc: "Цена обновляется автоматически каждые 5 минут" },
              { val: "manual", label: "Вручную",             icon: "⚙", desc: "Вы устанавливаете цену — CoinGecko её не трогает" },
            ].map(opt => {
              const active = (form.price_mode || "auto") === opt.val;
              return (
                <button key={opt.val} onClick={() => setForm({ ...form, price_mode: opt.val })} style={{
                  flex: 1, padding: "10px 14px", borderRadius: 9, cursor: "pointer", fontFamily: "inherit", textAlign: "left",
                  border: `1.5px solid ${active ? (opt.val === "manual" ? "#F59E0B" : C.green) : C.border}`,
                  background: active ? (opt.val === "manual" ? "rgba(245,158,11,0.08)" : `${C.green}12`) : "transparent",
                  transition: "all 0.15s",
                }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: active ? (opt.val === "manual" ? "#F59E0B" : C.green) : C.sub, marginBottom: 3 }}>
                    {opt.icon} {opt.label}
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.4 }}>{opt.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Rate input — always visible but styled differently by mode */}
          {(form.price_mode || "auto") === "manual" ? (
            <div>
              <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 5 }}>Цена USD</div>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#F59E0B", fontWeight: 700, fontSize: 14 }}>$</span>
                <input
                  type="number" step="any" min="0"
                  value={form.rate_usd || 0}
                  onChange={e => setForm({ ...form, rate_usd: e.target.value })}
                  style={{ ...inp, paddingLeft: 28, fontWeight: 700, fontSize: 15, border: `1.5px solid #F59E0B50`, color: "#F59E0B" }}
                />
              </div>
            </div>
          ) : (
            (() => {
              const live = liveRates[form.ticker];
              const display = live != null ? live : (form.rate_usd || 0);
              return (
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: `${C.green}0A`, borderRadius: 8, border: `1px solid ${C.green}25` }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: `${C.green}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>⟳</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, color: C.green, fontWeight: 600 }}>
                      Текущая цена:{" "}
                      {ratesLoading
                        ? <span style={{ color: C.muted, fontStyle: "italic" }}>загружаем…</span>
                        : <span style={{ fontFamily: "monospace" }}>${parseFloat(display).toLocaleString()}</span>
                      }
                    </div>
                    <div style={{ fontSize: 11, color: C.muted }}>Прямой запрос CoinGecko · обновляется каждую минуту</div>
                  </div>
                  <button onClick={fetchRates} disabled={ratesLoading} title="Обновить сейчас" style={{ background: "none", border: "none", color: ratesLoading ? C.muted : C.green, cursor: ratesLoading ? "default" : "pointer", fontSize: 16, padding: 4, lineHeight: 1 }}>⟳</button>
                </div>
              );
            })()
          )}
        </div>

        {/* ── Limits + confirms ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
          <Input label="Мин. сумма" type="number" step="any" value={form.min_amount || 0} onChange={e => setForm({ ...form, min_amount: e.target.value })} />
          <Input label="Макс. сумма" type="number" step="any" value={form.max_amount || 0} onChange={e => setForm({ ...form, max_amount: e.target.value })} />
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 5 }}>Блоков подтв.</div>
            <input type="number" min="1" max="500" value={form.confirms_needed ?? 15}
              onChange={e => setForm({ ...form, confirms_needed: Math.max(1, parseInt(e.target.value) || 15) })}
              style={{ ...inp, textAlign: "center", fontWeight: 700 }} />
          </div>
          <Input label="Порядок" type="number" value={form.sort_order || 0} onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) })} />
        </div>

        {editing !== "new" && (
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, cursor: "pointer", marginBottom: 14 }}>
            <input type="checkbox" checked={form.is_active !== false} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
            <span style={{ color: C.sub }}>Активна</span>
          </label>
        )}
        <Btn style={{ width: "100%", justifyContent: "center" }} onClick={save} disabled={saving} size="lg">{saving ? "Сохранение..." : "Сохранить"}</Btn>
      </Modal>
    )}
    <Toast {...(toast || { msg: null })} />
  </div>;
}

/* ─── WALLETS ─── */
function WalletsPage({ api }) {
  const [wallets,    setWallets]    = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [drafts,     setDrafts]     = useState({}); // key: "curId_netId" → { address, label, is_active }
  const [savingKey,  setSavingKey]  = useState(null);
  const [loading,    setLoading]    = useState(true);
  const { toast, show } = useToast();

  const load = useCallback(async () => {
    try {
      const [ws, cs] = await Promise.all([api.get("/admin/wallets"), api.get("/currencies")]);
      setWallets(ws);
      setCurrencies(cs);
      // Build drafts from existing wallets
      const d = {};
      ws.forEach(w => {
        const key = `${w.currency_id}_${w.network_id || "none"}`;
        d[key] = { walletId: w.id, address: w.address || "", label: w.label || "", is_active: w.is_active !== false };
      });
      setDrafts(d);
    } catch (e) { show("Ошибка загрузки: " + e.message, "error"); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, []);

  const getKey = (curId, netId) => `${curId}_${netId || "none"}`;

  const getDraft = (curId, netId) => {
    const key = getKey(curId, netId);
    return drafts[key] || { walletId: null, address: "", label: "", is_active: true };
  };

  const setDraft = (curId, netId, field, value) => {
    const key = getKey(curId, netId);
    setDrafts(d => ({ ...d, [key]: { ...getDraft(curId, netId), [field]: value } }));
  };

  const saveRow = async (curId, netId) => {
    const key = getKey(curId, netId);
    const draft = drafts[key] || {};
    if (!draft.address?.trim()) return;
    setSavingKey(key);
    try {
      if (draft.walletId) {
        await api.put("/admin/wallets/" + draft.walletId, {
          address: draft.address.trim(), label: draft.label || "", is_active: draft.is_active !== false,
          network_id: netId || null,
        });
      } else {
        const created = await api.post("/admin/wallets", {
          currency_id: curId, network_id: netId || null,
          address: draft.address.trim(), label: draft.label || "", is_active: draft.is_active !== false,
        });
        setDrafts(d => ({ ...d, [key]: { ...d[key], walletId: created.id } }));
      }
      show("Сохранено");
      // refresh wallets list silently
      api.get("/admin/wallets").then(ws => {
        setWallets(ws);
        ws.forEach(w => {
          const k = getKey(w.currency_id, w.network_id);
          setDrafts(d => ({ ...d, [k]: { ...d[k], walletId: w.id } }));
        });
      });
    } catch (e) { show(e.message, "error"); }
    setSavingKey(null);
  };

  const removeRow = async (curId, netId) => {
    const draft = getDraft(curId, netId);
    if (!draft.walletId) { setDraft(curId, netId, "address", ""); return; }
    if (!window.confirm("Удалить адрес?")) return;
    try {
      await api.del("/admin/wallets/" + draft.walletId);
      const key = getKey(curId, netId);
      setDrafts(d => { const nd = { ...d }; delete nd[key]; return nd; });
      setWallets(ws => ws.filter(w => w.id !== draft.walletId));
      show("Удалено");
    } catch (e) { show(e.message, "error"); }
  };

  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
      <div><h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: C.text }}>Кошельки</h2>
        <div style={{ fontSize: 13, color: C.muted }}>Адреса для приёма платежей по каждой сети</div>
      </div>
    </div>
    <div style={{ padding: "9px 14px", background: "rgba(59,123,246,0.06)", border: "1px solid rgba(59,123,246,0.15)", borderRadius: 9, marginBottom: 20, fontSize: 12, color: C.sub }}>
      Введите адрес в поле нужной сети и нажмите <b>Сохранить</b>. Пустые строки не сохраняются — это нормально.
    </div>

    {loading ? <div style={{ color: C.muted, fontSize: 13 }}>Загрузка...</div> : (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {currencies.map(cur => {
          const nets = cur.networks || [];
          if (nets.length === 0) return null;
          return (
            <div key={cur.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden" }}>
              {/* Заголовок монеты */}
              <div style={{ padding: "10px 16px", background: "rgba(255,255,255,0.02)", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: cur.color || "#6366F1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: "#fff", flexShrink: 0 }}>
                  {cur.icon_symbol || cur.ticker[0]}
                </div>
                <span style={{ fontWeight: 800, fontSize: 14, color: cur.color || C.text }}>{cur.ticker}</span>
                <span style={{ fontSize: 12, color: C.muted }}>{cur.name}</span>
                <span style={{ marginLeft: "auto", fontSize: 11, color: C.muted }}>
                  {nets.filter(n => getDraft(cur.id, n.id).address).length} / {nets.length} сетей настроено
                </span>
              </div>
              {/* Строки сетей */}
              {nets.map((net, ni) => {
                const key = getKey(cur.id, net.id);
                const draft = getDraft(cur.id, net.id);
                const isSaving = savingKey === key;
                const hasAddr = !!draft.address?.trim();
                return (
                  <div key={net.id} style={{
                    display: "grid", gridTemplateColumns: "160px 1fr 120px auto auto",
                    alignItems: "center", gap: 10, padding: "10px 16px",
                    borderBottom: ni < nets.length - 1 ? `1px solid ${C.border}` : "none",
                    background: hasAddr ? "rgba(0,212,180,0.02)" : "transparent",
                  }}>
                    {/* Сеть */}
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 5,
                        background: hasAddr ? "rgba(0,212,180,0.12)" : "rgba(255,255,255,0.05)",
                        color: hasAddr ? "#00D4B4" : C.muted }}>
                        {net.network_code}
                      </span>
                      <span style={{ fontSize: 11, color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {net.network_name}
                      </span>
                      {net.is_default && <span style={{ fontSize: 9, color: C.green, fontWeight: 700 }}>✓ DEF</span>}
                    </div>
                    {/* Адрес */}
                    <input
                      value={draft.address}
                      onChange={e => setDraft(cur.id, net.id, "address", e.target.value)}
                      placeholder="Адрес не задан..."
                      style={{ ...inp, fontFamily: "monospace", fontSize: 11, padding: "7px 10px" }}
                      onFocus={e => e.target.style.borderColor = C.accent}
                      onBlur={e => e.target.style.borderColor = C.border}
                      onKeyDown={e => e.key === "Enter" && saveRow(cur.id, net.id)}
                    />
                    {/* Метка */}
                    <input
                      value={draft.label}
                      onChange={e => setDraft(cur.id, net.id, "label", e.target.value)}
                      placeholder="Метка..."
                      style={{ ...inp, fontSize: 11, padding: "7px 10px" }}
                      onFocus={e => e.target.style.borderColor = C.accent}
                      onBlur={e => e.target.style.borderColor = C.border}
                    />
                    {/* Активен */}
                    <button
                      onClick={() => setDraft(cur.id, net.id, "is_active", !draft.is_active)}
                      style={{ padding: "5px 10px", borderRadius: 6, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 11, fontWeight: 700,
                        background: draft.is_active ? C.greenDim : "rgba(255,255,255,0.04)",
                        color: draft.is_active ? C.green : C.muted }}>
                      {draft.is_active ? "ON" : "OFF"}
                    </button>
                    {/* Действия */}
                    <div style={{ display: "flex", gap: 4 }}>
                      <Btn size="sm" onClick={() => saveRow(cur.id, net.id)} disabled={isSaving || !hasAddr}>
                        {isSaving ? "…" : "Сохранить"}
                      </Btn>
                      {draft.walletId && (
                        <Btn size="sm" variant="danger" onClick={() => removeRow(cur.id, net.id)}>✕</Btn>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    )}
    <Toast {...(toast || { msg: null })} />
  </div>;
}

/* ─── AML DEFAULT SECTIONS ─── */
const DEFAULT_AML_SECTIONS = [
  { title: "Вводная информация", content: "Отмывание денег — это процесс, при котором деньги и имущество, полученные в результате преступной деятельности, маскируются под законный источник. Выделяют три стадии:\n• Размещение — внесение преступных доходов в финансовую систему.\n• Распределение — преобразование средств в другие формы, создание сложных транзакций для сокрытия источника.\n• Интеграция — возврат отмытых средств в экономику.\n\nТеррористическое финансирование — это умышленный сбор или передача имущества (в том числе денег) террористам. Многие методы, используемые для отмывания денег, применяются и при финансировании терроризма, включая сокрытие каналов движения средств и использование подставных лиц." },
  { title: "1. Основные цели", content: "• Личности клиентов верифицируются в соответствии с риск-ориентированным подходом до начала работы с ними.\n• Сервис знает своих клиентов и понимает цели их обращения на протяжении всех деловых отношений.\n• Сотрудники проинформированы о личных и корпоративных правовых обязательствах.\n• Персонал обучен выявлять подозрительную активность и сообщать о ней сотруднику по комплаенсу.\n• Ведётся надлежащий учёт документов в течение установленного срока." },
  { title: "2. Общие принципы", content: "Политика AML\nСервис внедрил политики и процедуры, призванные не допустить использования платформы в целях отмывания преступных доходов.\n\nДолжная проверка клиентов (CDD)\nПроцедуры CDD включают установление личности пользователей, идентификацию бенефициарных владельцев для клиентов с повышенным риском, а также мониторинг нетипичных транзакций. Хранение анонимных счетов или счетов на вымышленные имена строго запрещено.\n\nПодозрительные транзакции\nНеобъяснимые или нетипичные операции незамедлительно сообщаются сотруднику по комплаенсу.\n\nВедение записей\nМы храним все документы, подтверждающие личность клиентов, не менее 7 лет после окончания деловых отношений." },
  { title: "3. Наши обязательства", content: "Все организации, оказывающие финансовые услуги, согласно международному законодательству обязаны:\n• Разработать программу соблюдения требований по отчётности, ведению записей и идентификации клиентов.\n• Соблюдать правила идентификации клиентов и вести специальные записи по отдельным транзакциям.\n• Сообщать о подозрительных операциях, крупных наличных транзакциях и сведениях о террористическом имуществе." },
  { title: "4. Риск-ориентированный подход", content: "Все клиенты по умолчанию считаются низкорисковыми, если не присутствуют следующие факторы высокого риска:\n• Политически значимое лицо (PEP).\n• Клиент, в отношении которого подавался отчёт о подозрительной транзакции.\n• Клиент, идентифицированный как террорист.\n• Клиент, информацию о бенефициарном владельце которого получить невозможно.\n• Клиент из страны с высоким риском.\n\nДополнительные факторы: неизвестный источник средств, крупные операции с юрисдикциями высокого риска, участие третьих лиц без обоснования, нетипично сложная структура транзакций." },
  { title: "5. Индикаторы подозрительных транзакций", content: "Общие индикаторы:\n• Клиент признаётся или высказывается об участии в преступной деятельности.\n• Клиент отказывается предоставлять необходимую информацию или сообщает вводящие в заблуждение сведения.\n• Клиент предъявляет поддельные или изменённые документы.\n• Клиент проявляет необычный интерес к внутренним системам контроля.\n• Клиент часто посещает страны с высоким уровнем риска.\n\nОтраслевые примеры:\n• Клиент запрашивает обмен по курсу выше объявленного.\n• Клиент хочет оплатить комиссию выше установленной.\n• Клиент мало знает о получателе средств или отказывается раскрывать эту информацию." },
  { title: "6. Запрос данных", content: "Сервис строго не принимает и не отправляет платежи третьим лицам (неидентифицированным). Каждый клиент может отправлять и получать платежи только через собственные счета.\n\nВ соответствии с политикой KYC сотрудники вправе проводить верификацию клиента. В этом случае клиент обязан предоставить:\n• Информацию об услугах, за которые были получены средства.\n• Скриншот, подтверждающий получение и вывод средств.\n• Дополнительную информацию по запросу.\n\nСервис оставляет за собой право отказать в обработке транзакции на любом этапе при подозрении в незаконной деятельности." },
  { title: "7. Запрещённые виды деятельности", content: "Сервис отказывает в предоставлении услуг клиентам с недопустимым уровнем риска:\n• Лицам, в отношении которых имеется негативная информация о связи с преступными доходами или терроризмом.\n• Лицам, чьи средства были ранее заморожены в связи с подозрительной деятельностью.\n• Участникам торговли оружием и боеприпасами.\n• Организаторам незаконных схем (пирамиды, нелицензированные форекс-дилеры и пр.).\n• Юридическим лицам, признанным подставными компаниями.\n• Организаторам нелицензированных азартных игр." },
  { title: "8. Санкции", content: "Сервис не проводит операции с физическими лицами, компаниями и странами, включёнными в санкционные списки. Проверка осуществляется по следующим спискам:\n• Управление по контролю за иностранными активами США (OFAC).\n• Список санкций Совета Безопасности ООН.\n• Консолидированный список финансовых санкций Европейского союза (ЕС).\n• Список особо указанных граждан и заблокированных лиц.\n• Иные применимые санкционные списки." },
  { title: "9. Список стран без обслуживания", content: "Сервис не открывает счета и не предоставляет услуги клиентам из следующих стран: Афганистан, Ангола, Беларусь, Босния и Герцеговина, Ботсвана, Багамы, Камбоджа, Бурунди, ДР Конго, ЦАР, Алжир, Эквадор, Эритрея, Эфиопия, Гана, Гвинея, Гаити, Ирак, Иран, Япония, Кения, Северная Корея, Ливан, Либерия, Ливия, Мьянма, Нигерия, Пакистан, Сербия, Россия, Судан, Сомали, Южный Судан, Сирия, Тунис, Тринидад и Тобаго, Украина, Уганда, США, Вануату, Венесуэла, Йемен, Зимбабве." },
  { title: "10. Мониторинг подозрительной активности", content: "Политика AML сервиса включает надлежащую проверку клиентов и бенефициарных владельцев, непрерывный AML-мониторинг и политику отчётности. В различные моменты времени сервис вправе запросить информацию о транзакциях через счёт клиента. Если клиент не может ответить своевременно или в достаточном объёме, сервис оставляет за собой право отклонить соответствующие платежи в соответствии с требованиями применимых законов и нормативных актов AML." },
];

/* ─── SETTINGS ─── */
const SETTING_META = {
  exchange_fee:          { label: "Комиссия обменника", desc: "0.02 = 2%", type: "fee", group: "Финансы" },
  order_timeout_minutes: { label: "Таймаут заявки (минуты)", desc: "Время на оплату", type: "number", group: "Финансы" },
  site_name:             { label: "Название сайта", type: "text", group: "Сайт" },
  support_email:         { label: "Email поддержки", type: "text", group: "Сайт" },
  support_telegram:      { label: "Telegram поддержки", desc: "@username", type: "text", group: "Сайт" },
  maintenance_mode:      { label: "Режим обслуживания", type: "bool", group: "Сайт" },
  hero_title:            { label: "Заголовок главной", type: "text", group: "Контент" },
  hero_subtitle:         { label: "Подзаголовок главной", type: "text", group: "Контент" },
  ticker_interval_sec:     { label: "Мин. интервал (сек)", type: "number", group: "Тикер" },
  ticker_interval_max_sec: { label: "Макс. интервал (сек)", type: "number", group: "Тикер" },
  ticker_visible:          { label: "Показывать тикер", type: "bool", group: "Тикер" },
  social_telegram:       { label: "Telegram канал", desc: "@username или https://t.me/...", type: "text", group: "Соцсети" },
  social_instagram:      { label: "Instagram", desc: "@username", type: "text", group: "Соцсети" },
  social_twitter:        { label: "Twitter / X", desc: "@username", type: "text", group: "Соцсети" },
  social_reddit:         { label: "Reddit", desc: "r/subreddit или username", type: "text", group: "Соцсети" },
  social_youtube:        { label: "YouTube", desc: "@channel", type: "text", group: "Соцсети" },
};
const DEFAULT_SETTINGS = [
  { key: "exchange_fee", value: "0.02" }, { key: "order_timeout_minutes", value: "30" },
  { key: "site_name", value: "Coinnswap" }, { key: "support_email", value: "support@coinnswap.com" },
  { key: "support_telegram", value: "@coinnswap_support" }, { key: "maintenance_mode", value: "false" },
  { key: "hero_title", value: "Мгновенный обмен криптовалют" }, { key: "hero_subtitle", value: "Безопасно, быстро, без регистрации" },
  { key: "ticker_interval_sec", value: "4" }, { key: "ticker_interval_max_sec", value: "10" }, { key: "ticker_visible", value: "true" },
  { key: "social_telegram", value: "" }, { key: "social_instagram", value: "" },
  { key: "social_twitter", value: "" }, { key: "social_reddit", value: "" }, { key: "social_youtube", value: "" },
];

function SettingsPage({ api }) {
  const [items, setItems] = useState([]);
  const [changed, setChanged] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const { toast, show } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try {
      const d = await api.get("/admin/settings");
      if (Array.isArray(d) && d.length) {
        // Merge: show all DEFAULT_SETTINGS keys, fill missing ones with defaults
        const fromDb = {};
        d.forEach(s => { fromDb[s.key] = s.value; });
        const merged = DEFAULT_SETTINGS.map(def => ({ key: def.key, value: fromDb[def.key] !== undefined ? fromDb[def.key] : def.value }));
        setItems(merged);
      } else {
        setItems(DEFAULT_SETTINGS);
      }
    }
    catch (e) { setErr("Ошибка загрузки: " + e.message); setItems(DEFAULT_SETTINGS); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    try { await api.put("/admin/settings", { settings: Object.entries(changed).map(([key, value]) => ({ key, value })) }); show("Сохранено"); setChanged({}); load(); }
    catch (e) { show(e.message, "error"); }
    setSaving(false);
  };

  const groups = {};
  items.forEach(s => { const g = SETTING_META[s.key]?.group || "Прочее"; if (!groups[g]) groups[g] = []; groups[g].push(s); });
  const hasChanges = Object.keys(changed).length > 0;

  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
      <div><h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: C.text }}>Настройки</h2><div style={{ fontSize: 13, color: C.muted }}>Конфигурация сайта</div></div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        {hasChanges && <span style={{ fontSize: 12, color: C.yellow }}>Несохранённые изменения</span>}
        <Btn onClick={save} disabled={saving || !hasChanges}>{saving ? "Сохранение..." : "Сохранить"}</Btn>
      </div>
    </div>
    {err && <div style={{ padding: "10px 14px", background: C.yellowDim, border: `1px solid ${C.yellow}20`, borderRadius: 9, color: C.yellow, fontSize: 13, marginBottom: 16 }}>⚠ {err}</div>}
    {loading ? <div style={{ color: C.muted, fontSize: 13 }}>Загрузка...</div> : (
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {Object.entries(groups).map(([gName, gItems]) => {
          // ── Custom Ticker group ──
          if (gName === "Тикер") {
            const getVal = key => changed[key] !== undefined ? changed[key] : (items.find(s => s.key === key)?.value || "");
            const setVal = (key, v) => setChanged(c => ({ ...c, [key]: v }));
            const minSec = Math.max(1, parseInt(getVal("ticker_interval_sec") || "4", 10));
            const rawMax = parseInt(getVal("ticker_interval_max_sec") || "10", 10);
            const maxSec = rawMax > minSec ? rawMax : minSec + 1;
            const visible = getVal("ticker_visible") === "true";
            const spanSec = maxSec * 7; // ~7 intervals for 8 items
            const spanMin = spanSec >= 60 ? (spanSec / 60).toFixed(1) + " мин" : spanSec + " сек";
            const isChanged = ["ticker_interval_sec","ticker_interval_max_sec","ticker_visible"].some(k => changed[k] !== undefined);
            return (
              <div key={gName}>
                <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Тикер — Последние обмены</div>
                <div style={{ background: C.card, border: `1px solid ${isChanged ? "rgba(59,123,246,0.3)" : C.border}`, borderRadius: 12, padding: "20px 22px" }}>

                  {/* Toggle visibility */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: C.text, marginBottom: 2 }}>Блок «Последние обмены»</div>
                      <div style={{ fontSize: 12, color: C.muted }}>Показывать раздел с активностью на главной странице</div>
                    </div>
                    <button onClick={() => setVal("ticker_visible", visible ? "false" : "true")} style={{ padding: "7px 18px", borderRadius: 8, border: `1px solid ${visible ? C.green + "40" : C.border}`, background: visible ? C.greenDim : "rgba(255,255,255,0.03)", color: visible ? C.green : C.muted, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", minWidth: 100 }}>
                      {visible ? "✓ Включён" : "✗ Выкл."}
                    </button>
                  </div>

                  {/* Interval settings */}
                  <div style={{ opacity: visible ? 1 : 0.4, pointerEvents: visible ? "auto" : "none" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.sub, marginBottom: 12 }}>Интервал появления новых транзакций</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 11, color: C.muted, marginBottom: 5 }}>Минимум</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <input type="number" min="1" max="3600" value={getVal("ticker_interval_sec")}
                            onChange={e => setVal("ticker_interval_sec", e.target.value)}
                            style={{ ...inp, width: 90, textAlign: "center", fontWeight: 800, fontSize: 18, color: C.accent }} />
                          <span style={{ fontSize: 12, color: C.muted }}>сек</span>
                        </div>
                      </div>
                      <div style={{ padding: "0 8px", color: C.muted, fontSize: 20, marginTop: 16 }}>—</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 11, color: C.muted, marginBottom: 5 }}>Максимум</div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <input type="number" min="1" max="3600" value={getVal("ticker_interval_max_sec")}
                            onChange={e => setVal("ticker_interval_max_sec", e.target.value)}
                            style={{ ...inp, width: 90, textAlign: "center", fontWeight: 800, fontSize: 18, color: C.accent }} />
                          <span style={{ fontSize: 12, color: C.muted }}>сек</span>
                        </div>
                      </div>
                    </div>

                    {/* Visual preview bar */}
                    <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px", border: `1px solid ${C.border}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                        <span style={{ fontSize: 11, color: C.muted }}>Каждые</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: C.accent }}>{minSec}–{maxSec} сек</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 4, background: "rgba(255,255,255,0.07)", position: "relative", overflow: "hidden", marginBottom: 8 }}>
                        <div style={{ position: "absolute", left: `${Math.min(90, (minSec / maxSec) * 80)}%`, right: "5%", top: 0, bottom: 0, background: `linear-gradient(90deg, ${C.accent}80, ${C.accent})`, borderRadius: 4 }} />
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 11, color: C.muted }}>8 начальных охватывают ≈ {spanMin}</span>
                        <span style={{ fontSize: 11, color: C.muted }}>
                          {minSec < 60
                            ? `≈ ${Math.round(60 / ((minSec + maxSec) / 2))} обм/мин`
                            : `≈ ${((minSec + maxSec) / 2 / 60).toFixed(1)} мин/обм`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          return (
          <div key={gName}>
            <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>{gName}</div>
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden" }}>
              {gItems.map((s, i) => {
                const meta = SETTING_META[s.key] || {};
                const val = changed[s.key] !== undefined ? changed[s.key] : (s.value || "");
                const isChanged = changed[s.key] !== undefined;
                const st = { background: isChanged ? "rgba(59,123,246,0.07)" : "rgba(255,255,255,0.03)", borderColor: isChanged ? "rgba(59,123,246,0.3)" : C.border };
                return (
                  <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 18px", borderBottom: i < gItems.length - 1 ? `1px solid ${C.border}` : "none" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{meta.label || s.key}</div>
                      {meta.desc && <div style={{ color: C.muted, fontSize: 11 }}>{meta.desc}</div>}
                    </div>
                    {meta.type === "bool"
                      ? <button onClick={() => setChanged(c => ({ ...c, [s.key]: val === "true" ? "false" : "true" }))} style={{ padding: "6px 14px", borderRadius: 7, border: `1px solid ${isChanged ? "rgba(59,123,246,0.3)" : C.border}`, background: val === "true" ? C.greenDim : "rgba(255,255,255,0.03)", color: val === "true" ? C.green : C.muted, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>{val === "true" ? "✓ Включён" : "✗ Выкл."}</button>
                      : meta.type === "fee"
                        ? <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <input type="number" step="0.001" min="0" max="1" value={val} onChange={e => setChanged(c => ({ ...c, [s.key]: e.target.value }))} style={{ ...inp, width: 130, ...st }} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = isChanged ? "rgba(59,123,246,0.3)" : C.border} />
                            <span style={{ color: C.green, fontWeight: 700, fontSize: 14 }}>{isNaN(parseFloat(val)) ? "—" : (parseFloat(val) * 100).toFixed(1)}%</span>
                          </div>
                        : meta.type === "number"
                          ? <input type="number" value={val} onChange={e => setChanged(c => ({ ...c, [s.key]: e.target.value }))} style={{ ...inp, width: 160, ...st }} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = isChanged ? "rgba(59,123,246,0.3)" : C.border} />
                          : <input value={val} onChange={e => setChanged(c => ({ ...c, [s.key]: e.target.value }))} style={{ ...inp, width: 280, ...st }} onFocus={e => e.target.style.borderColor = C.accent} onBlur={e => e.target.style.borderColor = isChanged ? "rgba(59,123,246,0.3)" : C.border} />
                    }
                  </div>
                );
              })}
            </div>
          </div>
          );
        })}
      </div>
    )}
    <Toast {...(toast || { msg: null })} />
  </div>;
}

/* ─── NEWS ─── */
function NewsPage({ api }) {
  const [items,    setItems]    = useState([]);
  const [preview,  setPreview]  = useState(null); // { items: [], errors: [] }
  const [adding,   setAdding]   = useState(null); // id новости из превью которую сохраняем
  const [editing,  setEditing]  = useState(null);
  const [form,     setForm]     = useState({});
  const [saving,   setSaving]   = useState(false);
  const [fetching, setFetching] = useState(false);
  const { toast, show } = useToast();

  const load = useCallback(async () => { try { setItems(await api.get("/admin/news")); } catch (e) { show(e.message,"error"); } }, []);
  useEffect(() => { load(); }, []);

  const fetchFromApi = async () => {
    setFetching(true);
    try {
      const d = await api.post("/admin/fetch-news", {});
      if (!d.items || d.items.length === 0) {
        const msg = d.errors?.length ? d.errors.join("; ") : "Ничего не загрузилось";
        show("Ошибка: " + msg, "error");
      } else {
        setPreview(d);
      }
    } catch (e) {
      show("Ошибка: " + e.message, "error");
    }
    setFetching(false);
  };

  const addOne = async (n, idx) => {
    setAdding(idx);
    try {
      await api.post("/admin/news", {
        title:      n.title,
        summary:    n.summary || n.title,
        content:    n.content || "",
        category:   n.category || "news",
        date_label: n.date_label || "Сегодня",
        image_url:  n.image_url || "",
        is_visible: true,
        sort_order: 0,
      });
      show("Новость добавлена");
      // убираем добавленную из превью
      setPreview(p => p ? { ...p, items: p.items.filter((_, i) => i !== idx) } : null);
      load();
    } catch (e) { show("Ошибка: " + e.message, "error"); }
    setAdding(null);
  };

  const blank = () => ({ title:"", summary:"", content:"", category:"news", date_label:"Сегодня", is_visible:true, sort_order:0 });
  const save = async () => {
    if (!form.title?.trim()) { show("Введите заголовок","error"); return; }
    setSaving(true);
    try {
      if (editing === "new") await api.post("/admin/news", form);
      else await api.put("/admin/news/" + editing, form);
      show("Сохранено"); setEditing(null); load();
    } catch (e) { show(e.message,"error"); }
    setSaving(false);
  };
  const remove = async (id) => { if (!window.confirm("Удалить?")) return; try { await api.del("/admin/news/" + id); show("Удалено"); load(); } catch (e) { show(e.message,"error"); } };
  const toggle = async (item) => { try { await api.put("/admin/news/" + item.id, { ...item, is_visible: !item.is_visible }); load(); } catch (e) { show(e.message,"error"); } };

  return <div>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
      <div><h2 style={{ fontSize:20, fontWeight:800, margin:"0 0 4px", color:C.text }}>Новости</h2><div style={{ fontSize:13, color:C.muted }}>Блок новостей на главной странице</div></div>
      <div style={{ display:"flex", gap:8 }}>
        <Btn variant="ghost" onClick={fetchFromApi} disabled={fetching} style={{ display:"flex", alignItems:"center", gap:6 }}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M14 8A6 6 0 1 1 8 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M14 2v4h-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          {fetching ? "Загружаю…" : "Загрузить из API"}
        </Btn>
        <Btn onClick={() => { setEditing("new"); setForm(blank()); }}>+ Добавить</Btn>
      </div>
    </div>
    <div style={{ padding:"10px 14px", background:"rgba(59,123,246,0.06)", border:"1px solid rgba(59,123,246,0.15)", borderRadius:9, marginBottom:18, fontSize:12, color:C.sub }}>
      📡 Загружает актуальные крипто-новости с <b>CoinTelegraph</b>, <b>Decrypt</b>, <b>CryptoSlate</b> — без регистрации.
    </div>

    {/* Превью загруженных новостей */}
    {preview && preview.items.length > 0 && (
      <div style={{ marginBottom:20, border:`1px solid rgba(0,212,180,0.2)`, borderRadius:12, overflow:"hidden" }}>
        <div style={{ padding:"10px 16px", background:"rgba(0,212,180,0.06)", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontSize:13, fontWeight:700, color:"#00D4B4" }}>Найдено новостей: {preview.items.length} — выбери что добавить</span>
          <button onClick={() => setPreview(null)} style={{ background:"none", border:"none", color:C.muted, cursor:"pointer", fontSize:18, lineHeight:1 }}>×</button>
        </div>
        {preview.errors?.length > 0 && (
          <div style={{ padding:"6px 16px", background:"rgba(239,68,68,0.06)", fontSize:11, color:"#F87171" }}>
            ⚠ Не загрузились: {preview.errors.join("; ")}
          </div>
        )}
        <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
          {preview.items.map((n, idx) => (
            <div key={idx} style={{ display:"flex", gap:14, padding:"12px 16px", borderTop: idx > 0 ? `1px solid ${C.border}` : "none", alignItems:"center" }}>
              {n.image_url
                ? <img src={n.image_url} alt="" style={{ width:80, height:56, objectFit:"cover", borderRadius:7, flexShrink:0 }} onError={e=>{ e.target.style.display="none"; }} />
                : <div style={{ width:80, height:56, borderRadius:7, flexShrink:0, background:"rgba(255,255,255,0.04)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, color:C.muted }}>Нет фото</div>
              }
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:13, color:C.text, marginBottom:3, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{n.title}</div>
                <div style={{ fontSize:11, color:C.muted, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{n.summary}</div>
                <div style={{ fontSize:10, color:C.sub, marginTop:2 }}>{n._source} · {n.date_label}</div>
              </div>
              <button
                disabled={adding === idx}
                onClick={() => addOne(n, idx)}
                style={{ flexShrink:0, padding:"6px 16px", background:"rgba(0,212,180,0.12)", border:"1px solid rgba(0,212,180,0.3)", borderRadius:8, color:"#00D4B4", cursor:"pointer", fontSize:12, fontWeight:700, fontFamily:"inherit" }}
              >
                {adding === idx ? "…" : "+ Добавить"}
              </button>
            </div>
          ))}
        </div>
      </div>
    )}
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {items.map(item => (
        <div key={item.id} style={{ display:"flex", gap:16, padding:"14px 18px", background:C.card, border:`1px solid ${C.border}`, borderRadius:12, opacity:item.is_visible?1:0.5 }}>
          {item.image_url && (
            <div style={{ flexShrink:0, width:72, height:56, borderRadius:8, overflow:"hidden", background:"rgba(255,255,255,0.04)" }}>
              <img src={item.image_url} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} onError={e=>{ e.target.style.display="none"; }} />
            </div>
          )}
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:700, fontSize:13, color:C.text, marginBottom:3 }}>{item.title}</div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:4 }}>{item.summary}</div>
            <div style={{ display:"flex", gap:10, fontSize:11, color:C.muted }}>
              <span style={{ padding:"2px 8px", borderRadius:5, background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}` }}>{item.category}</span>
              <span>{item.date_label}</span>
            </div>
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"flex-start", flexShrink:0 }}>
            <button onClick={()=>toggle(item)} style={{ padding:"5px 10px", borderRadius:6, border:"none", cursor:"pointer", fontSize:11, fontWeight:600, fontFamily:"inherit", background:item.is_visible?"rgba(34,197,94,0.1)":"rgba(239,68,68,0.08)", color:item.is_visible?C.green:C.red }}>{item.is_visible?"✓ Виден":"✗ Скрыт"}</button>
            <Btn size="sm" variant="ghost" onClick={() => { setEditing(item.id); setForm({ ...item }); }}>Изменить</Btn>
            <Btn size="sm" variant="danger" onClick={() => remove(item.id)}>✕</Btn>
          </div>
        </div>
      ))}
      {items.length === 0 && <div style={{ padding:32, textAlign:"center", color:C.muted, fontSize:13 }}>Нет новостей. Добавьте первую.</div>}
    </div>
    {editing !== null && (
      <Modal title={editing === "new" ? "Новая новость" : "Редактировать"} onClose={() => setEditing(null)} width={560}>
        <Input label="Заголовок" value={form.title||""} onChange={e=>setForm({...form,title:e.target.value})} />
        <Textarea label="Краткое описание (анонс)" value={form.summary||""} onChange={e=>setForm({...form,summary:e.target.value})} />
        <Textarea label="Полный текст статьи (необязательно)" value={form.content||""} onChange={e=>setForm({...form,content:e.target.value})} style={{ minHeight:120 }} />
        <Input label="URL обложки (необязательно)" value={form.image_url||""} onChange={e=>setForm({...form,image_url:e.target.value})} placeholder="https://images.unsplash.com/..." />
        {form.image_url && <div style={{ marginBottom:12, borderRadius:9, overflow:"hidden", height:100 }}><img src={form.image_url} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} onError={e=>e.target.style.display="none"} /></div>}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11, color:C.muted, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Категория</div>
            <select value={form.category||"news"} onChange={e=>setForm({...form,category:e.target.value})} style={{ ...inp, cursor:"pointer" }}>
              <option value="news">Новости</option>
              <option value="analytics">Аналитика</option>
              <option value="update">Обновление</option>
            </select>
          </div>
          <Input label="Дата (текст)" value={form.date_label||""} onChange={e=>setForm({...form,date_label:e.target.value})} placeholder="2 дня назад" />
        </div>
        <Input label="Порядок (меньше = выше)" type="number" value={form.sort_order||0} onChange={e=>setForm({...form,sort_order:parseInt(e.target.value)})} />
        {editing !== "new" && <label style={{ display:"flex", gap:8, alignItems:"center", fontSize:13, cursor:"pointer", marginBottom:14 }}><input type="checkbox" checked={form.is_visible!==false} onChange={e=>setForm({...form,is_visible:e.target.checked})} /><span style={{ color:C.sub }}>Показывать на сайте</span></label>}
        <Btn style={{ width:"100%", justifyContent:"center" }} onClick={save} disabled={saving} size="lg">{saving?"Сохранение...":"Сохранить"}</Btn>
      </Modal>
    )}
    <Toast {...(toast||{msg:null})} />
  </div>;
}

/* ─── GUIDES ─── */
function GuidesPage({ api }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const { toast, show } = useToast();

  const load = useCallback(async () => { try { setItems(await api.get("/admin/guides")); } catch (e) { show(e.message,"error"); } }, []);
  useEffect(() => { load(); }, []);

  const blank = () => ({ title:"", summary:"", content:"", category:"Руководство", read_time_min:5, is_visible:true, sort_order:0 });
  const save = async () => {
    if (!form.title?.trim()) { show("Введите заголовок","error"); return; }
    setSaving(true);
    try {
      if (editing === "new") await api.post("/admin/guides", form);
      else await api.put("/admin/guides/" + editing, form);
      show("Сохранено"); setEditing(null); load();
    } catch (e) { show(e.message,"error"); }
    setSaving(false);
  };
  const remove = async (id) => { if (!window.confirm("Удалить?")) return; try { await api.del("/admin/guides/" + id); show("Удалено"); load(); } catch (e) { show(e.message,"error"); } };
  const toggle = async (item) => { try { await api.put("/admin/guides/" + item.id, { ...item, is_visible: !item.is_visible }); load(); } catch (e) { show(e.message,"error"); } };

  return <div>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
      <div><h2 style={{ fontSize:20, fontWeight:800, margin:"0 0 4px", color:C.text }}>Руководства</h2><div style={{ fontSize:13, color:C.muted }}>Гайды и инструкции для пользователей</div></div>
      <Btn onClick={() => { setEditing("new"); setForm(blank()); }}>+ Добавить</Btn>
    </div>
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {items.map(item => (
        <div key={item.id} style={{ display:"flex", gap:16, padding:"14px 18px", background:C.card, border:`1px solid ${C.border}`, borderRadius:12, opacity:item.is_visible?1:0.5 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:700, fontSize:13, color:C.text, marginBottom:3 }}>{item.title}</div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:4 }}>{item.summary}</div>
            <div style={{ display:"flex", gap:10, fontSize:11, color:C.muted }}>
              <span style={{ padding:"2px 8px", borderRadius:5, background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}` }}>{item.category}</span>
              <span>{item.read_time_min} мин чтения</span>
            </div>
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"flex-start", flexShrink:0 }}>
            <button onClick={()=>toggle(item)} style={{ padding:"5px 10px", borderRadius:6, border:"none", cursor:"pointer", fontSize:11, fontWeight:600, fontFamily:"inherit", background:item.is_visible?"rgba(34,197,94,0.1)":"rgba(239,68,68,0.08)", color:item.is_visible?C.green:C.red }}>{item.is_visible?"✓ Виден":"✗ Скрыт"}</button>
            <Btn size="sm" variant="ghost" onClick={() => { setEditing(item.id); setForm({ ...item }); }}>Изменить</Btn>
            <Btn size="sm" variant="danger" onClick={() => remove(item.id)}>✕</Btn>
          </div>
        </div>
      ))}
      {items.length === 0 && <div style={{ padding:32, textAlign:"center", color:C.muted, fontSize:13 }}>Нет руководств. Добавьте первое.</div>}
    </div>
    {editing !== null && (
      <Modal title={editing === "new" ? "Новое руководство" : "Редактировать"} onClose={() => setEditing(null)} width={560}>
        <Input label="Заголовок" value={form.title||""} onChange={e=>setForm({...form,title:e.target.value})} />
        <Textarea label="Краткое описание" value={form.summary||""} onChange={e=>setForm({...form,summary:e.target.value})} />
        <Input label="URL обложки (необязательно)" value={form.image_url||""} onChange={e=>setForm({...form,image_url:e.target.value})} placeholder="https://images.unsplash.com/..." />
        {form.image_url && <div style={{ marginBottom:12, borderRadius:9, overflow:"hidden", height:100 }}><img src={form.image_url} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} onError={e=>e.target.style.display="none"} /></div>}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          <Input label="Категория" value={form.category||""} onChange={e=>setForm({...form,category:e.target.value})} placeholder="Руководство" />
          <Input label="Время чтения (мин)" type="number" value={form.read_time_min||5} onChange={e=>setForm({...form,read_time_min:parseInt(e.target.value)})} />
        </div>
        <Input label="Порядок" type="number" value={form.sort_order||0} onChange={e=>setForm({...form,sort_order:parseInt(e.target.value)})} />
        {editing !== "new" && <label style={{ display:"flex", gap:8, alignItems:"center", fontSize:13, cursor:"pointer", marginBottom:14 }}><input type="checkbox" checked={form.is_visible!==false} onChange={e=>setForm({...form,is_visible:e.target.checked})} /><span style={{ color:C.sub }}>Показывать на сайте</span></label>}
        <Btn style={{ width:"100%", justifyContent:"center" }} onClick={save} disabled={saving} size="lg">{saving?"Сохранение...":"Сохранить"}</Btn>
      </Modal>
    )}
    <Toast {...(toast||{msg:null})} />
  </div>;
}

/* ─── POPULAR PAIRS ─── */
function PairsPage({ api }) {
  const [items, setItems] = useState([]);
  const [currencies, setCurrencies] = useState([]);
  const [form, setForm] = useState({ from_currency_id: "", to_currency_id: "", sort_order: 0 });
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast, show } = useToast();

  const load = useCallback(async () => {
    try {
      const [pairs, cur] = await Promise.all([api.get("/admin/popular-pairs"), api.get("/admin/currencies")]);
      setItems(pairs);
      setCurrencies(cur.filter(c => c.is_active));
      if (cur.length >= 2) setForm(f => ({ ...f, from_currency_id: cur[0].id, to_currency_id: cur[1].id }));
    } catch (e) { show(e.message, "error"); }
  }, []);
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!form.from_currency_id || !form.to_currency_id) { show("Выберите обе валюты", "error"); return; }
    if (form.from_currency_id === form.to_currency_id) { show("Валюты должны отличаться", "error"); return; }
    setSaving(true);
    try { await api.post("/admin/popular-pairs", form); show("Пара добавлена"); setAdding(false); load(); }
    catch (e) { show(e.message, "error"); }
    setSaving(false);
  };
  const remove = async (id) => {
    if (!window.confirm("Удалить пару?")) return;
    try { await api.del("/admin/popular-pairs/" + id); show("Удалено"); load(); }
    catch (e) { show(e.message, "error"); }
  };

  return <div>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
      <div><h2 style={{ fontSize:20, fontWeight:800, margin:"0 0 4px", color:C.text }}>Популярные пары</h2><div style={{ fontSize:13, color:C.muted }}>Отображаются на главной странице под hero-секцией</div></div>
      <Btn onClick={() => setAdding(true)}>+ Добавить пару</Btn>
    </div>

    <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden" }}>
      <table style={{ width:"100%", borderCollapse:"collapse" }}>
        <thead><tr>{["Пара","Порядок",""].map(h => <th key={h} style={{ padding:"10px 16px", textAlign:"left", fontSize:10, color:C.muted, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8, borderBottom:`1px solid ${C.border}` }}>{h}</th>)}</tr></thead>
        <tbody>
          {items.map((p, i) => (
            <tr key={p.id} style={{ borderBottom: i < items.length - 1 ? `1px solid ${C.border}` : "none" }}>
              <td style={{ padding:"12px 16px" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <span style={{ width:26, height:26, borderRadius:"50%", background:`${p.from_color || "#6366F1"}20`, border:`1.5px solid ${p.from_color || "#6366F1"}30`, display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:10, color:p.from_color||C.accent, fontWeight:800 }}>{p.from_icon||p.from_ticker[0]}</span>
                    <span style={{ fontWeight:700, fontSize:13 }}>{p.from_ticker}</span>
                  </div>
                  <svg width="14" height="10" viewBox="0 0 14 10" fill="none" style={{ opacity:0.3 }}><path d="M1 5h12M9 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <span style={{ width:26, height:26, borderRadius:"50%", background:`${p.to_color || "#6366F1"}20`, border:`1.5px solid ${p.to_color || "#6366F1"}30`, display:"inline-flex", alignItems:"center", justifyContent:"center", fontSize:10, color:p.to_color||C.accent, fontWeight:800 }}>{p.to_icon||p.to_ticker[0]}</span>
                    <span style={{ fontWeight:700, fontSize:13 }}>{p.to_ticker}</span>
                  </div>
                </div>
              </td>
              <td style={{ padding:"12px 16px", fontSize:12, color:C.muted }}>{p.sort_order ?? i}</td>
              <td style={{ padding:"12px 16px", textAlign:"right" }}>
                <Btn size="sm" variant="danger" onClick={() => remove(p.id)}>✕ Удалить</Btn>
              </td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={3} style={{ padding:32, textAlign:"center", color:C.muted, fontSize:13 }}>Нет пар. Добавьте первую.</td></tr>}
        </tbody>
      </table>
    </div>

    {adding && <Modal title="Добавить популярную пару" onClose={() => setAdding(false)} width={400}>
      <div style={{ marginBottom:12 }}>
        <div style={{ fontSize:11, color:C.muted, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Отправляете</div>
        <select value={form.from_currency_id} onChange={e => setForm({ ...form, from_currency_id: parseInt(e.target.value) })} style={{ width:"100%", padding:"9px 12px", background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}`, borderRadius:8, color:C.text, fontSize:13, outline:"none", fontFamily:"inherit", cursor:"pointer" }}>
          {currencies.map(c => <option key={c.id} value={c.id}>{c.ticker} — {c.name}</option>)}
        </select>
      </div>
      <div style={{ marginBottom:12 }}>
        <div style={{ fontSize:11, color:C.muted, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Получаете</div>
        <select value={form.to_currency_id} onChange={e => setForm({ ...form, to_currency_id: parseInt(e.target.value) })} style={{ width:"100%", padding:"9px 12px", background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}`, borderRadius:8, color:C.text, fontSize:13, outline:"none", fontFamily:"inherit", cursor:"pointer" }}>
          {currencies.map(c => <option key={c.id} value={c.id}>{c.ticker} — {c.name}</option>)}
        </select>
      </div>
      <Input label="Порядок сортировки" type="number" value={form.sort_order} onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} />
      <Btn style={{ width:"100%", justifyContent:"center" }} onClick={add} disabled={saving} size="lg">{saving ? "Добавление..." : "Добавить пару"}</Btn>
    </Modal>}
    <Toast {...(toast || { msg: null })} />
  </div>;
}

/* ─── REVIEWS ─── */
function ReviewsPage({ api }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const { toast, show } = useToast();

  const load = useCallback(async () => { try { setItems(await api.get("/admin/reviews")); } catch (e) { show(e.message, "error"); } }, []);
  useEffect(() => { load(); }, []);

  const blank = () => ({ author_name:"", text:"", rating:5, date_label:"Сегодня", is_visible:true, sort_order:0 });
  const save = async () => {
    if (!form.author_name?.trim() || !form.text?.trim()) { show("Заполните автора и текст", "error"); return; }
    setSaving(true);
    try {
      if (editing === "new") await api.post("/admin/reviews", form);
      else await api.put("/admin/reviews/" + editing, form);
      show("Сохранено"); setEditing(null); load();
    } catch (e) { show(e.message, "error"); }
    setSaving(false);
  };
  const remove = async (id) => { if (!window.confirm("Удалить отзыв?")) return; try { await api.del("/admin/reviews/" + id); show("Удалено"); load(); } catch (e) { show(e.message, "error"); } };
  const toggle = async (item) => { try { await api.put("/admin/reviews/" + item.id, { ...item, is_visible: !item.is_visible }); load(); } catch (e) { show(e.message, "error"); } };

  return <div>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
      <div><h2 style={{ fontSize:20, fontWeight:800, margin:"0 0 4px", color:C.text }}>Отзывы</h2><div style={{ fontSize:13, color:C.muted }}>Блок отзывов на главной странице</div></div>
      <Btn onClick={() => { setEditing("new"); setForm(blank()); }}>+ Добавить</Btn>
    </div>
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {items.map(item => (
        <div key={item.id} style={{ display:"flex", gap:16, padding:"14px 18px", background:C.card, border:`1px solid ${C.border}`, borderRadius:12, opacity:item.is_visible?1:0.5 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
              <div style={{ width:28, height:28, borderRadius:8, background:`linear-gradient(135deg,${C.accent},#06B6D4)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:800, color:"#fff", flexShrink:0 }}>{item.author_name[0]}</div>
              <div>
                <div style={{ fontWeight:700, fontSize:13, color:C.text }}>{item.author_name}</div>
                <div style={{ display:"flex", gap:1 }}>{Array.from({length:5},(_,j)=><span key={j} style={{ fontSize:11, color:j<item.rating?"#F59E0B":"rgba(255,255,255,0.1)" }}>★</span>)}</div>
              </div>
              <span style={{ fontSize:11, color:C.muted, marginLeft:"auto" }}>{item.date_label}</span>
            </div>
            <p style={{ fontSize:13, color:C.sub, margin:0, lineHeight:1.6 }}>"{item.text}"</p>
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"flex-start", flexShrink:0 }}>
            <button onClick={()=>toggle(item)} style={{ padding:"5px 10px", borderRadius:6, border:"none", cursor:"pointer", fontSize:11, fontWeight:600, fontFamily:"inherit", background:item.is_visible?"rgba(34,197,94,0.1)":"rgba(239,68,68,0.08)", color:item.is_visible?C.green:C.red }}>{item.is_visible?"✓ Виден":"✗ Скрыт"}</button>
            <Btn size="sm" variant="ghost" onClick={() => { setEditing(item.id); setForm({...item}); }}>Изменить</Btn>
            <Btn size="sm" variant="danger" onClick={() => remove(item.id)}>✕</Btn>
          </div>
        </div>
      ))}
      {items.length === 0 && <div style={{ padding:32, textAlign:"center", color:C.muted, fontSize:13 }}>Нет отзывов. Добавьте первый.</div>}
    </div>

    {editing !== null && (
      <Modal title={editing === "new" ? "Новый отзыв" : "Редактировать отзыв"} onClose={() => setEditing(null)} width={500}>
        <Input label="Имя автора" value={form.author_name||""} onChange={e=>setForm({...form,author_name:e.target.value})} placeholder="Александр К." />
        <Textarea label="Текст отзыва" value={form.text||""} onChange={e=>setForm({...form,text:e.target.value})} placeholder="Отличный сервис! ..." style={{ minHeight:100 }} />
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11, color:C.muted, fontWeight:600, textTransform:"uppercase", letterSpacing:0.5, marginBottom:5 }}>Рейтинг</div>
            <select value={form.rating||5} onChange={e=>setForm({...form,rating:parseInt(e.target.value)})} style={{ width:"100%", padding:"9px 12px", background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}`, borderRadius:8, color:C.text, fontSize:13, outline:"none", fontFamily:"inherit", cursor:"pointer" }}>
              {[5,4,3,2,1].map(r=><option key={r} value={r}>{"★".repeat(r)} ({r}/5)</option>)}
            </select>
          </div>
          <Input label="Дата (текст)" value={form.date_label||""} onChange={e=>setForm({...form,date_label:e.target.value})} placeholder="3 дня назад" />
        </div>
        <Input label="Порядок" type="number" value={form.sort_order||0} onChange={e=>setForm({...form,sort_order:parseInt(e.target.value)||0})} />
        {editing !== "new" && <label style={{ display:"flex", gap:8, alignItems:"center", fontSize:13, cursor:"pointer", marginBottom:14 }}><input type="checkbox" checked={form.is_visible!==false} onChange={e=>setForm({...form,is_visible:e.target.checked})} /><span style={{ color:C.sub }}>Показывать на сайте</span></label>}
        <Btn style={{ width:"100%", justifyContent:"center" }} onClick={save} disabled={saving} size="lg">{saving?"Сохранение...":"Сохранить"}</Btn>
      </Modal>
    )}
    <Toast {...(toast||{msg:null})} />
  </div>;
}

/* ─── FAQ ADMIN ─── */
function FaqAdminPage({ api }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const { toast, show } = useToast();

  const load = useCallback(async () => { try { setItems(await api.get("/admin/faq")); } catch (e) { show(e.message, "error"); } }, []);
  useEffect(() => { load(); }, []);

  const blank = () => ({ question:"", answer:"", is_visible:true, sort_order:0 });
  const save = async () => {
    if (!form.question?.trim() || !form.answer?.trim()) { show("Заполните вопрос и ответ", "error"); return; }
    setSaving(true);
    try {
      if (editing === "new") await api.post("/admin/faq", form);
      else await api.put("/admin/faq/" + editing, form);
      show("Сохранено"); setEditing(null); load();
    } catch (e) { show(e.message, "error"); }
    setSaving(false);
  };
  const remove = async (id) => { if (!window.confirm("Удалить вопрос?")) return; try { await api.del("/admin/faq/" + id); show("Удалено"); load(); } catch (e) { show(e.message, "error"); } };
  const toggle = async (item) => { try { await api.put("/admin/faq/" + item.id, { ...item, is_visible: !item.is_visible }); load(); } catch (e) { show(e.message, "error"); } };

  return <div>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
      <div><h2 style={{ fontSize:20, fontWeight:800, margin:"0 0 4px", color:C.text }}>FAQ</h2><div style={{ fontSize:13, color:C.muted }}>Часто задаваемые вопросы</div></div>
      <Btn onClick={() => { setEditing("new"); setForm(blank()); }}>+ Добавить</Btn>
    </div>
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {items.map((item, i) => (
        <div key={item.id} style={{ display:"flex", gap:16, padding:"14px 18px", background:C.card, border:`1px solid ${C.border}`, borderRadius:12, opacity:item.is_visible?1:0.5 }}>
          <div style={{ width:26, height:26, borderRadius:8, background:C.accentDim, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800, color:C.accent, flexShrink:0, marginTop:2 }}>{i+1}</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:700, fontSize:13, color:C.text, marginBottom:4 }}>{item.question}</div>
            <div style={{ fontSize:12, color:C.muted, lineHeight:1.65 }}>{item.answer}</div>
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"flex-start", flexShrink:0 }}>
            <button onClick={()=>toggle(item)} style={{ padding:"5px 10px", borderRadius:6, border:"none", cursor:"pointer", fontSize:11, fontWeight:600, fontFamily:"inherit", background:item.is_visible?"rgba(34,197,94,0.1)":"rgba(239,68,68,0.08)", color:item.is_visible?C.green:C.red }}>{item.is_visible?"✓ Виден":"✗ Скрыт"}</button>
            <Btn size="sm" variant="ghost" onClick={() => { setEditing(item.id); setForm({...item}); }}>Изменить</Btn>
            <Btn size="sm" variant="danger" onClick={() => remove(item.id)}>✕</Btn>
          </div>
        </div>
      ))}
      {items.length === 0 && <div style={{ padding:32, textAlign:"center", color:C.muted, fontSize:13 }}>Нет вопросов. Добавьте первый.</div>}
    </div>

    {editing !== null && (
      <Modal title={editing === "new" ? "Новый вопрос" : "Редактировать"} onClose={() => setEditing(null)} width={560}>
        <Input label="Вопрос" value={form.question||""} onChange={e=>setForm({...form,question:e.target.value})} placeholder="Как быстро происходит обмен?" />
        <Textarea label="Ответ" value={form.answer||""} onChange={e=>setForm({...form,answer:e.target.value})} placeholder="Подробный ответ..." style={{ minHeight:120 }} />
        <Input label="Порядок (меньше = выше)" type="number" value={form.sort_order||0} onChange={e=>setForm({...form,sort_order:parseInt(e.target.value)||0})} />
        {editing !== "new" && <label style={{ display:"flex", gap:8, alignItems:"center", fontSize:13, cursor:"pointer", marginBottom:14 }}><input type="checkbox" checked={form.is_visible!==false} onChange={e=>setForm({...form,is_visible:e.target.checked})} /><span style={{ color:C.sub }}>Показывать на сайте</span></label>}
        <Btn style={{ width:"100%", justifyContent:"center" }} onClick={save} disabled={saving} size="lg">{saving?"Сохранение...":"Сохранить"}</Btn>
      </Modal>
    )}
    <Toast {...(toast||{msg:null})} />
  </div>;
}

/* ─── STATS ─── */
function StatsPage({ api }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const { toast, show } = useToast();

  const load = useCallback(async () => { try { setItems(await api.get("/admin/stats")); } catch (e) { show(e.message, "error"); } }, []);
  useEffect(() => { load(); }, []);

  const blank = () => ({ label:"", value:"", icon:"", sort_order:0, is_visible:true });
  const save = async () => {
    if (!form.label?.trim() || !form.value?.trim()) { show("Заполните название и значение", "error"); return; }
    setSaving(true);
    try {
      if (editing === "new") await api.post("/admin/stats", form);
      else await api.put("/admin/stats/" + editing, form);
      show("Сохранено"); setEditing(null); load();
    } catch (e) { show(e.message, "error"); }
    setSaving(false);
  };
  const remove = async (id) => { if (!window.confirm("Удалить?")) return; try { await api.del("/admin/stats/" + id); show("Удалено"); load(); } catch (e) { show(e.message, "error"); } };
  const toggle = async (item) => { try { await api.put("/admin/stats/" + item.id, { ...item, is_visible: !item.is_visible }); load(); } catch (e) { show(e.message, "error"); } };

  return <div>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
      <div><h2 style={{ fontSize:20, fontWeight:800, margin:"0 0 4px", color:C.text }}>Статистика</h2><div style={{ fontSize:13, color:C.muted }}>Цифры в блоке «Последние транзакции»</div></div>
      <Btn onClick={() => { setEditing("new"); setForm(blank()); }}>+ Добавить</Btn>
    </div>

    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 }}>
      {items.filter(s=>s.is_visible).map(s => (
        <div key={s.id} style={{ padding:"16px 20px", background:C.card, border:`1px solid ${C.border}`, borderRadius:12 }}>
          <div style={{ fontSize:22, fontWeight:900, color:C.text, letterSpacing:-0.5 }}>{s.value}</div>
          <div style={{ fontSize:12, color:C.muted, marginTop:4 }}>{s.label}</div>
        </div>
      ))}
    </div>

    <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden" }}>
      <table style={{ width:"100%", borderCollapse:"collapse" }}>
        <thead><tr>{["Название","Значение","Иконка","Статус",""].map(h=><th key={h} style={{ padding:"10px 16px", textAlign:"left", fontSize:10, color:C.muted, fontWeight:700, textTransform:"uppercase", letterSpacing:0.8, borderBottom:`1px solid ${C.border}` }}>{h}</th>)}</tr></thead>
        <tbody>
          {items.map((s,i) => (
            <tr key={s.id} style={{ borderBottom:i<items.length-1?`1px solid ${C.border}`:"none", opacity:s.is_visible?1:0.5 }}>
              <td style={{ padding:"11px 16px", fontSize:13, color:C.sub }}>{s.label}</td>
              <td style={{ padding:"11px 16px", fontWeight:800, fontSize:15, color:C.text }}>{s.value}</td>
              <td style={{ padding:"11px 16px", fontSize:16 }}>{s.icon}</td>
              <td style={{ padding:"11px 16px" }}>
                <button onClick={()=>toggle(s)} style={{ padding:"4px 10px", borderRadius:6, border:"none", cursor:"pointer", fontSize:11, fontWeight:600, fontFamily:"inherit", background:s.is_visible?"rgba(34,197,94,0.1)":"rgba(239,68,68,0.08)", color:s.is_visible?C.green:C.red }}>{s.is_visible?"✓ Виден":"✗ Скрыт"}</button>
              </td>
              <td style={{ padding:"11px 16px", textAlign:"right" }}>
                <div style={{ display:"flex", gap:6, justifyContent:"flex-end" }}>
                  <Btn size="sm" variant="ghost" onClick={() => { setEditing(s.id); setForm({...s}); }}>Изменить</Btn>
                  <Btn size="sm" variant="danger" onClick={() => remove(s.id)}>✕</Btn>
                </div>
              </td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={5} style={{ padding:32, textAlign:"center", color:C.muted, fontSize:13 }}>Нет статистики. Добавьте первую.</td></tr>}
        </tbody>
      </table>
    </div>

    {editing !== null && (
      <Modal title={editing === "new" ? "Новый показатель" : "Редактировать"} onClose={() => setEditing(null)} width={400}>
        <Input label="Значение" value={form.value||""} onChange={e=>setForm({...form,value:e.target.value})} placeholder="500K+" />
        <Input label="Название / подпись" value={form.label||""} onChange={e=>setForm({...form,label:e.target.value})} placeholder="Обменов завершено" />
        <Input label="Иконка (эмодзи, необязательно)" value={form.icon||""} onChange={e=>setForm({...form,icon:e.target.value})} placeholder="✓" />
        <Input label="Порядок" type="number" value={form.sort_order||0} onChange={e=>setForm({...form,sort_order:parseInt(e.target.value)||0})} />
        {editing !== "new" && <label style={{ display:"flex", gap:8, alignItems:"center", fontSize:13, cursor:"pointer", marginBottom:14 }}><input type="checkbox" checked={form.is_visible!==false} onChange={e=>setForm({...form,is_visible:e.target.checked})} /><span style={{ color:C.sub }}>Показывать на сайте</span></label>}
        <Btn style={{ width:"100%", justifyContent:"center" }} onClick={save} disabled={saving} size="lg">{saving?"Сохранение...":"Сохранить"}</Btn>
      </Modal>
    )}
    <Toast {...(toast||{msg:null})} />
  </div>;
}

/* ─── PROFILE ─── */
function ProfilePage({ api }) {
  const [form, setForm] = useState({ old_password: "", new_password: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const { toast, show } = useToast();

  const save = async () => {
    if (form.new_password !== form.confirm) { show("Пароли не совпадают", "error"); return; }
    if (form.new_password.length < 8) { show("Минимум 8 символов", "error"); return; }
    setSaving(true);
    try { await api.put("/admin/change-password", { current_password: form.old_password, new_password: form.new_password }); show("Пароль изменён"); setForm({ old_password: "", new_password: "", confirm: "" }); }
    catch (e) { show(e.message, "error"); }
    setSaving(false);
  };

  return <div>
    <div style={{ marginBottom: 22 }}><h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: C.text }}>Профиль</h2><div style={{ fontSize: 13, color: C.muted }}>Настройки аккаунта</div></div>
    <div style={{ maxWidth: 400, background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 22 }}>
      <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>Смена пароля</div>
      <Input label="Текущий пароль" type="password" value={form.old_password} onChange={e => setForm({ ...form, old_password: e.target.value })} />
      <Input label="Новый пароль" type="password" value={form.new_password} onChange={e => setForm({ ...form, new_password: e.target.value })} />
      <Input label="Повторите пароль" type="password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} />
      <Btn style={{ width: "100%", justifyContent: "center" }} onClick={save} disabled={saving} size="lg">{saving ? "..." : "Изменить пароль"}</Btn>
    </div>
    <Toast {...(toast || { msg: null })} />
  </div>;
}

/* ─── AML ADMIN PAGE ─── */
function AmlAdminPage({ api }) {
  const [sections, setSections] = useState(DEFAULT_AML_SECTIONS);
  const [changed,  setChanged]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [loading,  setLoading]  = useState(true);
  const { toast, show } = useToast();

  useEffect(() => {
    api.get("/admin/settings").then(d => {
      if (Array.isArray(d)) {
        const row = d.find(s => s.key === "aml_sections");
        try {
          const p = JSON.parse(row?.value || "[]");
          setSections(p.length ? p : DEFAULT_AML_SECTIONS);
        } catch { setSections(DEFAULT_AML_SECTIONS); }
      }
      setLoading(false);
    }).catch(() => { setSections(DEFAULT_AML_SECTIONS); setLoading(false); });
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/admin/settings", { settings: [{ key: "aml_sections", value: JSON.stringify(sections) }] });
      show("Сохранено"); setChanged(false);
    } catch (e) { show(e.message, "error"); }
    setSaving(false);
  };

  const upd = (i, field, val) => { setSections(ss => ss.map((s, j) => j === i ? { ...s, [field]: val } : s)); setChanged(true); };
  const add = () => { setSections(ss => [...ss, { title: "", content: "" }]); setChanged(true); };
  const del = (i) => { setSections(ss => ss.filter((_, j) => j !== i)); setChanged(true); };
  const move = (i, dir) => {
    setSections(ss => {
      const a = [...ss]; const b = i + dir;
      if (b < 0 || b >= a.length) return a;
      [a[i], a[b]] = [a[b], a[i]]; return a;
    }); setChanged(true);
  };

  return <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px", color: C.text }}>AML Политика</h2>
        <div style={{ fontSize: 13, color: C.muted }}>Текст страницы AML на сайте</div>
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        {changed && <span style={{ fontSize: 12, color: C.yellow }}>Несохранённые изменения</span>}
        <Btn variant="ghost" onClick={add}>+ Добавить секцию</Btn>
        <Btn onClick={save} disabled={saving || !changed}>{saving ? "Сохранение..." : "Сохранить"}</Btn>
      </div>
    </div>

    <div style={{ padding: "10px 14px", background: "rgba(0,212,180,0.06)", border: "1px solid rgba(0,212,180,0.15)", borderRadius: 9, marginBottom: 20, fontSize: 12, color: C.sub }}>
      Каждая секция — это заголовок + текст. Для списков используй символ <b>•</b> в начале строки. Пустая строка между абзацами добавляет отступ.
    </div>

    {loading ? <div style={{ color: C.muted, fontSize: 13 }}>Загрузка...</div> : (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {sections.map((s, i) => (
          <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px" }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, minWidth: 24 }}>#{i + 1}</div>
              <input
                value={s.title}
                onChange={e => upd(i, "title", e.target.value)}
                placeholder="Заголовок секции"
                style={{ ...inp, flex: 1, fontWeight: 600 }}
                onFocus={e => e.target.style.borderColor = C.accent}
                onBlur={e => e.target.style.borderColor = C.border}
              />
              <button onClick={() => move(i, -1)} disabled={i === 0} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 6, color: C.muted, width: 28, height: 28, cursor: "pointer", fontSize: 12, flexShrink: 0 }}>↑</button>
              <button onClick={() => move(i, 1)} disabled={i === sections.length - 1} style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 6, color: C.muted, width: 28, height: 28, cursor: "pointer", fontSize: 12, flexShrink: 0 }}>↓</button>
              <button onClick={() => del(i)} style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 6, color: "#F87171", width: 28, height: 28, cursor: "pointer", fontSize: 16, flexShrink: 0 }}>×</button>
            </div>
            <textarea
              value={s.content}
              onChange={e => upd(i, "content", e.target.value)}
              placeholder="Текст секции. Используй • для пунктов списка, пустую строку для отступа между абзацами."
              rows={5}
              style={{ ...inp, width: "100%", resize: "vertical", lineHeight: 1.7, boxSizing: "border-box" }}
              onFocus={e => e.target.style.borderColor = C.accent}
              onBlur={e => e.target.style.borderColor = C.border}
            />
          </div>
        ))}
        {sections.length === 0 && (
          <div style={{ padding: 24, background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, color: C.muted, fontSize: 13, textAlign: "center" }}>
            Нет секций. Нажми «+ Добавить секцию».
          </div>
        )}
      </div>
    )}
    <Toast {...(toast || { msg: null })} />
  </div>;
}

/* ─── NAV ICONS ─── */
const ICONS = {
  dashboard: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><rect x="9" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><rect x="1" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><rect x="9" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.3"/></svg>,
  orders:    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 4h12M2 8h9M2 12h6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  currencies:<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3"/><path d="M8 4.5v7M6 6c0-.8.9-1.5 2-1.5s2 .7 2 1.5-2 1.5-2 1.5-2 .7-2 1.5.9 1.5 2 1.5 2-.7 2-1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
  wallets:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="4" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.3"/><path d="M1 7h14" stroke="currentColor" strokeWidth="1.3"/><circle cx="11.5" cy="10" r="1" fill="currentColor"/></svg>,
  pairs:     <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M10 5l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M6 4l-3 3 3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  reviews:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2l1.5 3 3.5.5-2.5 2.4.6 3.5L8 9.8l-3.1 1.6.6-3.5L3 5.5l3.5-.5L8 2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>,
  faq:       <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3"/><path d="M6.5 6c0-1 .7-1.5 1.5-1.5s1.5.5 1.5 1.5c0 .8-.5 1.2-1.5 1.8V9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><circle cx="8" cy="11" r="0.7" fill="currentColor"/></svg>,
  stats:     <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 13l3-4 3 2 3-5 3 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  settings:  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.3"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.42 1.42M11.53 11.53l1.42 1.42M3.05 12.95l1.42-1.42M11.53 4.47l1.42-1.42" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  news:      <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="2" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.3"/><path d="M4 5.5h8M4 8h6M4 10.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
  guides:    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 2h7l3 3v9H3V2z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M10 2v3h3" stroke="currentColor" strokeWidth="1.3"/><path d="M5 7h6M5 9.5h6M5 12h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
  profile:   <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="5.5" r="3" stroke="currentColor" strokeWidth="1.3"/><path d="M2 14c0-3.3 2.7-5 6-5s6 1.7 6 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  aml:       <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1.5L2 4v4c0 3.5 2.5 6 6 7 3.5-1 6-3.5 6-7V4L8 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M5.5 8l2 2 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
};

const NAV = [
  { id: "dashboard",  label: "Дашборд" },
  { id: "orders",     label: "Заявки" },
  { id: "divider1" },
  { id: "currencies", label: "Валюты" },
  { id: "wallets",    label: "Кошельки" },
  { id: "pairs",      label: "Популярные пары" },
  { id: "divider2" },
  { id: "reviews",    label: "Отзывы" },
  { id: "faq",        label: "FAQ" },
  { id: "stats",      label: "Статистика" },
  { id: "news",       label: "Новости" },
  { id: "guides",     label: "Руководства" },
  { id: "divider3" },
  { id: "aml",        label: "AML Политика" },
  { id: "settings",   label: "Настройки" },
  { id: "profile",    label: "Профиль" },
];

/* ─── ROOT ─── */
export default function AdminPanel() {
  const api = useApi();
  const [page, setPage] = useState("dashboard");

  if (!api.token) return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter','Manrope',sans-serif", color: C.text }}>
      <LoginScreen api={api} />
    </div>
  );

  const pages = {
    dashboard: <Dashboard api={api} />,
    orders:    <OrdersPage api={api} />,
    currencies:<CurrenciesPage api={api} />,
    wallets:   <WalletsPage api={api} />,
    pairs:     <PairsPage api={api} />,
    reviews:   <ReviewsPage api={api} />,
    faq:       <FaqAdminPage api={api} />,
    stats:     <StatsPage api={api} />,
    news:      <NewsPage api={api} />,
    guides:    <GuidesPage api={api} />,
    aml:       <AmlAdminPage api={api} />,
    settings:  <SettingsPage api={api} />,
    profile:   <ProfilePage api={api} />,
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", fontFamily: "'Inter','Manrope',sans-serif", color: C.text }}>
      {/* Sidebar */}
      <aside style={{ width: 220, background: C.sidebar, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", position: "fixed", top: 0, bottom: 0, left: 0 }}>
        {/* Logo */}
        <div style={{ padding: "20px 18px 16px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none">
              <defs><linearGradient id="aLg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop stopColor="#00C49A"/><stop offset="1" stopColor="#0EA5E9"/></linearGradient></defs>
              <circle cx="18" cy="18" r="16.5" stroke="url(#aLg)" strokeWidth="1.4" opacity="0.35"/>
              <path d="M10 12 A10 10 0 0 1 28 12" stroke="url(#aLg)" strokeWidth="2.2" strokeLinecap="round" fill="none"/>
              <path d="M24.5 8.5 L28 12 L24 14" stroke="url(#aLg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <path d="M26 24 A10 10 0 0 1 8 24" stroke="url(#aLg)" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.65"/>
              <path d="M11.5 27.5 L8 24 L12 22" stroke="url(#aLg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.65"/>
            </svg>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: C.text, letterSpacing: -0.3 }}>Coinnswap</div>
              <div style={{ fontSize: 10, color: C.muted }}>Admin Panel</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "10px 10px", overflowY: "auto" }}>
          {NAV.map(item => {
            if (item.id.startsWith("divider")) return (
              <div key={item.id} style={{ height: 1, background: C.border, margin: "6px 4px" }} />
            );
            const active = page === item.id;
            return (
              <button key={item.id} onClick={() => setPage(item.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 9, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: active ? 600 : 400, background: active ? C.accentDim : "transparent", color: active ? C.accent : C.sub, marginBottom: 2, transition: "all 0.15s" }}
                onMouseEnter={e => { if (!active) { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = C.text; } }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = C.sub; } }}>
                <span style={{ opacity: active ? 1 : 0.6, flexShrink: 0 }}>{ICONS[item.id]}</span>
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div style={{ padding: "12px 10px", borderTop: `1px solid ${C.border}` }}>
          <button onClick={api.logout} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 9, border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 400, background: "transparent", color: C.muted, transition: "all 0.15s" }}
            onMouseEnter={e => { e.currentTarget.style.background = C.redDim; e.currentTarget.style.color = C.red; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = C.muted; }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 8h8M11 5l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M10 3H3a1 1 0 00-1 1v8a1 1 0 001 1h7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
            Выйти
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, marginLeft: 220, padding: "32px 36px", minHeight: "100vh", boxSizing: "border-box" }}>
        {pages[page] || pages.dashboard}
      </main>
    </div>
  );
}

/* ─── LOGIN ─── */
function LoginScreen({ api }) {
  const [u, setU] = useState(""); const [pw, setPw] = useState("");
  const [err, setErr] = useState(""); const [ld, setLd] = useState(false);
  const login = async () => {
    setLd(true); setErr("");
    try { const d = await api.post("/admin/login", { username: u, password: pw }); api.saveToken(d.token); }
    catch (e) { setErr(e.message); }
    setLd(false);
  };
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, width: 360, padding: 32 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
        <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
          <defs><linearGradient id="loginLg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse"><stop stopColor="#00C49A"/><stop offset="1" stopColor="#0EA5E9"/></linearGradient></defs>
          <circle cx="18" cy="18" r="16.5" stroke="url(#loginLg)" strokeWidth="1.4" opacity="0.35"/>
          <path d="M10 12 A10 10 0 0 1 28 12" stroke="url(#loginLg)" strokeWidth="2.2" strokeLinecap="round" fill="none"/>
          <path d="M24.5 8.5 L28 12 L24 14" stroke="url(#loginLg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <path d="M26 24 A10 10 0 0 1 8 24" stroke="url(#loginLg)" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.65"/>
          <path d="M11.5 27.5 L8 24 L12 22" stroke="url(#loginLg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.65"/>
        </svg>
        <div>
          <div style={{ fontSize: 17, fontWeight: 800, color: C.text }}>Coinnswap</div>
          <div style={{ fontSize: 12, color: C.muted }}>Панель управления</div>
        </div>
      </div>
      {err && <div style={{ padding: "9px 13px", background: C.redDim, border: `1px solid ${C.red}25`, borderRadius: 8, color: C.red, fontSize: 13, marginBottom: 14 }}>{err}</div>}
      <Input label="Логин" value={u} onChange={e => setU(e.target.value)} placeholder="admin" onKeyDown={e => e.key === "Enter" && login()} />
      <Input label="Пароль" type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && login()} />
      <Btn style={{ width: "100%", justifyContent: "center", marginTop: 4 }} onClick={login} disabled={ld} size="lg">{ld ? "Вход..." : "Войти"}</Btn>
    </div>
  );
}
