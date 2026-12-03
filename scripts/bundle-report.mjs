// Prints the heaviest JavaScript files from the last build. Run:  npm run build   then   npm run report
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const root = path.join(process.cwd(), ".next", "static");
const files = [];
function walk(dir) {
  let names = [];
  try {
    names = readdirSync(dir);
  } catch {
    return;
  }
  for (const n of names) {
    const full = path.join(dir, n);
    if (statSync(full).isDirectory()) walk(full);
    else if (n.endsWith(".js")) {
      const buf = readFileSync(full);
      files.push({ name: path.relative(root, full).replaceAll("\\", "/"), gz: gzipSync(buf).length });
    }
  }
}
walk(root);
if (files.length === 0) {
  console.error("No build found. Run:  npm run build  first.");
  process.exit(1);
}
files.sort((a, b) => b.gz - a.gz);
const kb = (n) => (n / 1024).toFixed(1).padStart(7) + " KB";
console.log("Heaviest JavaScript files (compressed):\n");
files.slice(0, 15).forEach((f) => console.log(kb(f.gz), f.name));
console.log("\nAll files together:", kb(files.reduce((s, f) => s + f.gz, 0)));