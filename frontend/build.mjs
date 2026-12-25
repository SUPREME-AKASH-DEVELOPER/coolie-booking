import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
// The address search engines and shared links should use. Vercel tells the build which one it is.
const HOME = "https://coolie-booking-service.onrender.com", site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : HOME;
rmSync("build", { recursive: true, force: true });
cpSync("public", "build", { recursive: true });
for (const f of readdirSync("build").filter((n) => /\.(html|txt)$/.test(n))) writeFileSync(`build/${f}`, readFileSync(`build/${f}`, "utf8").replaceAll(HOME, site));
console.log(`Copied public/ to build/ for ${site}`);
