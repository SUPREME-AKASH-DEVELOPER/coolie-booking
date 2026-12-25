import http from "node:http"; import fs from "node:fs/promises"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { desk, Refused, STATIONS } from "./desk.js";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" }, PAGES = fileURLToPath(new URL("../frontend/public/", import.meta.url));

export function createApp({ store = { rows: [], keep() {} }, now = Date.now, perMinute = 30 } = {}) {
  const live = new Set(), tell = (station) => { for (const r of live) r.write(`data: ${station}\n\n`); }, d = desk({ rows: store.rows, now, keep(b, id) { store.keep(b, id); } });
  const seen = new Map(), busy = (ip) => { const t = now(), l = (seen.get(ip) ?? []).filter((x) => t - x < 60_000); if (l.length >= perMinute) return true; l.push(t); seen.set(ip, l); if (seen.size > 5000) seen.clear(); return false; };
  const body = async (q) => { let s = ""; for await (const c of q) { s += c; if (s.length > 4000) throw new Refused("That’s too much text for a booking.", 413); } try { return JSON.parse(s || "{}"); } catch { throw new Refused("That wasn’t readable JSON."); } };
  const server = http.createServer(async (q, r) => {
    const url = new URL(q.url, "http://x"), [, api, , id, act] = url.pathname.split("/"), key = q.headers["x-key"], send = (code, o) => { r.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }); r.end(JSON.stringify(o)); };
    r.setHeader("access-control-allow-origin", "*"); r.setHeader("access-control-allow-headers", "content-type,x-key"); r.setHeader("access-control-allow-methods", "GET,POST,DELETE"); r.setHeader("x-content-type-options", "nosniff");
    try {
      if (q.method === "OPTIONS") { r.writeHead(204); return r.end(); } if (url.pathname === "/health") return send(200, { ok: true });
      if (url.pathname === "/api/live") { r.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", "x-accel-buffering": "no" }); r.write("retry: 3000\n\n"); live.add(r); const beat = setInterval(() => r.write(": still here\n\n"), 25_000); q.on("close", () => { clearInterval(beat); live.delete(r); }); return; }
      if (api === "api" && url.pathname.startsWith("/api/bookings")) {
        if (q.method !== "GET" && busy(String(q.headers["x-forwarded-for"] ?? q.socket.remoteAddress).split(",")[0])) throw new Refused("That’s a lot of changes in one minute. Wait a moment and try again.", 429);
        if (!id && q.method === "GET") { const s = url.searchParams.get("station") ?? ""; if (!Object.hasOwn(STATIONS, s)) throw new Refused("Choose a station.", 400, "station"); return send(200, d.board(s, key)); }
        if (!id && q.method === "POST") { const b = d.book(await body(q)); tell(b.station); return send(201, b); }
        const change = (o, station) => { tell(station ?? o.station); send(200, o); };
        if (id && !act && q.method === "GET") return send(200, d.see(id, key)); if (id && !act && q.method === "DELETE") { const { station } = d.see(id, key); return change(d.cancel(id, key), station); }
        if (act === "take" && q.method === "POST") return change(d.take(id, key, await body(q))); if (act === "take" && q.method === "DELETE") return change(d.leave(id, key)); if (act === "finish" && q.method === "POST") return change(d.finish(id, key));
      }
      if (api === "api") throw new Refused("There’s nothing at this address.", 404);
      if (q.method !== "GET" && q.method !== "HEAD") throw new Refused("That isn’t possible here.", 405);
      const file = path.join(PAGES, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname)); if (!file.startsWith(PAGES)) throw new Refused("There’s nothing at this address.", 404);
      const got = await fs.readFile(file).catch(() => null); if (got) { r.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }); return r.end(got); }
      const lost = await fs.readFile(path.join(PAGES, "404.html")).catch(() => "Not found"); r.writeHead(404, { "content-type": TYPES[".html"] }); r.end(lost);
    } catch (e) { if (r.headersSent) return r.end(); if (!(e instanceof Refused) && !(e instanceof URIError)) console.error(e); send(e.status ?? (e instanceof URIError ? 400 : 500), { error: e instanceof Refused ? e.message : "Something went wrong on our side. Try again.", field: e.field }); }
  });
  server.on("close", () => { for (const r of live) r.end(); }); return server;
}
