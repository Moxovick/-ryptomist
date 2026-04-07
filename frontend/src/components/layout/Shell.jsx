import { ACCENT, TEXT } from "../../theme";

export default function Shell({ title, sub, accent, children }) {
  return (
    <div style={{ paddingTop: 80, flex: 1, display: "flex", flexDirection: "column" }}>
      {/* Header with shimmer line */}
      <div style={{ position: "relative", borderBottom: "1px solid rgba(40,80,200,0.14)", padding: "46px 48px 38px",
        background: "rgba(3,7,20,0.65)", backdropFilter: "blur(4px)" }}>
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 2,
          backgroundImage: `linear-gradient(90deg, transparent 0%, ${accent || ACCENT}50 30%, ${accent || ACCENT}90 50%, ${accent || ACCENT}50 70%, transparent 100%)`,
          backgroundSize: "200% 100%",
          animation: "shellShimmer 4s linear infinite",
        }}/>
        <style>{`@keyframes shellShimmer{0%{background-position:200% center}100%{background-position:-200% center}}`}</style>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ fontSize: 9, color: accent || ACCENT, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", marginBottom: 12, opacity: 0.65 }}>{sub}</div>
          <h1 style={{ fontFamily: "var(--cs-font)", fontSize: 32, fontWeight: 900, letterSpacing: -0.8, color: TEXT, margin: 0 }}>{title}</h1>
        </div>
      </div>
      {/* Content area fills remaining space */}
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "36px 48px 70px", width: "100%", boxSizing: "border-box" }}>{children}</div>
    </div>
  );
}
