import { useEffect, useState } from "react";
import LogoSVG from "./LogoSVG";
import { ACCENT } from "../../theme";

export default function Preloader({ done }) {
  const [fading, setFading] = useState(false);
  const [hidden,  setHidden]  = useState(false);

  useEffect(() => {
    if (!done) return;
    setFading(true);
    const t = setTimeout(() => setHidden(true), 550);
    return () => clearTimeout(t);
  }, [done]);

  if (hidden) return null;

  return (
    <>
      <style>{`
        @keyframes plSpin   { to { transform: rotate(360deg); } }
        @keyframes plPulse  { 0%,100%{opacity:.5;transform:scale(.95)} 50%{opacity:1;transform:scale(1)} }
        @keyframes plDot1   { 0%,100%{opacity:.15} 25%{opacity:1} }
        @keyframes plDot2   { 0%,100%{opacity:.15} 50%{opacity:1} }
        @keyframes plDot3   { 0%,100%{opacity:.15} 75%{opacity:1} }
        @keyframes plGlow   { 0%,100%{transform:scale(1);opacity:.06} 50%{transform:scale(1.18);opacity:.13} }
      `}</style>
      <div style={{
        position: "fixed", inset: 0, zIndex: 99999,
        background: "#07090F",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20,
        opacity: fading ? 0 : 1,
        transition: "opacity 0.55s ease",
        pointerEvents: fading ? "none" : "all",
      }}>
        {/* ambient glow */}
        <div style={{
          position: "absolute", width: 340, height: 340, borderRadius: "50%",
          background: `radial-gradient(circle, rgba(0,212,180,1) 0%, transparent 70%)`,
          animation: "plGlow 3s ease-in-out infinite",
          filter: "blur(60px)",
        }}/>

        {/* logo */}
        <div style={{ animation: "plPulse 2.4s ease-in-out infinite", position: "relative", zIndex: 1 }}>
          <LogoSVG size={56} />
        </div>

        {/* spinner ring */}
        <div style={{ position: "relative", width: 52, height: 52, zIndex: 1 }}>
          <svg width="52" height="52" style={{ position: "absolute", inset: 0, animation: "plSpin 1s linear infinite" }}>
            <circle cx="26" cy="26" r="22" fill="none" stroke="rgba(0,212,180,0.12)" strokeWidth="2.5"/>
            <circle cx="26" cy="26" r="22" fill="none" stroke={ACCENT} strokeWidth="2.5"
              strokeDasharray="28 110" strokeLinecap="round"/>
          </svg>
        </div>

        {/* dots */}
        <div style={{ display: "flex", gap: 6, zIndex: 1 }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{
              width: 5, height: 5, borderRadius: "50%", background: ACCENT,
              animation: `plDot${i} 1.3s ease-in-out infinite`,
            }}/>
          ))}
        </div>
      </div>
    </>
  );
}
