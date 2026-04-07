import { useEffect } from "react";

export default function FontInjector() {
  useEffect(() => {
    if (document.getElementById("csf")) return;
    const l = document.createElement("link");
    l.id = "csf";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap";
    document.head.appendChild(l);
  }, []);
  return null;
}
