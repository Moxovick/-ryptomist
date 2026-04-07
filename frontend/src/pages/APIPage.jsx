import { CARD, BORDER, ACCENT, TEXT, MUTED, GREEN } from "../theme";
import Shell from "../components/layout/Shell";

const ENDPOINTS = [
  { m: "GET",  p: "/currencies",    d: "Список активных валют с сетями" },
  { m: "GET",  p: "/rates",         d: "Текущие курсы всех валют" },
  { m: "GET",  p: "/popular-pairs", d: "Популярные торговые пары" },
  { m: "POST", p: "/orders",        d: "Создать заявку на обмен" },
  { m: "GET",  p: "/orders/:id",    d: "Статус заявки по ID" },
  { m: "GET",  p: "/settings/public", d: "Публичные настройки сайта" },
];

export default function APIPage() {
  return (
    <Shell title="API для разработчиков" sub="Интеграция">
      <p style={{ color: MUTED, fontSize: 13, lineHeight: 1.75, marginBottom: 24 }}>
        Базовый URL: <code style={{ background: "rgba(0,212,180,0.08)", padding: "2px 7px", borderRadius: 4, color: ACCENT, fontFamily: "monospace", fontSize: 12 }}>
          {process.env.REACT_APP_API_URL || "http://localhost:3001"}/api
        </code>
      </p>
      {ENDPOINTS.map((e, i) => (
        <div key={i} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10, marginBottom: 8, overflow: "hidden" }}>
          <div style={{ padding: "10px 14px", borderBottom: `1px solid ${BORDER}`, display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ padding: "2px 7px", borderRadius: 4, background: e.m === "GET" ? "rgba(34,197,94,0.12)" : "rgba(0,212,180,0.12)", color: e.m === "GET" ? GREEN : ACCENT, fontSize: 9, fontWeight: 800, fontFamily: "monospace" }}>
              {e.m}
            </span>
            <code style={{ color: TEXT, fontSize: 12, fontFamily: "monospace" }}>{e.p}</code>
          </div>
          <div style={{ padding: "8px 14px" }}>
            <p style={{ color: MUTED, fontSize: 12, margin: 0 }}>{e.d}</p>
          </div>
        </div>
      ))}
    </Shell>
  );
}
