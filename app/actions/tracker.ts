"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireParent } from "@/lib/auth";
import { str, type FormState } from "@/lib/form";
import { TARGET } from "@/lib/config";

const MAX_CODE_LENGTH = 50; // only stops spam, M-Pesa codes are shorter
const MAX_TASK_AMOUNT = 100000; // only guards against typos like an extra zero
import { today } from "@/lib/format";

export async function addChildAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireParent();
  const childName = str(fd, "child_name");
  const age = Number(str(fd, "age"));
  const gender = str(fd, "gender");
  if (childName.length < 3) return { error: "Enter your child's full name." };
  if (!Number.isInteger(age) || age < 1 || age > 16) return { error: "The challenge is for children aged 16 and below." };
  if (gender !== "Male" && gender !== "Female") return { error: "Choose your child's gender." };

  const { data, error } = await supabase
    .from("children")
    .insert({
      parent_id: user.id,
      full_name: childName,
      age,
      gender,
      school: str(fd, "school") || null,
      class_grade: str(fd, "class_grade") || null,
    })
    .select("id")
    .single();
  if (error || !data) return { error: "We could not add your child. Try again." };
  redirect("/tracker/" + data.id);
}

export async function addTaskAction(childId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireParent();
  const description = str(fd, "description");
  const amount = Number(str(fd, "amount"));
  if (description.length < 2) return { error: "Write what your child did, for example: washed the dishes." };
  if (description.length > 120) return { error: "Keep the task under 120 characters." };
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_TASK_AMOUNT) {
    return { error: "Enter the amount you paid as a whole number, for example 100." };
  }

  const { error } = await supabase.from("tasks").insert({ child_id: childId, description, amount, done_on: today() });
  if (error) return { error: "We could not add this task. Try again." };
  revalidatePath("/tracker/" + childId);
  return { ok: "Task added" };
}

export async function deleteTaskAction(childId: string, taskId: string) {
  const { supabase } = await requireParent();
  await supabase.from("tasks").delete().eq("id", taskId).eq("child_id", childId);
  revalidatePath("/tracker/" + childId);
}

export async function submitPaymentAction(childId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireParent();
  const code = str(fd, "mpesa_code").toUpperCase().replace(/\s/g, "");
  if (code.length < 1) return { error: "Enter the M-Pesa confirmation code from the payment message." };
  if (code.length > MAX_CODE_LENGTH) return { error: "That code is too long. Copy only the confirmation code from the payment message." };

  const { data: rows } = await supabase.from("tasks").select("amount").eq("child_id", childId);
  const total = (rows ?? []).reduce((sum, r) => sum + (r.amount as number), 0);
  if (total < TARGET) return { error: "The tracker has not reached " + TARGET + " yet." };

  const { error } = await supabase.from("payments").insert({ child_id: childId, mpesa_code: code, amount: total, status: "pending" });
  if (error) {
    if (error.code === "23505") {
      return { error: "This code was already sent. If you made a mistake, message us on WhatsApp." };
    }
    return { error: "We could not send your payment details. Try again." };
  }
  revalidatePath("/tracker/" + childId);
  revalidatePath("/tracker");
  return { ok: "Payment code sent" };
}
