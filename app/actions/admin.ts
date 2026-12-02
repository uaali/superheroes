"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { str, type FormState } from "@/lib/form";

/** Sets a random temporary PIN for a child's parent. The parent must choose a new PIN at their next login. */
export async function resetPinAction(childId: string): Promise<FormState> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: child } = await admin.from("children").select("parent_id, parents(full_name)").eq("id", childId).maybeSingle();
  if (!child) return { error: "We could not find this parent." };

  const pin = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const { error } = await admin.auth.admin.updateUserById(child.parent_id as string, {
    password: pin,
    app_metadata: { must_change_pin: true },
  });
  if (error) return { error: "We could not reset the PIN. Try again." };

  const parent = child.parents as unknown as { full_name: string } | null;
  return { ok: "Temporary PIN for " + (parent?.full_name ?? "the parent") + ": " + pin + ". Send it to them on WhatsApp. They will choose their own PIN when they log in. This PIN is shown only once." };
}

export async function reviewPaymentAction(
  paymentId: string,
  decision: "confirmed" | "rejected",
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const { supabase, user } = await requireAdmin();
  const note = str(fd, "note");
  if (decision === "rejected" && note.length < 3) {
    return { error: "Say why you are rejecting it, so the parent knows what to fix." };
  }

  const { data, error } = await supabase
    .from("payments")
    .update({ status: decision, note: note || null, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", paymentId)
    .eq("status", "pending")
    .select("id");
  if (error || !data || data.length === 0) {
    return { error: "This payment was already reviewed. Refresh the page." };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/payments");
  return { ok: decision === "confirmed" ? "Payment confirmed" : "Payment rejected" };
}
