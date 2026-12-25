// The booking desk: every rule about bookings lives here. The server uses it, and so does the page
// when no server answers, so both behave the same. frontend/public/desk.js is a copy of this file.
export const STATIONS = { NDLS: "New Delhi", NZM: "Hazrat Nizamuddin", DLI: "Old Delhi", CSMT: "Mumbai CSMT", MMCT: "Mumbai Central", BDTS: "Bandra Terminus", LTT: "Lokmanya Tilak Terminus", PUNE: "Pune", ADI: "Ahmedabad", BRC: "Vadodara", ST: "Surat", JP: "Jaipur", JU: "Jodhpur", UDZ: "Udaipur City", LKO: "Lucknow Charbagh", CNB: "Kanpur Central", PRYJ: "Prayagraj", BSB: "Varanasi", PNBE: "Patna", HWH: "Howrah", SDAH: "Sealdah", BBS: "Bhubaneswar", PURI: "Puri", RNC: "Ranchi", NGP: "Nagpur", BPL: "Bhopal", INDB: "Indore", GWL: "Gwalior", JBP: "Jabalpur", CDG: "Chandigarh", ASR: "Amritsar", LDH: "Ludhiana", JAT: "Jammu Tawi", DDN: "Dehradun", HW: "Haridwar", GHY: "Guwahati", SC: "Secunderabad", HYB: "Hyderabad", BZA: "Vijayawada", VSKP: "Visakhapatnam", MAS: "Chennai Central", MS: "Chennai Egmore", SBC: "KSR Bengaluru", YPR: "Yesvantpur", MYS: "Mysuru", CBE: "Coimbatore", MDU: "Madurai", TVC: "Thiruvananthapuram Central", ERS: "Ernakulam Junction", MAO: "Madgaon" };
export const MOST = { bags: 12, porters: 6, minutes: 720 }, LINGER = 30 * 60_000;
export const suggest = (bags) => Math.min(MOST.porters, Math.max(1, Math.ceil(bags / 2)));

export class Refused extends Error { constructor(message, status = 400, field) { super(message); this.status = status; this.field = field; } }
const words = (v, max) => String(v ?? "").replace(/[\p{C}<>]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, max);
const whole = (v, lo, hi) => { const n = Number(v); return v !== "" && v != null && Number.isInteger(n) && n >= lo && n <= hi ? n : null; };
const AZ = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", random = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)));
export const newKey = () => random(16).map((b) => b.toString(16).padStart(2, "0")).join("");

export function read(d) {
  const no = (field, m) => { throw new Refused(m, 400, field); }, station = String(d?.station ?? "").toUpperCase(); if (!Object.hasOwn(STATIONS, station)) no("station", "Choose your station.");
  const train = String(d.train ?? "").replace(/\s/g, ""); if (!/^\d{5}$/.test(train)) no("train", "A train number has 5 digits. It’s on your ticket.");
  const coach = String(d.coach ?? "").replace(/\s/g, "").toUpperCase(); if (!/^[A-Z]{1,3}\d{0,2}$/.test(coach)) no("coach", "Write the coach the way your ticket does, like S5 or B2.");
  const name = words(d.name, 40); if (!name) no("name", "Add your name, so the porter can ask for you.");
  const minutes = whole(d.minutes, 5, MOST.minutes); if (!minutes) no("minutes", "Porters need at least 5 minutes, and you can book up to 12 hours ahead.");
  const bags = whole(d.bags, 1, MOST.bags); if (!bags) no("bags", `Choose between 1 and ${MOST.bags} bags.`); const porters = whole(d.porters, 1, MOST.porters); if (!porters) no("porters", `Choose between 1 and ${MOST.porters} porters.`);
  return { station, train, coach, name, minutes, bags, porters };
}

/** rows: saved bookings. keep(booking | null, id) is told about every change so it can be saved. */
export function desk({ rows = [], keep = () => {}, now = Date.now } = {}) {
  const all = new Map(rows.filter((b) => b?.id && b.key && Array.isArray(b.team)).map((b) => [b.id, b]));
  const sweep = () => { for (const b of all.values()) if (b.arrives + LINGER < now()) { all.delete(b.id); keep(null, b.id); } };
  const find = (id) => { sweep(); const b = all.get(String(id ?? "").toUpperCase()); if (!b) throw new Refused("This booking is no longer here. They’re removed half an hour after the train arrives.", 404); return b; };
  const mine = (id, key) => { const b = find(id); if (!key || key !== b.key) throw new Refused("Only the person who made this booking can open it.", 403); return b; };
  const save = (b) => { all.set(b.id, b); keep(b, b.id); };
  // What every porter may see: no passenger name, and no porter names.
  const open = (b) => ({ id: b.id, station: b.station, train: b.train, coach: b.coach, arrives: b.arrives, bags: b.bags, porters: b.porters, taken: b.team.length, done: !!b.done });
  const full = (b) => ({ ...open(b), name: b.name, minutes: b.minutes, team: b.team.map(({ name, badge }) => ({ name, badge })) });
  return {
    book(d) { sweep(); const r = read(d); let id; do id = random(5).map((n) => AZ[n % AZ.length]).join(""); while (all.has(id)); const b = { id, key: newKey(), ...r, arrives: now() + r.minutes * 60_000, team: [], done: false }; save(b); return { ...full(b), key: b.key }; },
    see: (id, key) => full(mine(id, key)),
    cancel(id, key) { const b = mine(id, key); all.delete(b.id); keep(null, b.id); return { cancelled: b.id }; },
    board(station, who) { sweep(); return [...all.values()].filter((b) => b.station === station && (!b.done || b.team.some((p) => p.who === who))).filter((b) => b.team.length < b.porters || b.team.some((p) => p.who === who)).sort((a, b) => a.arrives - b.arrives).map((b) => (who && b.team.some((p) => p.who === who) ? { ...full(b), mine: true } : open(b))); },
    take(id, who, d) {
      const b = find(id), name = words(d?.name, 40), badge = words(d?.badge, 8).toUpperCase(); if (!who) throw new Refused("Sign on first.", 403); if (!name) throw new Refused("Add your name, so the passenger knows who’s coming.", 400, "name"); if (!/^[A-Z0-9-]{1,8}$/.test(badge)) throw new Refused("Add the number on your badge.", 400, "badge");
      if (!b.team.some((p) => p.who === who)) { if (b.done || b.team.length >= b.porters) throw new Refused("Another porter just took this one.", 409); save({ ...b, team: [...b.team, { who, name, badge }] }); }
      return { ...full(all.get(b.id)), mine: true };
    },
    leave(id, who) { const b = find(id); if (b.done) throw new Refused("This job is already finished.", 409); save({ ...b, team: b.team.filter((p) => p.who !== who) }); return open(all.get(b.id)); },
    finish(id, who) { const b = find(id); if (!b.team.some((p) => p.who === who)) throw new Refused("Only a porter on this job can finish it.", 403); save({ ...b, done: true }); return { ...full(all.get(b.id)), mine: true }; },
  };
}
