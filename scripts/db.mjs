#!/usr/bin/env node
// Wraps the Supabase CLI so every database command is aimed at an explicit environment file.
//
//   npm run db:status                          which migrations are applied where
//   npm run db:push -- --dry-run               show what WOULD run, change nothing
//   npm run db:push                            apply pending migrations
//   npm run db:baseline                        mark 20261202000000_init as already applied (existing DB only)
//
// Add  --env .env.production.local  to aim at production. Uses DATABASE_URL from that file.
import { spawnSync } from "node:child_process";
import { loadEnv, positional, confirmTarget } from "./_lib.mjs";

const argv = process.argv.slice(2);
const [cmd] = positional(argv);
const BASELINE = "20261202000000";

if (!["status", "push", "baseline"].includes(cmd)) {
  console.log("Usage: node scripts/db.mjs <status|push|baseline> [--dry-run] [--env file] [--yes]");
  process.exit(1);
}

const { env, file } = loadEnv(argv);
const dbUrl = env.DATABASE_URL;
const apiUrl = env.NEXT_PUBLIC_SUPABASE_URL;
if (!dbUrl || !apiUrl) {
  console.error(`${file} needs DATABASE_URL and NEXT_PUBLIC_SUPABASE_URL.`);
  process.exit(1);
}
if (/db\.[a-z0-9]+\.supabase\.co/.test(dbUrl)) {
  console.log("Note: db.<ref>.supabase.co is IPv6 only. If this hangs, use the Session pooler string (host ends in pooler.supabase.com, port 5432).");
}

function supabase(args) {
  // supabase.cmd on Windows needs a shell. Arguments are quoted by us.
  const q = (s) => '"' + String(s).replace(/"/g, '\\"') + '"';
  const r = spawnSync("supabase", args.map(q), { stdio: "inherit", shell: true });
  return r.status ?? 1;
}

const writes = cmd !== "status" && !argv.includes("--dry-run");
if (writes) await confirmTarget(argv, apiUrl, cmd === "push" ? "Apply pending migrations" : "Mark the baseline as applied");
else console.log(`\nTarget project: ${apiUrl}`);

let code;
if (cmd === "status") code = supabase(["migration", "list", "--db-url", dbUrl]);
else if (cmd === "push") code = supabase(["db", "push", "--db-url", dbUrl, ...(argv.includes("--dry-run") ? ["--dry-run"] : [])]);
else code = supabase(["migration", "repair", "--db-url", dbUrl, "--status", "applied", BASELINE]);
process.exit(code);
