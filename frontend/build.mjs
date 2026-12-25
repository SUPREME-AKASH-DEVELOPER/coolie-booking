import { cpSync, rmSync } from "node:fs";
rmSync("build", { recursive: true, force: true });
cpSync("public", "build", { recursive: true });
console.log("Copied public/ to build/");
