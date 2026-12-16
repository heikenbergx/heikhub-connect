// Shared helpers for the HeikHub Connect pages
const LU = {
  qs(name) { return new URLSearchParams(location.search).get(name); },
  async config() {
    const r = await fetch("/api/config");
    const c = await r.json();
    document.querySelectorAll("[data-appname]").forEach(el => el.textContent = c.appName);
    document.title = document.title.replace("HeikHub Connect", c.appName);
    return c;
  },
  async api(path, opts) {
    const r = await fetch(path, opts);
    let data = {};
    try { data = await r.json(); } catch {}
    if (!r.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  },
  post(path, body) {
    return LU.api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  },
  msg(el, text, kind) {
    el.textContent = text || "";
    el.className = "msg " + (text ? "show " + (kind || "info") : "");
  },
  async copy(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
    if (btn) { const o = btn.textContent; btn.textContent = "Copied!"; setTimeout(() => btn.textContent = o, 1400); }
  },
  store: {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  },
  parseState(meta) {
    try { return JSON.parse(meta || "{}"); } catch { return {}; }
  },
  base() { return location.origin; }
};
