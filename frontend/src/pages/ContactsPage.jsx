import { CARD, BORDER, ACCENT, TEXT, GREEN } from "../theme";
import Shell from "../components/layout/Shell";

export default function ContactsPage({ siteSettings }) {
  const contacts = [
    {
      t: "Email",
      v: siteSettings.support_email || "support@coinnswap.com",
      link: `mailto:${siteSettings.support_email || "support@coinnswap.com"}`,
      c: ACCENT,
    },
    {
      t: "Telegram",
      v: siteSettings.support_telegram || "@coinnswap_support",
      link: `https://t.me/${(siteSettings.support_telegram || "coinnswap_support").replace("@", "")}`,
      c: GREEN,
    },
  ];

  return (
    <Shell title="Контакты" sub="Связаться с нами">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {contacts.map((c, i) => (
          <a
            key={i}
            href={c.link}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: "block", padding: "20px 22px", background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, textDecoration: "none", transition: "all 0.18s" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = c.c + "40"}
            onMouseLeave={e => e.currentTarget.style.borderColor = BORDER}
          >
            <div style={{ fontWeight: 700, fontSize: 14, color: TEXT, marginBottom: 5 }}>{c.t}</div>
            <div style={{ fontFamily: "monospace", fontSize: 12, color: c.c }}>{c.v}</div>
          </a>
        ))}
      </div>
    </Shell>
  );
}
