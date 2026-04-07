import { PAGE } from "../../constants";
import { BORDER, CARD, TEXT, MUTED, DIM, ACCENT } from "../../theme";
import LogoSVG from "../ui/LogoSVG";

const SOCIAL_ICONS = {
  social_telegram: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.248-1.97 9.289c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.108 14.4l-2.95-.924c-.64-.203-.652-.64.136-.953l11.57-4.461c.537-.194 1.006.131.698 1.186z"/></svg>,
  social_instagram: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>,
  social_twitter: <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
  social_reddit: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/></svg>,
  social_youtube: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z"/></svg>,
};

const SOCIAL_HREFS = {
  social_telegram:  v => `https://t.me/${v.replace("@", "")}`,
  social_instagram: v => `https://instagram.com/${v.replace("@", "")}`,
  social_twitter:   v => `https://x.com/${v.replace("@", "")}`,
  social_reddit:    v => `https://reddit.com/r/${v.replace(/\/?r\//, "")}`,
  social_youtube:   v => `https://youtube.com/@${v.replace("@", "")}`,
};

export default function Footer({ goTo, siteName, siteSettings }) {
  const cols = {
    "Сервис": [{ l: "Обмен", p: PAGE.HOME }, { l: "API", p: PAGE.API }, { l: "Партнёры", p: PAGE.PARTNERS }],
    "Инфо":   [{ l: "О нас", p: PAGE.ABOUT }, { l: "Новости", p: PAGE.NEWS_PAGE }, { l: "Гайды", p: PAGE.GUIDES_PAGE }, { l: "Правила", p: PAGE.TERMS }],
    "Помощь": [{ l: "FAQ", p: PAGE.FAQ_PAGE }, { l: "Поддержка", p: PAGE.SUPPORT }, { l: "AML", p: PAGE.AML }, { l: "Контакты", p: PAGE.CONTACTS }],
  };

  const socials = Object.keys(SOCIAL_ICONS)
    .filter(key => siteSettings[key]?.trim())
    .map(key => ({ key, href: SOCIAL_HREFS[key](siteSettings[key]), icon: SOCIAL_ICONS[key] }));

  return (
    <footer style={{ background: "rgba(2,5,16,0.80)", backdropFilter: "blur(8px)", position: "relative" }}>
      {/* Animated shimmer top border */}
      <style>{`
        @keyframes footerShimmer {
          0%   { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        @keyframes footerDivShimmer {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .cs-footer-link {
          display: block; background: none; border: none;
          color: rgba(232,244,240,0.4); font-size: 12px; margin-bottom: 9px;
          cursor: pointer; font-family: var(--cs-font); padding: 0;
          text-align: left; text-decoration: none;
          transition: color 0.18s, transform 0.18s;
        }
        .cs-footer-link:hover { color: #E8F4F0; transform: translateX(3px); }
        .cs-social-btn {
          width: 32px; height: 32px; border-radius: 9px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          display: flex; align-items: center; justify-content: center;
          color: rgba(232,244,240,0.35); text-decoration: none;
          transition: all 0.2s; flex-shrink: 0;
        }
        .cs-social-btn:hover {
          color: #00D4B4;
          border-color: rgba(0,212,180,0.4);
          background: rgba(0,212,180,0.07);
          box-shadow: 0 0 14px rgba(0,212,180,0.15);
          transform: translateY(-2px);
        }
      `}</style>

      {/* Shimmer top line */}
      <div style={{
        height: 1,
        backgroundImage: "linear-gradient(90deg, transparent 0%, rgba(0,212,180,0.25) 25%, rgba(60,130,255,0.35) 50%, rgba(0,212,180,0.25) 75%, transparent 100%)",
        backgroundSize: "200% 100%",
        animation: "footerShimmer 5s linear infinite",
      }}/>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "44px 48px 22px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 36, marginBottom: 36 }}>

          {/* Brand column */}
          <div>
            <div onClick={() => goTo(PAGE.HOME)} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, cursor: "pointer" }}>
              <LogoSVG size={24} />
              <span style={{ fontSize: 14, fontWeight: 800, color: TEXT }}>
                {siteName.replace("swap", "")}<span style={{ color: ACCENT }}>swap</span>
              </span>
            </div>
            <p style={{ color: MUTED, fontSize: 11, lineHeight: 1.8, maxWidth: 200, marginBottom: 12 }}>
              Надёжный сервис обмена криптовалют. Быстро, безопасно, анонимно.
            </p>
            {siteSettings.support_email && (
              <a href={`mailto:${siteSettings.support_email}`}
                style={{ color: MUTED, fontSize: 11, textDecoration: "none", display: "block", marginBottom: 14, transition: "color 0.15s" }}
                onMouseEnter={e => e.currentTarget.style.color = ACCENT}
                onMouseLeave={e => e.currentTarget.style.color = MUTED}>
                {siteSettings.support_email}
              </a>
            )}
            {socials.length > 0 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                {socials.map(s => (
                  <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer" className="cs-social-btn">
                    {s.icon}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Link columns */}
          {Object.entries(cols).map(([col, items]) => (
            <div key={col}>
              <div style={{ fontWeight: 700, fontSize: 9, marginBottom: 14, color: TEXT, letterSpacing: 1.8, textTransform: "uppercase", opacity: 0.5 }}>
                {col}
              </div>
              {items.map(item => item.p === PAGE.AML
                ? <a key={item.l} href="/aml" target="_blank" rel="noopener noreferrer" className="cs-footer-link">{item.l}</a>
                : <button key={item.l} onClick={() => goTo(item.p)} className="cs-footer-link">{item.l}</button>
              )}
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div style={{ paddingTop: 18, display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative" }}>
          {/* Animated divider */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: 1,
            backgroundImage: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 30%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.06) 70%, transparent 100%)",
            backgroundSize: "200% 100%",
            animation: "footerDivShimmer 8s linear infinite",
          }}/>
          <span style={{ fontSize: 11, color: DIM }}>© {new Date().getFullYear()} {siteName}. Все права защищены.</span>
          <div style={{ display: "flex", gap: 14 }}>
            {[{ l: "Правила", p: PAGE.TERMS }, { l: "Контакты", p: PAGE.CONTACTS }].map(item => (
              <button key={item.l} onClick={() => goTo(item.p)}
                style={{ background: "none", border: "none", color: DIM, fontSize: 11, cursor: "pointer", fontFamily: "var(--cs-font)", padding: 0, transition: "color 0.13s" }}
                onMouseEnter={e => e.currentTarget.style.color = TEXT}
                onMouseLeave={e => e.currentTarget.style.color = DIM}
              >{item.l}</button>
            ))}
            <a href="/aml" target="_blank" rel="noopener noreferrer"
              style={{ color: DIM, fontSize: 11, textDecoration: "none", transition: "color 0.13s" }}
              onMouseEnter={e => e.currentTarget.style.color = TEXT}
              onMouseLeave={e => e.currentTarget.style.color = DIM}>AML Политика</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
