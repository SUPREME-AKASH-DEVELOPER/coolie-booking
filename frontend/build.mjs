import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
// The address search engines and shared links should use. Vercel tells the build which one it is.
const HOME = "https://coolie-booking-service.onrender.com", name = process.env.VERCEL_PROJECT_PRODUCTION_URL, site = name ? `https://${name}` : HOME;
rmSync("build", { recursive: true, force: true });
cpSync("public", "build", { recursive: true });
for (const f of readdirSync("build").filter((n) => /\.(html|txt)$/.test(n))) {
  // The booking server stays on Render, so the line that names it is left alone.
  const lines = readFileSync(`build/${f}`, "utf8").split("\n").map((l) => (l.includes('name="booking-server"') ? l : l.replaceAll(HOME, site)));
  writeFileSync(`build/${f}`, lines.join("\n"));
}
console.log(`Copied public/ to build/ for ${site}`);
