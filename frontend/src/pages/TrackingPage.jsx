import { useState, useEffect } from "react";
import { apiGet } from "../api";
import { CARD, BORDER, ACCENT, TEXT, MUTED, DIM, GREEN } from "../theme";

const STATUS_MAP = {
  pending:    { label: "Ожидание оплаты", color: "#F59E0B" },
  confirming: { label: "Подтверждение",   color: "#3B82F6" },
  exchanging: { label: "Обмен",           color: "#8B5CF6" },
  sending:    { label: "Отправка",        color: ACCENT },
  completed:  { label: "Завершено",       color: GREEN },
  cancelled:  { label: "Отменено",        color: "#EF4444" },
};

export default function TrackingPage() {
  const [tid,    setTid]    = useState(() => { try { return sessionStorage.getItem("cs_tracking_id") || ""; } catch { return ""; } });
  const [status, setStatus] = useState(null);
  const [err,    setErr]    = useState("");
  const [ld,     setLd]     = useState(false);

  // Восстанавливаем результат автоматически при перезагрузке
  useEffect(() => {
    const savedId = sessionStorage.getItem("cs_tracking_id");
    if (!savedId) return;
    (async () => {
      setLd(true); setErr("");
      try { setStatus(await apiGet(`/orders/${savedId}`)); }
      catch {} // тихо — покажем пустую форму если заявка не найдена
      setLd(false);
    })();
  }, []); // eslint-disable-line

  const track = async () => {
    if (!tid.trim()) return;
    setLd(true); setErr(""); setStatus(null);
    try {
      const result = await apiGet(`/orders/${tid.trim()}`);
      setStatus(result);
      try { sessionStorage.setItem("cs_tracking_id", tid.trim()); } catch {}
    }
    catch (e) { setErr(e.message); }
    setLd(false);
  };

  const KEYS = ["pending", "confirming", "exchanging", "sending", "completed"];

  return (
    <div style={{ maxWidth: 500, margin: "0 auto", padding: "100px 20px 80px" }}>
      <h1 style={{ fontFamily: "var(--cs-font)", fontSize: 26, fontWeight: 800, letterSpacing: -0.8, marginBottom: 6, color: TEXT, textAlign: "center" }}>Отследить заявку</h1>
      <p style={{ color: MUTED, fontSize: 13, textAlign: "center", marginBottom: 28 }}>Введите ID заявки для проверки статуса</p>

      {!status && (
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 20 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={tid}
              onChange={e => setTid(e.target.value.toUpperCase())}
              placeholder="CS-XXXXXXXX"
              onKeyDown={e => e.key === "Enter" && track()}
              style={{ flex: 1, padding: "11px 13px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 9, color: TEXT, fontSize: 13, outline: "none", fontFamily: "monospace", textTransform: "uppercase", letterSpacing: 1.5 }}
              onFocus={e => e.target.style.borderColor = ACCENT}
              onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"}
            />
            <button
              onClick={track}
              disabled={ld}
              style={{ padding: "0 20px", background: `linear-gradient(135deg,#009977,${ACCENT})`, border: "none", borderRadius: 9, color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "var(--cs-font)", whiteSpace: "nowrap" }}
            >
              {ld ? "…" : "Найти"}
            </button>
          </div>
          {err && (
            <div style={{ padding: "9px 12px", background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.15)", borderRadius: 8, color: "#EF4444", fontSize: 12, marginTop: 10 }}>
              {err}
            </div>
          )}
        </div>
      )}

      {status && (() => {
        const ci = KEYS.indexOf(status.status);
        return (
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
              <div>
                <div style={{ color: DIM, fontSize: 9, marginBottom: 3, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Заявка</div>
                <div style={{ fontFamily: "monospace", fontSize: 14, fontWeight: 800, color: TEXT }}>{status.id}</div>
              </div>
              <span style={{ padding: "4px 10px", borderRadius: 20, background: `${STATUS_MAP[status.status]?.color || "#6B7280"}12`, border: `1px solid ${STATUS_MAP[status.status]?.color || "#6B7280"}25`, color: STATUS_MAP[status.status]?.color || "#6B7280", fontSize: 11, fontWeight: 600 }}>
                {STATUS_MAP[status.status]?.label || status.status}
              </span>
            </div>

            {/* Progress steps */}
            <div style={{ marginBottom: 18 }}>
              {KEYS.map((k, i) => {
                const v = STATUS_MAP[k];
                const active = i <= ci;
                const cur = i === ci;
                return (
                  <div key={k} style={{ display: "flex", gap: 10 }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                      <div style={{ width: 24, height: 24, borderRadius: "50%", background: active ? v.color + "20" : "rgba(255,255,255,0.03)", border: `2px solid ${active ? v.color : "rgba(255,255,255,0.07)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, color: active ? v.color : DIM, fontWeight: 700, boxShadow: cur ? `0 0 10px ${v.color}30` : "none" }}>
                        {active ? "✓" : i + 1}
                      </div>
                      {i < KEYS.length - 1 && <div style={{ width: 2, height: 18, background: active ? v.color : "rgba(255,255,255,0.05)" }} />}
                    </div>
                    <div style={{ paddingTop: 3, paddingBottom: i < KEYS.length - 1 ? 16 : 0 }}>
                      <div style={{ fontWeight: cur ? 700 : 400, color: active ? TEXT : DIM, fontSize: 12 }}>{v.label}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Amount summary */}
            <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 9, padding: "12px 14px", border: `1px solid ${BORDER}`, marginBottom: 12 }}>
              {[
                { l: "Отправлено", v: `${status.from?.amount} ${status.from?.ticker}` },
                { l: "Получите",   v: `${status.to?.amount} ${status.to?.ticker}`, c: ACCENT },
              ].map((r, i, a) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: i < a.length - 1 ? 7 : 0 }}>
                  <span style={{ color: DIM }}>{r.l}</span>
                  <span style={{ color: r.c || TEXT, fontWeight: 600 }}>{r.v}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setStatus(null);
                setTid("");
                try { sessionStorage.removeItem("cs_tracking_id"); } catch {}
              }}
              style={{ width: "100%", padding: "10px", background: "rgba(255,255,255,0.05)", border: `1px solid ${BORDER}`, borderRadius: 9, color: TEXT, fontSize: 12, cursor: "pointer", fontFamily: "var(--cs-font)" }}
            >
              Другая заявка
            </button>
          </div>
        );
      })()}
    </div>
  );
}
