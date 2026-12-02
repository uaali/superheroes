import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";

/** Parent pages call this first. Sends signed-out visitors to the login page. */
export async function requireParent(opts?: { allowTempPin?: boolean }) {
  await connection(); // the session is read per request, never prerendered
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: parent } = await supabase.from("parents").select("*").eq("id", data.user.id).maybeSingle();
  if (!parent) redirect("/login");
  // An admin reset this parent's PIN. They must choose their own before using anything else.
  if (!opts?.allowTempPin && data.user.app_metadata?.must_change_pin) redirect("/tracker/change-pin");
  return { supabase, user: data.user, parent: parent as { id: string; full_name: string; phone: string } };
}

/** Admin pages and actions call this first. Being signed in is not enough: the user must be in the admins table. */
export async function requireAdmin() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/admin/login");
  const { data: row } = await createAdminClient().from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!row) redirect("/admin/login");
  return { supabase, user: data.user };
}
