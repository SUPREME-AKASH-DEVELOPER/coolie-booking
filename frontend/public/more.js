// Everything below and around the booking form: the station clock, the walk to the road, and both sides of one booking.
import { desk } from "./desk.js"; import { until } from "./station.js";
const $ = (s, el = document) => el.querySelector(s), still = matchMedia("(prefers-reduced-motion: reduce)"), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* The clock hanging from the roof shows the time in India. */
const hands = ["h", "m", "s"].map((k) => $(`#clock .${k}`)), india = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const tick = () => { const [h, m, s] = india.format(new Date()).split(":").map(Number); [h * 30 + m / 2, m * 6 + s / 10, s * 6].forEach((a, i) => hands[i].setAttribute("transform", `rotate(${a} 60 60)`)); };
tick(); setInterval(tick, 1000);

/* The walk. Scrolling moves the platform past and works the two paper puppets. World units: the floor of the coach is 415, the platform 512. */
const walk = $("#walk"), stage = $(".w-stage", walk), view = $(".w-view", walk), part = (n) => $(`.w-${n}`, walk);
const P = Object.fromEntries(["world", "far", "sits", "he", "she", "b1", "b2", "leaf", "tag"].map((n) => [n, part(n)])), says = [...walk.querySelectorAll("li")];
const joints = [P.he, P.she].map((el) => ({ l: $(".leg-l", el), r: $(".leg-r", el), body: $(".torso", el) }));
const span = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, x) => a + (b - a) * x;
const DOOR = 1400, FLOOR = 415, GROUND = 512, FAR = 2600, STEPS = [0.15, 0.32, 0.53, 0.84]; let u = 1, wide = 1440, now = -1, busy = false;
const measure = () => { u = view.clientHeight / 640; wide = view.clientWidth / u; };
const put = (el, x, y, more = "") => { el.style.transform = `translate(${(x * u).toFixed(2)}px,${(y * u).toFixed(2)}px)${more}`; };
const stride = (j, d, tall) => { const p = d / 40, go = Math.min(1, d / 50, (FAR - d) / 50), s = Math.sin(p) * go; j.l.style.transform = `translateY(${(-Math.max(0, s) * 11 * u).toFixed(2)}px) rotate(${(s * 9).toFixed(2)}deg)`; j.r.style.transform = `translateY(${(-Math.max(0, -s) * 11 * u).toFixed(2)}px) rotate(${(s * 9).toFixed(2)}deg)`; const up = -Math.abs(Math.cos(p)) * 5 * go; j.body.style.transform = `translateY(${(up * u).toFixed(2)}px) rotate(${(s * tall).toFixed(2)}deg)`; return { up, s }; };
const hop = (from, to, x) => ({ x: mix(from.x, to.x, soft(x)), y: mix(from.y, to.y, soft(x)) - Math.sin(Math.PI * x) * 120, z: mix(from.z, to.z, soft(x)) });
function pose(t) {
  const d = FAR * mix(span(t, 0.53, 0.87), soft(span(t, 0.53, 0.87)), 0.5), half = wide / 2;
  const cam = clamp(mix(mix(720, 1330, soft(span(t, 0.08, 0.28))), Math.min(4100, 3761 + half), d / FAR), half - 500, 4900 - half);
  P.world.style.transform = `translate3d(${(view.clientWidth / 2 - (cam + 500) * u).toFixed(1)}px,0,0)`; P.far.style.transform = `translate3d(${(-(cam - 700) * 0.22 * u).toFixed(1)}px,0,0)`;
  P.sits.style.transform = `translateX(${(soft(span(t, 0.12, 0.2)) * 190 * u).toFixed(1)}px)`;
  const open = soft(span(t, 0.33, 0.39)); P.leaf.style.transform = `translate(${1350 * u}px,${212 * u}px) perspective(${900 * u}px) rotateY(${(-open * 82).toFixed(1)}deg)`; P.leaf.style.zIndex = open > 0.6 ? 0 : 5;
  const a = stride(joints[0], d, 1.6), b = stride(joints[1], d + 0.0001, -1.8), out = soft(span(t, 0.46, 0.52)), heX = 1236 + d, z = mix(0.7, 0.97, out);
  put(P.he, heX, GROUND, " scale(.98)"); put(P.she, DOOR + d, mix(FLOOR, GROUND, out), ` scale(${z})`); P.tag.classList.toggle("on", t > 0.19 && t < 0.385);
  const seat = [{ x: DOOR, y: FLOOR, z: 0.62 }, { x: DOOR + 3, y: FLOOR - 31, z: 0.62 }], top = [{ x: heX + a.s * 5, y: GROUND - 282 + a.up, z: 1 }, { x: heX + a.s * 8, y: GROUND - 332 + a.up, z: 0.94 }], roof = [{ x: 4176, y: 253, z: 0.94 }, { x: 4178, y: 206, z: 0.88 }];
  [P.b1, P.b2].forEach((el, i) => { const up = span(t, 0.42 - i * 0.03, 0.47 - i * 0.03 + 0.015), off = span(t, 0.93 - i * 0.03, 0.975 - i * 0.03), q = off > 0 ? hop(top[i], roof[i], off) : hop(seat[i], top[i], up); put(el, q.x, q.y, ` scale(${q.z.toFixed(3)}) rotate(${(up > 0 && up < 1 ? Math.sin(up * Math.PI) * (i ? -9 : 9) : a.s * 1.4).toFixed(2)}deg)`); });
  const k = STEPS.filter((x) => t >= x).length; says.forEach((li, i) => li.classList.toggle("on", i === k));
}
const goal = () => { const r = walk.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
const frame = () => { const g = goal(); now = now < 0 ? g : now + (g - now) * 0.16; if (Math.abs(g - now) < 0.0002) now = g; pose(now); const r = walk.getBoundingClientRect(); if (now !== g || (r.top < innerHeight && r.bottom > 0 && busy === "scroll")) { busy = "run"; requestAnimationFrame(frame); } else busy = false; };
const wake = () => { if (!busy) { busy = "run"; requestAnimationFrame(frame); } };
const set = () => { walk.classList.toggle("run", !still.matches); measure(); if (still.matches) pose(0.6); else { now = -1; wake(); } };
addEventListener("resize", set); still.addEventListener("change", set); addEventListener("scroll", () => { if (!still.matches) wake(); }, { passive: true }); set();

/* One booking on the real rules, kept in this page's memory only. */
const both = $("#both"), B = (s) => $(s, both), ramesh = { name: "Ramesh", badge: "47" }; let shop, b, step;
const say = (s, t) => { B(s).textContent = t; };
function show() {
  const mine = shop.see(b.id, b.key), job = shop.board("NDLS", "p47")[0]; both.dataset.step = step;
  say("#b-state", step === 0 ? "Nobody has said yes yet" : step === 1 ? "Ramesh is on the way" : "Carried to the road"); say("#b-badge", mine.team[0]?.badge ?? "?"); say("#b-name", mine.team[0]?.name ?? "Place open"); B("#b-badge").classList.toggle("none", !mine.team.length);
  say("#b-time", job.done ? "Done" : until(job.arrives)); say("#b-coach", `Coach ${job.coach}`); say("#b-load", `Train ${job.train}, ${job.bags} bags`); say("#b-who", job.name ? `Ask for ${job.name}` : "Ask for ………………"); say("#b-go", ["I’ll go", "Bags carried", "Start again"][step]);
}
const start = () => { shop = desk(); b = shop.book({ station: "NDLS", train: "12951", coach: "B2", name: "Asha Rao", bags: 2, porters: 1, minutes: 20 }); step = 0; show(); };
B("#b-go").addEventListener("click", () => { if (step === 0) { shop.take(b.id, "p47", ramesh); step = 1; show(); } else if (step === 1) { shop.finish(b.id, "p47"); step = 2; show(); } else start(); }); start();
