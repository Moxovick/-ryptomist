import { useRef, useCallback } from "react";

/**
 * Card that tracks mouse position and renders a radial glow following the cursor.
 *
 * Props:
 *   glowColor  – rgba string for the radial gradient (default teal)
 *   radius     – border-radius (default 14)
 *   style      – extra styles on the outer wrapper
 *   onMouseEnter / onMouseLeave / onMouseMove  – forwarded AND combined with internal handlers
 */
export default function GlowCard({
  children,
  style,
  glowColor = "rgba(0,212,180,0.11)",
  radius = 14,
  className,
  onMouseMove: externalMove,
  onMouseLeave: externalLeave,
  onMouseEnter: externalEnter,
  ...rest
}) {
  const cardRef = useRef(null);
  const glowRef = useRef(null);
  const rafRef  = useRef(null);

  const handleMouseMove = useCallback((e) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!cardRef.current || !glowRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      glowRef.current.style.background =
        `radial-gradient(circle at ${x}px ${y}px, ${glowColor}, transparent 68%)`;
      glowRef.current.style.opacity = "1";
    });
    if (externalMove) externalMove(e);
  }, [glowColor, externalMove]);

  const handleMouseLeave = useCallback((e) => {
    if (glowRef.current) glowRef.current.style.opacity = "0";
    if (externalLeave) externalLeave(e);
  }, [externalLeave]);

  const handleMouseEnter = useCallback((e) => {
    if (externalEnter) externalEnter(e);
  }, [externalEnter]);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      className={className}
      style={{ position: "relative", borderRadius: radius, overflow: "hidden", ...style }}
      {...rest}
    >
      {/* Cursor-tracked glow overlay */}
      <div ref={glowRef} style={{
        position: "absolute", inset: 0, zIndex: 0,
        opacity: 0,
        transition: "opacity 0.22s ease",
        pointerEvents: "none",
        borderRadius: radius,
      }}/>
      {/* Content always on top */}
      <div style={{ position: "relative", zIndex: 1, borderRadius: radius }}>
        {children}
      </div>
    </div>
  );
}
