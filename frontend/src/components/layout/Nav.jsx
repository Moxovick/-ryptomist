import { useState, useEffect } from "react";
import { PAGE } from "../../constants";
import { TEXT, MUTED, ACCENT, GREEN } from "../../theme";
import LogoSVG from "../ui/LogoSVG";

export default function Nav({ page, goTo, siteName, siteSettings }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const tg = siteSettings.support_telegram
    ? `https://t.me/${(siteSettings.support_telegram || "").replace("@", "")}`
    : null;

  const navItems = [
    { l: "Обмен",   p: PAGE.HOME },
    { l: "Новости", p: PAGE.NEWS_PAGE },
    { l: "Гайды",   p: PAGE.GUIDES_PAGE },
    { l: "FAQ",     p: PAGE.FAQ_PAGE },
  ];

  return (
    <>
      <style>{`
        @keyframes navLineSlide {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
        .cs-nav-link {
          position: relative;
          background: none;
          border: none;
          cursor: pointer;
          font-family: var(--cs-font);
          padding: 8px 13px 7px;
          border-radius: 8px;
          transition: color 0.15s, background 0.15s;
        }
        .cs-nav-link:hover { color: #E8F4F0 !important; background: rgba(255,255,255,0.04); }
        .cs-nav-link.active { color: #E8F4F0 !important; }
        .cs-nav-link.active::after {
          content: '';
          position: absolute;
          bottom: -1px; left: 13px; right: 13px;
          height: 2px;
          background: linear-gradient(90deg, transparent, #00D4B4, transparent);
          border-radius: 2px;
          box-shadow: 0 0 8px rgba(0,212,180,0.6);
          animation: navLineSlide 0.25s ease both;
        }
        .cs-support-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 7px 14px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.07);
          background: rgba(255,255,255,0.03);
          color: rgba(232,244,240,0.45);
          font-size: 13px; font-weight: 500;
          cursor: pointer; text-decoration: none;
          font-family: var(--cs-font);
          transition: all 0.2s;
        }
        .cs-support-btn:hover {
          color: #E8F4F0;
          border-color: rgba(0,212,180,0.3);
          background: rgba(0,212,180,0.06);
          box-shadow: 0 0 16px rgba(0,212,180,0.08);
        }
      `}</style>
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 300, height: 60,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 48px",
        background: scrolled ? "rgba(2,4,14,0.97)" : "rgba(3,6,18,0.88)",
        backdropFilter: `blur(${scrolled ? 40 : 24}px)`,
        borderBottom: `1px solid rgba(40,80,200,${scrolled ? 0.22 : 0.14})`,
        boxShadow: scrolled ? "0 4px 32px rgba(0,0,0,0.35), 0 1px 0 rgba(0,212,180,0.05)" : "none",
        transition: "background 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease, backdrop-filter 0.3s ease",
      }}>
        {/* Logo */}
        <div
          onClick={() => goTo(PAGE.HOME)}
          style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer" }}
          title="На главную"
        >
          <div style={{ transition: "filter 0.2s", filter: "none" }}
            onMouseEnter={e => e.currentTarget.style.filter = "drop-shadow(0 0 8px rgba(0,212,180,0.5))"}
            onMouseLeave={e => e.currentTarget.style.filter = "none"}>
            <LogoSVG size={26} />
          </div>
          <span style={{ fontFamily: "var(--cs-font)", fontSize: 15, fontWeight: 800, color: TEXT, letterSpacing: -0.4 }}>
            {siteName.replace("swap", "")}<span style={{ color: ACCENT }}>swap</span>
          </span>
        </div>

        {/* Nav links */}
        <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
          {navItems.map(item => {
            const active = page === item.p;
            return (
              <button
                key={item.p}
                onClick={() => goTo(item.p)}
                className={`cs-nav-link${active ? " active" : ""}`}
                style={{
                  fontSize: 13,
                  fontWeight: active ? 600 : 400,
                  color: active ? TEXT : MUTED,
                  letterSpacing: 0.1,
                }}
              >
                {item.l}
              </button>
            );
          })}
        </div>

        {/* Support button */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {tg ? (
            <a href={tg} target="_blank" rel="noopener noreferrer" className="cs-support-btn">
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: GREEN, boxShadow: `0 0 7px ${GREEN}`, flexShrink: 0, animation: "pulse 2s infinite" }}/>
              Поддержка
            </a>
          ) : (
            <button onClick={() => goTo(PAGE.SUPPORT)} className="cs-support-btn">
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: GREEN, boxShadow: `0 0 7px ${GREEN}`, flexShrink: 0, animation: "pulse 2s infinite" }}/>
              Поддержка
            </button>
          )}
        </div>
      </nav>
    </>
  );
}
