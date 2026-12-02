-- Hardening from the pre-production review.
-- Safe to run on a database that already has the baseline schema (and on a fresh one).

-- 1. Parents may only fill in the columns the app really sends.
--    Before this, the table-wide INSERT grant let a parent calling the API directly set
--    participant_no, created_at, reviewed_by, reviewed_at and note on their own rows.
revoke insert on public.children, public.tasks, public.payments from authenticated;
grant insert (parent_id, full_name, age, gender, school, class_grade) on public.children to authenticated;
grant insert (child_id, description, amount, done_on) on public.tasks to authenticated;
grant insert (child_id, mpesa_code, amount, status) on public.payments to authenticated;

-- 2. A payment must be for exactly what the tracker shows. The app already sends the total;
--    now the database enforces it too.
drop policy payments_insert on public.payments;
create policy payments_insert on public.payments for insert to authenticated
  with check (
    private.owns_child(child_id)
    and status = 'pending'
    and amount = private.child_total(child_id)
    and private.child_total(child_id) >= private.target_amount()
  );

-- 3. Views and sequences were created after the earlier REVOKE, so Supabase's default grants
--    gave anon and authenticated full rights on them. Take them back to the minimum.
revoke all on public.child_overview from anon, authenticated;
grant select on public.child_overview to authenticated;
revoke all on sequence public.participant_seq from anon, authenticated;
grant usage on sequence public.participant_seq to authenticated;  -- needed for the participant_no default

-- 4. Safe by default: tables, sequences and functions created in public from now on are NOT
--    visible to anon/authenticated until you grant them explicitly (as this project already does).
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
