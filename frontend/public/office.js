// Talks to the booking server. If none answers, the same rules run in this browser instead.
import { desk, newKey, Refused } from "./desk.js";
const API = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? "" : document.querySelector('meta[name="booking-server"]').content, SAVED = "coolie:desk";
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
export const memory = { read, write }; export const who = (() => { let k = read("coolie:porter-key"); if (!k) write("coolie:porter-key", (k = newKey())); return k; })();
const here = () => { const rows = read(SAVED, []); return desk({ rows, keep(b, id) { const l = read(SAVED, []).filter((x) => x.id !== id); if (b) l.push(b); write(SAVED, l); } }); };
const ask = async (path, method = "GET", key, body) => {
  let r; try { r = await fetch(API + path, { method, headers: { ...(key && { "x-key": key }), ...(body && { "content-type": "application/json" }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15_000) }); } catch { throw new Refused("The booking server didn’t answer. Check your connection and try again.", 0); }
  const o = await r.json().catch(() => ({})); if (!r.ok) throw new Refused(o.error ?? "Something went wrong. Try again.", r.status, o.field); return o;
};
const hears = new Set(); export const listen = (f) => { hears.add(f); return () => hears.delete(f); }; const ring = () => hears.forEach((f) => f());
const wire = "BroadcastChannel" in window ? new BroadcastChannel("coolie-booking") : null; if (wire) wire.onmessage = ring;
export const office = { mode: "opening" }; // opening, live or here
const local = (f) => { const o = f(here()); wire?.postMessage(1); queueMicrotask(ring); return o; }, E = encodeURIComponent;
const either = (far, near) => async (...a) => { await ready; return office.mode === "live" ? far(...a) : near(...a); };
Object.assign(office, {
  book: either((d) => ask("/api/bookings", "POST", null, d), (d) => local((k) => k.book(d))),
  see: either((id, key) => ask(`/api/bookings/${E(id)}`, "GET", key), (id, key) => here().see(id, key)),
  cancel: either((id, key) => ask(`/api/bookings/${E(id)}`, "DELETE", key), (id, key) => local((k) => k.cancel(id, key))),
  board: either((s) => ask(`/api/bookings?station=${E(s)}`, "GET", who), (s) => here().board(s, who)),
  take: either((id, d) => ask(`/api/bookings/${E(id)}/take`, "POST", who, d), (id, d) => local((k) => k.take(id, who, d))),
  leave: either((id) => ask(`/api/bookings/${E(id)}/take`, "DELETE", who), (id) => local((k) => k.leave(id, who))),
  finish: either((id) => ask(`/api/bookings/${E(id)}/finish`, "POST", who), (id) => local((k) => k.finish(id, who))),
});
const up = async (ms) => { try { return (await (await fetch(`${API}/health`, { signal: AbortSignal.timeout(ms) })).json()).ok === true; } catch { return false; } };
const goLive = () => { office.mode = "live"; const s = new EventSource(`${API}/api/live`); s.onmessage = ring; s.onopen = ring; };
// A sleeping free server needs up to a minute. The page opens on this device after 4 seconds, and
// moves to the server when it wakes, unless something has been booked here by then.
const ready = up(4000).then((ok) => { if (ok) goLive(); else { office.mode = "here"; void (async () => { for (let i = 0; i < 6; i++) { if (await up(20_000)) { if (!read(SAVED, []).length) { goLive(); document.dispatchEvent(new Event("office")); ring(); } return; } await new Promise((r) => setTimeout(r, 5000)); } })(); } document.dispatchEvent(new Event("office")); });
export const sign = (el) => { const say = () => { el.textContent = { opening: "Opening the desk…", live: "The desk is open. Bookings are live.", here: "The booking server isn’t answering, so this is a practice desk. Bookings stay in this browser." }[office.mode]; el.dataset.mode = office.mode; }; say(); document.addEventListener("office", say); };
