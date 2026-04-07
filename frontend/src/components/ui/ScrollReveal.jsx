import { useEffect, useRef, useState } from "react";

const VARIANTS = {
  fadeUp:    { from: "opacity:0;transform:translateY(28px)",  to: "opacity:1;transform:translateY(0)" },
  fadeDown:  { from: "opacity:0;transform:translateY(-28px)", to: "opacity:1;transform:translateY(0)" },
  fadeIn:    { from: "opacity:0",                              to: "opacity:1" },
  fadeLeft:  { from: "opacity:0;transform:translateX(-28px)", to: "opacity:1;transform:translateX(0)" },
  fadeRight: { from: "opacity:0;transform:translateX(28px)",  to: "opacity:1;transform:translateX(0)" },
  scaleIn:   { from: "opacity:0;transform:scale(0.93)",       to: "opacity:1;transform:scale(1)" },
};

// Parse "key:value;key2:value2" → { key: "value", key2: "value2" } (camelCase keys)
function parseInline(str) {
  const obj = {};
  str.split(";").forEach(part => {
    const idx = part.indexOf(":");
    if (idx < 0) return;
    const k   = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!k || !val) return;
    const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    obj[camel] = val;
  });
  return obj;
}

/**
 * Fade-in reveal on scroll (IntersectionObserver, no JS scroll listener).
 *
 * Props:
 *   variant   – "fadeUp" | "fadeDown" | "fadeIn" | "fadeLeft" | "fadeRight" | "scaleIn"
 *   delay     – ms delay before transition starts (stagger children)
 *   duration  – ms of the CSS transition
 *   threshold – 0–1 fraction of element that must be visible
 *   style     – extra styles on the wrapper div
 */
export default function ScrollReveal({
  children,
  variant   = "fadeUp",
  delay     = 0,
  duration  = 620,
  threshold = 0.1,
  style,
}) {
  const ref     = useRef(null);
  const [vis, setVis] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVis(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: "-30px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  const v      = VARIANTS[variant] || VARIANTS.fadeUp;
  const parsed = parseInline(vis ? v.to : v.from);

  return (
    <div
      ref={ref}
      style={{
        ...parsed,
        transition: `opacity ${duration}ms ease, transform ${duration}ms ease`,
        transitionDelay: `${delay}ms`,
        // will-change only while animating (not yet visible), removed after to free GPU memory
        willChange: vis ? "auto" : "opacity, transform",
        ...style,
      }}
    >
      {children}
    </div>
  );
}
