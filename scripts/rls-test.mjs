#!/usr/bin/env node
// Security test for the database rules. Everything runs inside ONE transaction that is rolled back,
// so no rows are left behind. Run it against dev or staging, not live production:
// a rolled-back run still uses one child number from the participant sequence.
//
//   npm run db:test                                   test the database as it is now
//   npm run db:test -- --with supabase/migrations/20261202000100_harden_privileges.sql
//                                                     apply that migration INSIDE the test first (dry run)
//
// Checks marked [hardening] only pass once 20261202000100_harden_privileges.sql has been applied.
import fs from "node:fs";
import crypto from "node:crypto";
import pg from "pg";
import { loadEnv, projectRef } from "./_lib.mjs";

const argv = process.argv.slice(2);
const { env } = loadEnv(argv);
if (!env.DATABASE_URL) {
  console.error("DATABASE_URL is missing from the env file.");
  process.exit(1);
}
const withFiles = argv.flatMap((a, i) => (a === "--with" ? [argv[i + 1]] : []));

const c = new pg.Client({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
console.log("Testing project:", projectRef(env.NEXT_PUBLIC_SUPABASE_URL ?? ""), "(all changes are rolled back)\n");

const results = [];
const uuid = () => crypto.randomUUID();
const A = uuid(), B = uuid(), C = uuid(); // parent A, parent B, admin C
const a1 = uuid(), a2 = uuid(), a3 = uuid(), b1 = uuid();
const taskB = uuid(), taskA = uuid(), pay1 = uuid();

async function as(role, uid) {
  await c.query("reset role");
  if (role === "postgres") return;
  await c.query(`set local role ${role}`);
  await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(uid ? { sub: uid, role } : { role })]);
}

/** Runs sql in a savepoint and undoes it, so checks do not affect each other. */
let last = null;
async function probe(sql, params = []) {
  await c.query("savepoint probe");
  try {
    const r = await c.query(sql, params);
    return (last = { ok: true, rows: r.rows, count: r.rowCount });
  } catch (e) {
    return (last = { ok: false, code: e.code, msg: e.message });
  } finally {
    await c.query("rollback to savepoint probe");
  }
}

