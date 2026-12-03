// Copies every uploaded file (ID documents, vehicle documents, profile pictures) to your computer.
// Run:  node --env-file=.env.local scripts/backup-storage.mjs
import { createClient } from "@supabase/supabase-js";
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

// Outside the project folder, so it can never be committed to GitHub by accident
const out = process.env.BACKUP_DIR || path.join(process.cwd(), "..", "keyandgo-backups");
const root = path.join(out, "storage");
const sb = createClient(url, key, { auth: { persistSession: false } });
const BUCKETS = ["driver-docs", "avatars"];

async function* walk(bucket, prefix = "") {
  let offset = 0;
  for (;;) {
    const { data, error } = await sb.storage.from(bucket).list(prefix, {
      limit: 100,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw new Error(`${bucket}/${prefix}: ${error.message}`);
    if (!data || data.length === 0) return;
    for (const item of data) {
      const p = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) yield* walk(bucket, p); // a folder
      else yield { path: p, size: item.metadata?.size ?? 0 };
    }
    if (data.length < 100) return;
    offset += 100;
  }
}

let copied = 0;
let skipped = 0;
let failed = 0;

for (const bucket of BUCKETS) {
  for await (const f of walk(bucket)) {
    const dest = path.join(root, bucket, f.path);
    try {
      const have = await stat(dest).catch(() => null);
      if (have && have.size === f.size) {
        skipped += 1;
        continue;
      }
      const { data, error } = await sb.storage.from(bucket).download(f.path);
      if (error || !data) throw new Error(error?.message ?? "empty download");
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, Buffer.from(await data.arrayBuffer()));
      copied += 1;
    } catch (e) {
      failed += 1;
      console.error(`FAILED ${bucket}/${f.path}: ${e.message}`);
    }
  }
}

console.log(`Files copied: ${copied}, already up to date: ${skipped}, failed: ${failed}`);
console.log(`Saved in: ${root}`);
if (failed > 0) process.exit(2);