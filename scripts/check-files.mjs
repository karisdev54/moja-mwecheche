// Catches the mix-ups that have broken builds: a page holding API code, a route holding page code,
// settings that Cache Components forbids, server-only code reaching the browser, and extra database connections.
// Run it any time with:  npm run check   (it also runs automatically before every build)
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const problems = [];
const add = (file, msg) => problems.push(`  ${file}\n    ${msg}`);

function walk(dir) {
  let out = [];
  let names = [];
  try {
    names = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of names) {
    if (name === "node_modules" || name === ".next" || name.startsWith(".")) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out = out.concat(walk(full));
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

const METHOD = /export\s+(async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b|export\s+const\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/;
const SEGMENT_CONFIG = /export\s+const\s+(runtime|dynamic|revalidate|fetchCache|dynamicParams)\b/;
const OWN_CLIENT_OK = new Set(["lib/supabase.ts", "lib/passwordCheck.ts"]);

for (const dir of ["app", "components", "lib"]) {
  for (const full of walk(path.join(root, dir))) {
    const rel = path.relative(root, full).replaceAll("\\", "/");
    const base = path.basename(full);
    const src = readFileSync(full, "utf8");
    const isClient = /^\s*["']use client["']/.test(src);

    if (rel.startsWith("app/")) {
      if (base === "page.tsx" || base === "layout.tsx") {
        if (!/export\s+default\b/.test(src)) add(rel, "A page or layout must export a default component. Is this API code in the wrong file?");
        if (METHOD.test(src)) add(rel, "This looks like API route code (it exports GET/POST), but it is a page. Put it in a route.ts file.");
      }
      if (base === "route.ts") {
        if (/export\s+default\b/.test(src) || isClient) add(rel, "A route.ts must not export a component or be a client file. This looks like page code.");
        if (!METHOD.test(src)) add(rel, "A route.ts must export GET, POST, and so on. Is this page code in the wrong file?");
      }
      if (/^(page|layout|route)\.tsx?$/.test(base) && SEGMENT_CONFIG.test(src)) {
        add(rel, "Settings such as runtime, dynamic or revalidate are not allowed with Cache Components. Remove that line.");
      }
    }

    if (isClient) {
      if (/supabaseAdmin|SUPABASE_SERVICE_ROLE_KEY|server-only/.test(src)) {
        add(rel, "A browser file uses server-only code or the admin key. That would expose it.");
      }
      if (/\bcreateClient\s*\(/.test(src) && !OWN_CLIENT_OK.has(rel)) {
        add(rel, "This browser file creates its own database connection. Use: import { supabase } from \"@/lib/supabase\"");
      }
    }

    if (/import\s+\w+\s+from\s+["']web-push["']/.test(src)) {
      add(rel, 'web-push has no default export. Use: import * as webpush from "web-push"');
    }
        if (/<(Link|a)\b[^>]*>\s*<Brand\b/.test(src)) {
      add(rel, "Brand already renders a link to the home page. Do not wrap it in another <Link> or <a>.");
    }
  }
}

if (problems.length > 0) {
  console.error(`\nFile check found ${problems.length} problem${problems.length === 1 ? "" : "s"}:\n`);
  console.error(problems.join("\n\n"));
  console.error("\nFix these, then run the command again.\n");
  process.exit(1);
}
console.log("File check passed: every page, route and browser file looks right.");