function record(name, pass, detail = "", hardening = false) {
  if (!pass && last) detail = detail || (last.ok ? `succeeded, rows affected: ${last.count}` : `${last.code}: ${last.msg}`);
  results.push({ name, pass, hardening });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${hardening ? " [hardening]" : ""}${pass ? "" : "   <- " + detail}`);
}
const denied = (r) => !r.ok && r.code === "42501";
const noEffect = (r) => !r.ok || r.count === 0;

try {
  await c.query("begin");
  for (const f of withFiles) {
    await c.query(fs.readFileSync(f, "utf8"));
    console.log("(applied inside the test, will be rolled back):", f, "\n");
  }

  // ---- fixtures, created as the database owner ----
  for (const [id, em] of [[A, "a"], [B, "b"], [C, "c"]]) {
    await c.query("insert into auth.users (id, email, aud, role) values ($1, $2, 'authenticated', 'authenticated')", [id, `rlstest-${em}@invalid.test`]);
  }
  await c.query("insert into public.parents (id, full_name, phone, relationship, area) values ($1,'Test A','254700000001','Parent','X'), ($2,'Test B','254700000002','Parent','X')", [A, B]);
  await c.query("insert into public.admins (user_id) values ($1)", [C]);
  const kid = (id, parent, no) => c.query("insert into public.children (id, participant_no, parent_id, full_name, age, gender) values ($1,$2,$3,'Kid',9,'Male')", [id, no, parent]);
  await kid(a1, A, 2000000001); await kid(a2, A, 2000000002); await kid(a3, A, 2000000003); await kid(b1, B, 2000000004);
  const task = (id, child, amt) => c.query("insert into public.tasks (id, child_id, description, amount) values ($1,$2,'chore',$3)", [id, child, amt]);
  await task(taskA, a1, 5000); await task(uuid(), a3, 5000); await task(uuid(), a2, 100); await task(taskB, b1, 5000);
  await c.query("insert into public.payments (id, child_id, mpesa_code, amount) values ($1,$2,'TESTCODE1',5000)", [pay1, a1]);

  // ---- not signed in ----
  await as("anon");
  for (const t of ["parents", "children", "tasks", "payments", "admins", "child_overview"]) {
    record(`anon cannot read ${t}`, denied(await probe(`select * from public.${t}`)));
  }
  record("anon cannot insert a child", denied(await probe("insert into public.children (parent_id, full_name, age, gender) values ($1,'X',5,'Male')", [A])));

  // ---- parent A ----
  await as("authenticated", A);
  const n = async (sql) => (await probe(sql)).rows?.[0]?.n;
  record("A sees only their own parent row", (await n("select count(*)::int n from public.parents")) === 1);
  record("A sees only their own children", (await n("select count(*)::int n from public.children")) === 3);
  record("A sees only their own tasks", (await n("select count(*)::int n from public.tasks")) === 3);
  record("A sees only their own children in child_overview", (await n("select count(*)::int n from public.child_overview")) === 3);
  record("A cannot read the admins table", denied(await probe("select * from public.admins")));
  record("A cannot add a child under B", denied(await probe("insert into public.children (parent_id, full_name, age, gender) values ($1,'X',5,'Male')", [B])));
  record("A can add their own child", (await probe("insert into public.children (parent_id, full_name, age, gender) values ($1,'New',5,'Female')", [A])).ok, "insert failed (column grants or sequence privilege too tight?)");
  record("A cannot choose their own participant number", denied(await probe("insert into public.children (parent_id, full_name, age, gender, participant_no) values ($1,'X',5,'Male',1)", [A])), "", true);
  record("A cannot add a task to B's child", denied(await probe("insert into public.tasks (child_id, description, amount) values ($1,'chore',10)", [b1])));
  record("A can add a task to their own child", (await probe("insert into public.tasks (child_id, description, amount, done_on) values ($1,'chore',10,current_date)", [a2])).ok);
  record("A cannot back-date created_at on a task", denied(await probe("insert into public.tasks (child_id, description, amount, created_at) values ($1,'chore',10,'2020-01-01')", [a2])), "", true);
  record("A cannot delete B's task", noEffect(await probe("delete from public.tasks where id = $1", [taskB])));
  record("A can delete their own task", (await probe("delete from public.tasks where id = $1", [taskA])).count === 1);
  record("A cannot submit a payment below the target", denied(await probe("insert into public.payments (child_id, mpesa_code, amount, status) values ($1,'LOW1',100,'pending')", [a2])));
  record("A can submit a payment at the target", (await probe("insert into public.payments (child_id, mpesa_code, amount, status) values ($1,'GOOD1',5000,'pending')", [a3])).ok);
  record("A cannot submit a payment already marked confirmed", denied(await probe("insert into public.payments (child_id, mpesa_code, amount, status) values ($1,'EVIL1',5000,'confirmed')", [a3])));
  record("A cannot submit a payment with the wrong amount", denied(await probe("insert into public.payments (child_id, mpesa_code, amount, status) values ($1,'EVIL2',1,'pending')", [a3])), "", true);
  record("A cannot pre-fill reviewed_by on a payment", denied(await probe("insert into public.payments (child_id, mpesa_code, amount, status, reviewed_by) values ($1,'EVIL3',5000,'pending',$2)", [a3, A])), "", true);
  record("A cannot submit a payment for B's child", denied(await probe("insert into public.payments (child_id, mpesa_code, amount, status) values ($1,'EVIL4',5000,'pending')", [b1])));
  record("A cannot approve their own payment", noEffect(await probe("update public.payments set status='confirmed' where id = $1", [pay1])));

  // ---- parent B ----
  await as("authenticated", B);
  record("B cannot see A's payments", (await n("select count(*)::int n from public.payments")) === 0);

  // ---- admin C ----
  await as("authenticated", C);
  await as("postgres");
  const total = (await c.query("select count(*)::int n from public.parents")).rows[0].n;
  await as("authenticated", C);
  record("Admin sees every parent", (await n("select count(*)::int n from public.parents")) === total);
  record("Admin can confirm a payment", (await probe("update public.payments set status='confirmed', reviewed_by=$2, reviewed_at=now() where id=$1", [pay1, C])).count === 1);
  record("Admin cannot change a payment's amount", denied(await probe("update public.payments set amount=1 where id=$1", [pay1])));
  record("Admin cannot delete tasks", noEffect(await probe("delete from public.tasks where id = $1", [taskB])));

  // ---- privileges on objects ----
  await as("postgres");
  const q1 = async (sql) => (await c.query(sql)).rows[0].v;
  record("anon has no rights on child_overview", (await q1("select has_table_privilege('anon','public.child_overview','select') v")) === false, "", true);
  record("signed-in users can only SELECT from child_overview", (await q1("select has_table_privilege('authenticated','public.child_overview','insert,update,delete') v")) === false, "", true);
  record("anon has no rights on the participant sequence", (await q1("select has_sequence_privilege('anon','public.participant_seq','usage,select,update') v")) === false, "", true);
  record("new tables are private by default (no default grants to anon/authenticated)", (await q1("select count(*)=0 v from pg_default_acl d join pg_namespace s on s.oid=d.defaclnamespace where s.nspname='public' and d.defaclrole='postgres'::regrole and d.defaclacl::text ~ '(anon|authenticated)='")) === true, "", true);
} finally {
  await c.query("rollback").catch(() => {});
  await c.end();
}

const failed = results.filter((r) => !r.pass);
const hardeningFails = failed.filter((r) => r.hardening).length;
console.log(`\n${results.length - failed.length}/${results.length} passed.`);
if (hardeningFails) console.log(`${hardeningFails} failing check(s) are [hardening] ones: apply 20261202000100_harden_privileges.sql (npm run db:push) and run again.`);
process.exit(failed.length ? 1 : 0);
