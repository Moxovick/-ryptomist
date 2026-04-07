import { CARD, BORDER, ACCENT, TEXT, GREEN } from "../theme";
import Shell from "../components/layout/Shell";

export default function SupportPage({ siteSettings }) {
  const channels = [
    {
      t: "Telegram",
      note: "До 15 мин",
      link: `https://t.me/${(siteSettings.support_telegram || "coinnswap_support").replace("@", "")}`,
      btn: "Открыть Telegram",
      c: GREEN,
    },
    {
      t: "Email",
      note: "До 1–4 часов",
      link: `mailto:${siteSettings.support_email || "support@coinnswap.com"}`,
      btn: "Написать Email",
      c: ACCENT,
    },
  ];

  return (
    <Shell title="Поддержка" sub="Помощь">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {channels.map((c, i) => (
          <div key={i} style={{ padding: "20px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: TEXT, marginBottom: 3 }}>{c.t}</div>
            <div style={{ fontSize: 11, color: "rgba(232,244,240,0.4)", marginBottom: 14 }}>{c.note}</div>
            <a
              href={c.link}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "block", textAlign: "center", padding: "10px", background: `linear-gradient(135deg,#009977,${ACCENT})`, border: "none", borderRadius: 8, color: "#000", fontSize: 12, fontWeight: 700, textDecoration: "none" }}
            >
              {c.btn}
            </a>
          </div>
        ))}
      </div>
    </Shell>
  );
}
