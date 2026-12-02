# Going to production: Superheroes Holiday Challenge

Everything below uses commands that already exist in this repo. Run them from the `superheroes` folder in PowerShell.
Every script that touches a database shows the target project first and asks you to type its id. Check it each time.

## 0. The commands

| Command | What it does |
|---|---|
| `npm run check` | Lint, type-check and production build. Must pass before every deploy. |
| `npm run db:status` | Which migrations the database has and which are pending. |
| `npm run db:push -- --dry-run` | Shows what WOULD run. Changes nothing. |
| `npm run db:push` | Applies pending migrations. |
| `npm run db:new <name>` | Creates an empty migration file for your next change. |
| `npm run db:test` | Security test of the database rules (rolled back, leaves no data). |
| `npm run admin -- create <email>` | Creates an admin (asks for a password, or add `--generate`). |
| `npm run admin -- list \| promote \| passwd \| remove <email>` | Manage admins. |
| `npm run preflight -- --site https://...` | Checks the live site and Supabase from the outside. |

Add `--env .env.production.local` to any `db:*`, `admin` or `preflight` command to aim it at production instead of your dev project.

## 1. Pick the production database

**Recommended: a new Supabase project for production.** Clean data, its own keys, and dev experiments can never touch real families.
The project in `.env.local` is your dev project and currently holds test data.

1. supabase.com > New project. Choose the region nearest Kenya that is offered, and a strong database password.
2. Copy `.env.example` to `.env.production.local` and fill it in:
   - URL, publishable key and secret key: Project Settings > API Keys.
   - `DATABASE_URL`: Connect > **Session pooler** (host ends in `pooler.supabase.com`, port 5432). Percent-encode special characters in the password (`@` becomes `%40`).
   - This file is git-ignored. Never paste its contents into chat, email or the host dashboard's DATABASE_URL.

## 2. Migrations

Two migrations exist, in `supabase/migrations`:

1. `20261202000000_init.sql`: the tables, rules and view (your old `schema.sql`).
2. `20261202000100_harden_privileges.sql`: closes the gaps found in the review (see section 6).

**New production project:**
```powershell
npm run db:push -- --env .env.production.local --dry-run   # read the list
npm run db:push -- --env .env.production.local             # type the project id to confirm
npm run db:status -- --env .env.production.local           # both should now show under Remote
```

**Your existing dev project** already has the baseline from `schema.sql`, so mark it applied first, then push the second one:
```powershell
npm run db:baseline
npm run db:push
npm run db:test        # should print 36/36 passed
```

**Later changes:** `npm run db:new add_something`, write the SQL in the new file, `db:push -- --dry-run`, `db:push`.
Never edit a migration that has been pushed. Add a new one. If you change the target amount, change `TARGET` in `lib/config.ts` AND ship a migration that replaces `private.target_amount()`.

## 3. Supabase dashboard settings (do these on production)

Authentication:
- **Sign In / Providers > Allow new users to sign up: OFF.** The app creates parents itself with the secret key, which is unaffected. With sign-up on, anyone holding your public key can create accounts directly. This is currently ON in your dev project.
- Keep the Email provider enabled (parents sign in with it). Leave "Confirm email" as is; no email is ever sent.
- **Do not** raise the minimum password length above 6 and do not require letters or symbols. Parents' PINs are 6 digits. Leave "leaked password protection" off for the same reason.
- URL Configuration > Site URL: your final address. The app sends no emails or OAuth links, so redirect URLs matter little, but set it anyway.
- Rate Limits: keep the defaults. Do not raise them.

Backups and uptime:
- Free projects **pause after 7 days of inactivity** and have no downloadable daily backups. If you launch weeks after setup, open the site regularly, or use Pro for the campaign.
- Download the Excel export from `/admin/export` at least daily during the campaign. It is your simplest backup.

## 4. Admins

```powershell
npm run admin -- create you@example.org --env .env.production.local
npm run admin -- list --env .env.production.local
```
Admins and parents must be separate accounts (the script refuses to promote a parent). Use a long unique password; there is no password reset email.
Removing someone (`remove`) takes effect on their very next request.

## 5. Host (Vercel) and the subdomain

1. Push the code to a **private** GitHub repo. `.env*` is ignored by git (`.env.example` is allowed).
2. Import it in Vercel. Framework: Next.js. Set these three environment variables for Production only:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (mark as Sensitive)
   - Do NOT add `DATABASE_URL`. Only the scripts on your computer use it.
3. Set the function region close to the Supabase region.
4. Domains > add `heroes.yourmosque.org`. At your DNS provider add the CNAME Vercel shows. HTTPS is automatic.
5. Do not set a cookie domain anywhere. Cookies stay on the subdomain, separate from the main mosque site.

## 6. After the first deploy

```powershell
npm run preflight -- --env .env.production.local --site https://heroes.yourmosque.org
```
Everything must say PASS.

Then walk through it once by hand on your phone: register a test parent, add tasks up to 5,000, send a made-up M-Pesa code, confirm it from /admin, download the Excel, reset that parent's PIN.
Delete the test data in Supabase (Authentication > Users > delete the test parent; its children, tasks and payments go with it). If no real family has registered yet, also run in the SQL editor so the first real child is SH-0001:
```sql
select setval('public.participant_seq', 1, false);
```
`npm run db:test` also uses up one child number each run (the number is not rolled back). Run it on dev, or on production before launch followed by the `setval` above.

## 7. What the review found

Fixed by `20261202000100_harden_privileges.sql` (proved by `db:test`, 28/36 before, 36/36 after):
- A parent calling the API directly could choose their own child number, back-date tasks, set the amount on a payment to anything, and fill in reviewer fields. Insert is now limited to the columns the app sends, and a payment must equal the tracker total.
- `child_overview` and the participant sequence gave `anon` and signed-in users full rights by default. Reduced to the minimum.
- New tables are now private by default instead of open to anon/signed-in users.

Not fixed in code, so you should know:
- **Sign-up is on** in the dev project (section 3).
- **Guessing PINs.** A PIN is 6 digits and the register page says whether a phone number is taken. Supabase's per-IP limits slow guessing but do not stop a determined attacker. Add a rate-limit rule on `/login`, `/register` and `/admin/login` at Vercel (Firewall) or Cloudflare if you can.
- **Fake registrations.** `/register` has no bot check. A Cloudflare Turnstile check would be a small code change if spam appears.
- **The amounts are self-reported.** A parent can add one 5,000 shilling task. The real check is you matching the M-Pesa code and amount against your statement before pressing Confirm.
- Parents may still delete tasks after paying. The payment keeps its own amount, so the record is safe, but compare the payment amount, not the tracker, when confirming.
- `npm audit` shows a moderate `uuid` advisory inside `exceljs`. It is not reachable from this app. Do not run `npm audit fix --force`: it downgrades exceljs to a 2019 version.
