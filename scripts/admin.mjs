#!/usr/bin/env node
// Manage Superheroes admins.
//
//   npm run admin -- create  someone@example.com          (asks for a password, or --generate)
//   npm run admin -- promote someone@example.com          (existing Supabase user -> admin)
//   npm run admin -- passwd  someone@example.com          (set a new password)
//   npm run admin -- remove  someone@example.com          (stops being an admin, account kept)
//   npm run admin -- list
//
// Add  --env .env.production.local  to point at production. It always shows the target project first.
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { loadEnv, positional, askHidden, confirmTarget } from "./_lib.mjs";

const argv = process.argv.slice(2);
const [cmd, rawEmail] = positional(argv);
const email = rawEmail?.trim().toLowerCase();
const PARENT_DOMAIN = "@phone.example.com"; // parents sign in with phone-based addresses, see lib/config.ts

if (!["create", "promote", "passwd", "remove", "list"].includes(cmd)) {
  console.log("Usage: npm run admin -- <create|promote|passwd|remove|list> [email] [--generate] [--env file] [--yes]");
  process.exit(1);
}
if (cmd !== "list") {
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Give a valid email address.");
  if (email.endsWith(PARENT_DOMAIN)) fail("That address belongs to the parent sign-in system, not an admin.");
}

const { env } = loadEnv(argv);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY;
if (!url || !key) fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be in the env file.");
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

function fail(msg) {
  console.error("Error: " + msg);
  process.exit(1);
}

async function findUser(addr) {
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail(error.message);
    const hit = data.users.find((u) => u.email?.toLowerCase() === addr);
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
}

async function isParent(id) {
  const { data } = await sb.from("parents").select("id").eq("id", id).maybeSingle();
  return Boolean(data);
}

async function makeAdmin(id) {
  const { error } = await sb.from("admins").upsert({ user_id: id }, { onConflict: "user_id", ignoreDuplicates: true });
  if (error) fail("Could not add to admins: " + error.message);
}

async function chooseNewPassword() {
  if (argv.includes("--generate")) {
    const pw = crypto.randomBytes(15).toString("base64url"); // 20 characters
    return { pw, generated: true };
  }
  const a = await askHidden("New password (12+ characters): ");
  const b = await askHidden("Repeat it: ");
  if (a !== b) fail("The two passwords do not match.");
  if (a.length < 12) fail("Use at least 12 characters.");
  return { pw: a, generated: false };
}

if (cmd === "list") {
  const { data, error } = await sb.from("admins").select("user_id");
  if (error) fail(error.message);
  console.log(`Project: ${url}\n`);
  if (!data.length) console.log("No admins yet. Run: npm run admin -- create you@example.com");
  for (const row of data) {
    const { data: u } = await sb.auth.admin.getUserById(row.user_id);
    console.log(`${(u?.user?.email ?? "(no email)").padEnd(40)} last sign-in: ${u?.user?.last_sign_in_at ?? "never"}`);
  }
  process.exit(0);
}

await confirmTarget(argv, url, `${cmd} admin ${email}`);
const existing = await findUser(email);

if (cmd === "create") {
  if (existing) fail("That email already has an account. Use  promote  to make it an admin.");
  const { pw, generated } = await chooseNewPassword();
  const { data, error } = await sb.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error || !data.user) fail(error?.message ?? "Could not create the user.");
  await makeAdmin(data.user.id);
  console.log(`\nAdmin created: ${email}`);
  if (generated) console.log(`Password (shown once, save it now): ${pw}`);
  console.log("Sign in at /admin/login");
}

if (cmd === "promote") {
  if (!existing) fail("No account with that email. Use  create  instead.");
  if (await isParent(existing.id)) fail("That account is a parent. Admins and parents must be separate accounts.");
  await makeAdmin(existing.id);
  console.log(`${email} is now an admin.`);
}

if (cmd === "passwd") {
  if (!existing) fail("No account with that email.");
  const { pw, generated } = await chooseNewPassword();
  const { error } = await sb.auth.admin.updateUserById(existing.id, { password: pw });
  if (error) fail(error.message);
  console.log(`Password changed for ${email}.`);
  if (generated) console.log(`Password (shown once, save it now): ${pw}`);
}

if (cmd === "remove") {
  if (!existing) fail("No account with that email.");
  const { error } = await sb.from("admins").delete().eq("user_id", existing.id);
  if (error) fail(error.message);
  console.log(`${email} is no longer an admin. Their access stops immediately (it is checked on every request).`);
  console.log("The login account still exists. Delete it in Supabase > Authentication > Users if you want it gone.");
}
