#!/usr/bin/env node
// Checks a deployment from the outside, the way an attacker or a new visitor would see it. Changes nothing.
//
//   npm run preflight -- --env .env.production.local --site https://heroes.example.org
//
// Without --site it only checks Supabase.
import { loadEnv, projectRef } from "./_lib.mjs";

const argv = process.argv.slice(2);
const { env } = loadEnv(argv);
const si = argv.indexOf("--site");
const site = si >= 0 ? argv[si + 1]?.replace(/\/$/, "") : null;
let bad = 0;
const row = (ok, name, detail = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "   <- " + detail}`);
};
const warn = (name, detail) => console.log(`WARN  ${name}   <- ${detail}`);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const pub = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const sec = env.SUPABASE_SECRET_KEY;
console.log("Supabase project:", projectRef(url ?? ""), "\n");

// ---- env file ----
row(Boolean(url && pub && sec), "env file has URL, publishable key and secret key");
row(!/^NEXT_PUBLIC_.*SECRET/m.test(Object.keys(env).join("\n")), "no secret is exposed through a NEXT_PUBLIC_ name");
if (pub && sec) row(pub !== sec, "publishable and secret keys are different");
if (sec && !sec.startsWith("sb_secret_")) warn("secret key is not an sb_secret_ key", "legacy service_role keys still work but cannot be rotated on their own");

// ---- Supabase from the outside ----
const headers = { apikey: pub ?? "", Authorization: "Bearer " + (pub ?? "") };
const s = await fetch(url + "/auth/v1/settings", { headers }).then((r) => r.json()).catch(() => null);
if (s) {
  row(s.disable_signup === true, "public sign-up is switched off (accounts are only created by the app)", "turn off Authentication > Sign In / Providers > Allow new users to sign up");
  row(s.external?.anonymous_users !== true && s.external?.anonymous !== true, "anonymous sign-ins are off");
} else row(false, "could read Supabase auth settings", "check the URL and publishable key");

for (const t of ["parents", "children", "tasks", "payments", "admins", "child_overview"]) {
  const r = await fetch(`${url}/rest/v1/${t}?select=*&limit=1`, { headers });
  const body = await r.text();
  const leaked = r.ok && body.trim() !== "[]";
  row(!leaked, `anon key cannot read ${t}`, `HTTP ${r.status}, returned data`);
}

// ---- the deployed site ----
if (site) {
  console.log("\nSite:", site, "\n");
  const home = await fetch(site + "/", { redirect: "manual" });
  row(home.status === 200, "home page loads", "HTTP " + home.status);
  row(site.startsWith("https://"), "site is served over https", "use https");
  row((home.headers.get("x-content-type-options") ?? "") === "nosniff", "x-content-type-options: nosniff header");
  row(Boolean(home.headers.get("x-frame-options") || home.headers.get("content-security-policy")), "clickjacking protection header");
  row(!home.headers.get("x-powered-by"), "x-powered-by header is hidden");
  for (const p of ["/tracker", "/admin", "/admin/payments", "/admin/export"]) {
    const r = await fetch(site + p, { redirect: "manual" });
    const to = r.headers.get("location") ?? "";
    row(r.status >= 300 && r.status < 400 && /\/(admin\/)?login/.test(to), `signed-out visitor is sent to login from ${p}`, `HTTP ${r.status} ${to}`);
  }
  for (const p of ["/login", "/register", "/admin/login"]) {
    const r = await fetch(site + p, { redirect: "manual" });
    row(r.status === 200, `${p} loads`, "HTTP " + r.status);
  }
}
console.log(bad ? `\n${bad} check(s) failed.` : "\nAll checks passed.");
process.exit(bad ? 1 : 0);
