import { memo } from "react";

// Deterministic "random" — no re-render flicker
const det = (i, salt, mod) => ((i * salt + 13) % mod);

const STARS = Array.from({ length: 110 }, (_, i) => ({
  x:    det(i, 37, 97),
  y:    det(i, 53, 97),
  size: i % 9 === 0 ? 2.6 : i % 5 === 0 ? 2.0 : i % 3 === 0 ? 1.5 : 1.0,
  op:   0.18 + det(i, 17, 10) * 0.06,
  anim: i % 5 === 0 ? `sbTw${(i % 3) + 1} ${3 + det(i, 7, 5)}s ease-in-out ${det(i, 11, 40) * 0.1}s infinite` : "none",
  blue: i % 7 === 0,
}));

// Floating particles — visible, slow drift, GPU-only (transform only)
const PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const colors = ["rgba(0,212,180,0.9)", "rgba(80,160,255,0.9)", "rgba(160,210,255,0.9)", "rgba(0,200,160,0.9)"];
  return {
    x:     det(i, 61, 97),
    y:     det(i, 43, 95),
    size:  2.5 + det(i, 7, 4),
    op:    0.18 + det(i, 19, 8) * 0.04,
    dur:   24 + det(i, 11, 16),
    delay: det(i, 29, 22),
    anim:  `pFloat${(i % 4) + 1}`,
    color: colors[i % 4],
  };
});

const SpaceBg = memo(function SpaceBg() {
  return (
    <>
      <style>{`
        @keyframes sbTw1{0%,100%{opacity:0.85}50%{opacity:0.08}}
        @keyframes sbTw2{0%,100%{opacity:0.65}40%{opacity:0.05}80%{opacity:0.55}}
        @keyframes sbTw3{0%,100%{opacity:0.45}60%{opacity:0.12}}
        @keyframes sbNb1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(50px,-35px) scale(1.12)}}
        @keyframes sbNb2{0%,100%{transform:translate(0,0) scale(1)}40%{transform:translate(-45px,25px) scale(1.09)}80%{transform:translate(20px,-15px) scale(0.95)}}
        @keyframes sbNb3{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(25px,40px) scale(1.07)}}
        @keyframes pFloat1{0%,100%{transform:translate(0,0)}33%{transform:translate(16px,-10px)}66%{transform:translate(-10px,14px)}}
        @keyframes pFloat2{0%,100%{transform:translate(0,0)}33%{transform:translate(-18px,8px)}66%{transform:translate(12px,-16px)}}
        @keyframes pFloat3{0%,100%{transform:translate(0,0)}50%{transform:translate(10px,18px)}}
        @keyframes pFloat4{0%,100%{transform:translate(0,0)}25%{transform:translate(-14px,-8px)}75%{transform:translate(8px,12px)}}
      `}</style>
      <div style={{
        position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none", overflow: "hidden",
        background: "linear-gradient(175deg, #020610 0%, #04091a 25%, #050c1e 55%, #040a18 80%, #030710 100%)",
      }}>
        {/* Subtle static dot-grid — no animation to save GPU */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: "radial-gradient(circle, rgba(100,140,255,0.22) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          opacity: 0.025,
        }}/>

        {/* Nebula 1 — indigo top-right */}
        <div style={{ position:"absolute", top:"-5%", right:"-8%", width:650, height:600,
          borderRadius:"50%",
          background:"radial-gradient(circle, rgba(50,35,180,0.22) 0%, rgba(25,15,90,0.08) 50%, transparent 70%)",
          filter:"blur(85px)", animation:"sbNb1 28s ease-in-out infinite", willChange:"transform" }} />
        {/* Nebula 2 — blue bottom-left */}
        <div style={{ position:"absolute", bottom:"-10%", left:"-6%", width:700, height:550,
          borderRadius:"50%",
          background:"radial-gradient(circle, rgba(15,50,150,0.2) 0%, rgba(8,25,80,0.07) 50%, transparent 70%)",
          filter:"blur(100px)", animation:"sbNb2 34s ease-in-out infinite", willChange:"transform" }} />
        {/* Nebula 3 — teal center-right */}
        <div style={{ position:"absolute", top:"40%", right:"10%", width:500, height:400,
          borderRadius:"50%",
          background:"radial-gradient(circle, rgba(0,100,140,0.14) 0%, transparent 65%)",
          filter:"blur(90px)", animation:"sbNb3 22s ease-in-out infinite", willChange:"transform" }} />
        {/* Milky way faint band — static, no animation */}
        <div style={{ position:"absolute", top:"20%", left:"-10%", right:"-10%", height:180,
          background:"linear-gradient(90deg, transparent 5%, rgba(40,55,120,0.06) 30%, rgba(30,50,110,0.1) 50%, rgba(40,55,120,0.06) 70%, transparent 95%)",
          filter:"blur(30px)", transform:"rotate(-8deg)" }} />

        {/* Stars — twinkle only */}
        {STARS.map((s, i) => (
          <div key={i} style={{
            position: "absolute",
            left: `${s.x}%`,
            top:  `${s.y}%`,
            width:  s.size,
            height: s.size,
            borderRadius: "50%",
            background: s.blue ? "#a8c4ff" : i % 11 === 0 ? "#ffe8c0" : "#e8f0ff",
            opacity: s.op,
            animation: s.anim,
            boxShadow: s.size > 2 ? `0 0 ${s.size * 3}px rgba(160,200,255,0.55)` : "none",
          }} />
        ))}

        {/* Cross / spike stars */}
        {[{x:8,y:14},{x:73,y:8},{x:91,y:42},{x:18,y:72},{x:55,y:88},{x:83,y:68}].map((p,i) => (
          <div key={i} style={{ position:"absolute", top:`${p.y}%`, left:`${p.x}%`, opacity:0.35 + i*0.05 }}>
            <div style={{ width:1, height:12, background:"#b8d0ff", position:"absolute", top:-6, left:0 }}/>
            <div style={{ width:12, height:1, background:"#b8d0ff", position:"absolute", top:0, left:-6 }}/>
            <div style={{ width:4, height:4, borderRadius:"50%", background:"#e0eaff", position:"absolute", top:-2, left:-2, boxShadow:"0 0 6px rgba(180,210,255,0.9)" }}/>
          </div>
        ))}

        {/* Floating particles — GPU only, transform animations */}
        {PARTICLES.map((p, i) => (
          <div key={`fp${i}`} style={{
            position: "absolute",
            left:  `${p.x}%`,
            top:   `${p.y}%`,
            width:  p.size,
            height: p.size,
            borderRadius: "50%",
            background:   p.color,
            opacity:  p.op,
            animation: `${p.anim} ${p.dur}s ease-in-out ${p.delay}s infinite`,
            willChange: "transform",
            boxShadow: `0 0 ${p.size * 2.5}px ${p.color}`,
          }}/>
        ))}
      </div>
    </>
  );
});

export default SpaceBg;
