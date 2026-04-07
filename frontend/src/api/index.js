export const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:3001";

// Safe JSON parser — won't throw if server returns HTML error page
async function safeJson(r) {
  const ct = r.headers.get("content-type") || "";
  if (ct.includes("application/json")) return r.json();
  return { error: `Ошибка сервера (${r.status})` };
}

export async function apiGet(path) {
  try {
    const r = await fetch(`${API_BASE}/api${path}`);
    const d = await safeJson(r);
    if (!r.ok) throw new Error(d.error || `Ошибка ${r.status}`);
    return d;
  } catch (e) {
    if (e.message.includes("Failed to fetch") || e.message.includes("NetworkError")) {
      throw new Error("Нет соединения с сервером");
    }
    throw e;
  }
}

export async function apiPost(path, body) {
  try {
    const r = await fetch(`${API_BASE}/api${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await safeJson(r);
    if (!r.ok) throw new Error(d.error || `Ошибка ${r.status}`);
    return d;
  } catch (e) {
    if (e.message.includes("Failed to fetch") || e.message.includes("NetworkError")) {
      throw new Error("Нет соединения с сервером");
    }
    throw e;
  }
}

export function timeAgo(ts) {
  const ms = typeof ts === "number" && ts < 1e12 ? ts * 1000 : ts;
  const d = Date.now() - ms;
  const m = Math.floor(d / 60000), h = Math.floor(d / 3600000), days = Math.floor(d / 86400000);
  if (m < 1)  return "только что";
  if (m < 60) return `${m} мин. назад`;
  if (h < 24) return `${h} ч. назад`;
  if (days < 7) return `${days} дн. назад`;
  return `${Math.floor(days / 7)} нед. назад`;
}

export async function fetchLiveNews() {
  try {
    const r = await fetch("https://min-api.cryptocompare.com/data/v2/news/?lang=EN&sortOrder=popular");
    if (!r.ok) return null;
    const d = await r.json();
    if (!d.Data) return null;
    return d.Data.slice(0, 8).map(n => ({
      id: n.id,
      title: n.title,
      summary: (n.body || "").replace(/<[^>]+>/g, "").slice(0, 220) + "…",
      body: (n.body || "").replace(/<[^>]+>/g, ""),
      image_url: n.imageurl,
      source_url: n.url,
      source: n.source_info?.name || n.source || "CryptoPulse",
      date_label: timeAgo(n.published_on),
      category: (s =>
        s.includes("bitcoin") || s.includes("btc") ? "news" :
        s.includes("eth") || s.includes("defi") ? "analytics" : "update"
      )((n.categories || "").toLowerCase()),
    }));
  } catch {
    return null;
  }
}
