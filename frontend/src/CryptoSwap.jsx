import { useState, useEffect } from "react";
import { apiGet, fetchLiveNews } from "./api";
import { PAGE, GECKO_IDS, STATIC_NEWS } from "./constants";
import { BG, TEXT, MUTED, ACCENT } from "./theme";

import FontInjector from "./components/ui/FontInjector";
import SpaceBg from "./components/ui/SpaceBg";
import LogoSVG from "./components/ui/LogoSVG";
import Preloader from "./components/ui/Preloader";
import Nav from "./components/layout/Nav";
import Footer from "./components/layout/Footer";
import NewsModal from "./components/modals/NewsModal";
import GuideModal from "./components/modals/GuideModal";

import HomePage from "./pages/HomePage";
import NewsPage from "./pages/NewsPage";
import GuidesPage from "./pages/GuidesPage";
import FAQPage from "./pages/FAQPage";
import SupportPage from "./pages/SupportPage";
import AboutPage from "./pages/AboutPage";
import TermsPage from "./pages/TermsPage";
import AMLPage from "./pages/AMLPage";
import PartnersPage from "./pages/PartnersPage";
import ContactsPage from "./pages/ContactsPage";
import APIPage from "./pages/APIPage";


export default function CryptoSwap() {
  const [currencies,    setCurrencies]    = useState([]);
  const [siteSettings,  setSiteSettings]  = useState({});
  const [reviews,       setReviews]       = useState([]);
  const [faqList,       setFaqList]       = useState([]);
  const [popularPairs,  setPopularPairs]  = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [loadErr,       setLoadErr]       = useState("");
  const [news,          setNews]          = useState([]);
  const [selectedNews,  setSelectedNews]  = useState(null);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [toast,         setToast]         = useState(null);

  const [page, setPage] = useState(() => {
    try { return sessionStorage.getItem("cs_page") || PAGE.HOME; } catch { return PAGE.HOME; }
  });

  const [orderData, setOrderData] = useState(() => {
    try { const s = sessionStorage.getItem("cs_order"); return s ? JSON.parse(s) : null; }
    catch { return null; }
  });

  // ── Load site data ──
  useEffect(() => {
    (async () => {
      try {
        const [cur, settings, rev, faq, pairs] = await Promise.all([
          apiGet("/currencies"),
          apiGet("/settings/public"),
          apiGet("/reviews"),
          apiGet("/faq"),
          apiGet("/popular-pairs"),
        ]);
        setCurrencies(cur);
        setSiteSettings(settings);
        setReviews(rev);
        setFaqList(faq);
        setPopularPairs(pairs);
      } catch {
        setLoadErr("Не удалось подключиться к серверу. Убедитесь, что бэкенд запущен.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ── Live news ──
  useEffect(() => {
    (async () => {
      const ln = await fetchLiveNews();
      setNews(ln?.length ? ln : STATIC_NEWS);
    })();
  }, []);

  // ── Live price updates from CoinGecko (every 60s) ──
  useEffect(() => {
    if (!currencies.length) return;
    const update = async () => {
      const ids = currencies.map(c => GECKO_IDS[c.ticker]).filter(Boolean).join(",");
      if (!ids) return;
      try {
        const r = await fetch(`https://api.coingecko.com/api/v3/coins/markets?ids=${ids}&vs_currency=usd&per_page=100&page=1`);
        if (!r.ok) return;
        const d = await r.json();
        const byId = {};
        d.forEach(c => { byId[c.id] = c; });
        setCurrencies(prev => {
          let changed = false;
          const next = prev.map(c => {
            const gId = GECKO_IDS[c.ticker];
            const coin = gId ? byId[gId] : null;
            if (!coin) return c;
            const newRate = coin.current_price || c.rate_usd;
            const newIcon = coin.image || c.icon_url;
            const rateDiff = Math.abs(newRate - c.rate_usd) / (c.rate_usd || 1);
            if (rateDiff > 0.0001 || newIcon !== c.icon_url) {
              changed = true;
              return { ...c, rate_usd: newRate, icon_url: newIcon };
            }
            return c;
          });
          return changed ? next : prev;
        });
      } catch {}
    };
    update();
    const t = setInterval(update, 60000);
    return () => clearInterval(t);
  }, [currencies.length]); // eslint-disable-line

  // ── Сохранение позиции скролла ──
  useEffect(() => {
    const save = () => { try { sessionStorage.setItem("cs_scroll", window.scrollY); } catch {} };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, []);

  // ── Восстановление скролла ──
  useEffect(() => {
    if (loading) return;
    try {
      const y = parseInt(sessionStorage.getItem("cs_scroll") || "0", 10);
      if (y > 0) setTimeout(() => window.scrollTo({ top: y, behavior: "instant" }), 60);
    } catch {}
  }, [loading]);

  // ── Helpers ──
  const goTo = p => {
    setPage(p);
    try {
      sessionStorage.setItem("cs_page", p);
      sessionStorage.removeItem("cs_scroll");
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveOrder = data => {
    setOrderData(data);
    try { data ? sessionStorage.setItem("cs_order", JSON.stringify(data)) : sessionStorage.removeItem("cs_order"); } catch {}
  };

  const showToast = (msg, type = "success") => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 4200);
  };

  const siteName = siteSettings.site_name || "Coinnswap";

  const bgWrap = { minHeight: "100vh", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Outfit',sans-serif", color: TEXT };

  // ── Connection error ──
  if (loadErr && !loading && !currencies.length) return (
    <div style={bgWrap}>
      <FontInjector /><SpaceBg />
      <div style={{ position: "relative", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(40,80,200,0.2)", borderRadius: 18, padding: 36, maxWidth: 360, textAlign: "center" }}>
        <LogoSVG size={38} />
        <h2 style={{ marginTop: 14, fontSize: 17, fontWeight: 700, marginBottom: 8 }}>Нет подключения</h2>
        <p style={{ color: MUTED, fontSize: 13, marginBottom: 20, lineHeight: 1.65 }}>{loadErr}</p>
        <button onClick={() => window.location.reload()} style={{ padding: "10px 26px", background: ACCENT, border: "none", borderRadius: 9, color: "#000", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "var(--cs-font)" }}>
          Обновить
        </button>
      </div>
    </div>
  );

  // ── Maintenance mode ──
  if (!loading && siteSettings.maintenance_mode === "true") return (
    <div style={bgWrap}>
      <FontInjector /><SpaceBg />
      <div style={{ textAlign: "center", position: "relative", zIndex: 2 }}>
        <LogoSVG size={44} />
        <h2 style={{ marginTop: 18, fontSize: 20, fontWeight: 700 }}>Техническое обслуживание</h2>
        <p style={{ color: MUTED, fontSize: 13, marginTop: 7 }}>Сайт временно недоступен. Попробуйте позже.</p>
      </div>
    </div>
  );

  const commonNavProps = { page, goTo, siteName, siteSettings };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      background: "transparent",
      color: TEXT,
      fontFamily: "'Outfit',-apple-system,sans-serif",
      "--cs-font": "'Outfit',-apple-system,sans-serif",
    }}>
      <FontInjector />
      <SpaceBg />

      {/* Preloader — shown while loading, fades out when done */}
      <Preloader done={!loading} />

      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:#030710}
        @keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.35}}
        @keyframes tickerIn{from{opacity:0;background:rgba(0,212,180,0.08)}to{opacity:1}}
        @keyframes toastSlideIn{from{opacity:0;transform:translateX(90px) scale(0.95)}to{opacity:1;transform:none}}
        @keyframes toastProgress{from{width:100%}to{width:0%}}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-thumb{background:rgba(0,212,180,0.18);border-radius:4px}
        ::-webkit-scrollbar-track{background:transparent}
        input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
        ::selection{background:rgba(0,212,180,0.22)}
      `}</style>

      {/* ── Premium Toast ── */}
      {toast && (
        <div key={toast.id} style={{
          position: "fixed", top: 70, right: 18, zIndex: 9999,
          animation: "toastSlideIn 0.35s cubic-bezier(.34,1.4,.64,1) both",
          maxWidth: 300, minWidth: 220,
        }}>
          <div style={{
            background: "rgba(8,13,28,0.98)",
            border: `1px solid ${toast.type === "success" ? "rgba(0,212,180,0.35)" : "rgba(239,68,68,0.35)"}`,
            borderRadius: 14, overflow: "hidden",
            boxShadow: `0 16px 48px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.04), 0 0 30px ${toast.type === "success" ? "rgba(0,212,180,0.08)" : "rgba(239,68,68,0.08)"}`,
          }}>
            <div style={{ padding: "13px 16px", display: "flex", gap: 10, alignItems: "center" }}>
              {/* Icon */}
              <div style={{
                width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                background: toast.type === "success" ? "rgba(0,212,180,0.12)" : "rgba(239,68,68,0.12)",
                border: `1px solid ${toast.type === "success" ? "rgba(0,212,180,0.25)" : "rgba(239,68,68,0.25)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {toast.type === "success"
                  ? <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 6.5l3 3 6-6" stroke="#00D4B4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  : <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3L3 9" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round"/></svg>
                }
              </div>
              <span style={{ fontSize: 13, color: TEXT, fontWeight: 500, flex: 1, lineHeight: 1.4 }}>{toast.msg}</span>
              <button onClick={() => setToast(null)}
                style={{ background: "none", border: "none", color: MUTED, cursor: "pointer", fontSize: 16, padding: 0, lineHeight: 1, flexShrink: 0, opacity: 0.5, transition: "opacity 0.15s" }}
                onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                onMouseLeave={e => e.currentTarget.style.opacity = "0.5"}>×</button>
            </div>
            {/* Progress bar */}
            <div style={{
              height: 2,
              background: toast.type === "success" ? "rgba(0,212,180,0.15)" : "rgba(239,68,68,0.15)",
            }}>
              <div style={{
                height: "100%",
                background: toast.type === "success" ? "linear-gradient(90deg,#00B386,#00D4B4)" : "#EF4444",
                animation: "toastProgress 4.2s linear both",
                borderRadius: 2,
              }}/>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {selectedNews  && <NewsModal  item={selectedNews}   onClose={() => setSelectedNews(null)} />}
      {selectedGuide && <GuideModal guide={selectedGuide} onClose={() => setSelectedGuide(null)} />}

      {/* Only render app content once loaded */}
      {!loading && (
        <>
          <Nav {...commonNavProps} />

          {/* key={page} resets the animation every page change, flex:1 keeps footer at bottom */}
          <div key={page} style={{ animation: "fadeIn 0.35s ease both", flex: 1, display: "flex", flexDirection: "column" }}>
            {page === PAGE.HOME        && <HomePage currencies={currencies} siteSettings={siteSettings} popularPairs={popularPairs} reviews={reviews} news={news} showToast={showToast} goTo={goTo} onOpenNews={setSelectedNews} onOpenGuide={setSelectedGuide} />}
            {page === PAGE.ABOUT       && <AboutPage siteName={siteName} goTo={goTo} />}
            {page === PAGE.TERMS       && <TermsPage siteName={siteName} />}
            {page === PAGE.AML         && <AMLPage siteSettings={siteSettings} />}
            {page === PAGE.CONTACTS    && <ContactsPage siteSettings={siteSettings} />}
            {page === PAGE.API         && <APIPage />}
            {page === PAGE.PARTNERS    && <PartnersPage goTo={goTo} />}
            {page === PAGE.FAQ_PAGE    && <FAQPage faqList={faqList} goTo={goTo} />}
            {page === PAGE.SUPPORT     && <SupportPage siteSettings={siteSettings} />}
            {page === PAGE.NEWS_PAGE   && <NewsPage news={news} onOpenNews={setSelectedNews} />}
            {page === PAGE.GUIDES_PAGE && <GuidesPage onOpenGuide={setSelectedGuide} />}
          </div>

          <Footer goTo={goTo} siteName={siteName} siteSettings={siteSettings} />
        </>
      )}
    </div>
  );
}
