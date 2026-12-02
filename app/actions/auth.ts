"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone, phoneEmail } from "@/lib/phone";
import { str, type FormState } from "@/lib/form";
import { requireParent } from "@/lib/auth";

const RELATIONSHIPS = ["Parent", "Guardian"];
const ALREADY = "This phone number is already registered. Log in instead.";

export async function registerAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const parentName = str(fd, "parent_name");
  const phone = normalizePhone(str(fd, "phone"));
  const relationship = str(fd, "relationship");
  const area = str(fd, "area");
  const pin = str(fd, "pin");
  const pin2 = str(fd, "pin2");
  const childName = str(fd, "child_name");
  const age = Number(str(fd, "age"));
  const gender = str(fd, "gender");
  const school = str(fd, "school");
  const classGrade = str(fd, "class_grade");

  if (parentName.length < 3) return { error: "Enter your full name." };
  if (!phone) return { error: "Enter a valid Safaricom or Airtel number, like 0712 345 678." };
  if (!RELATIONSHIPS.includes(relationship)) return { error: "Choose whether you are a parent or a guardian." };
  if (area.length < 2) return { error: "Enter your area of residence." };
  if (!/^\d{6}$/.test(pin)) return { error: "Your PIN must be exactly 6 digits." };
  if (pin !== pin2) return { error: "The two PINs do not match." };
  if (childName.length < 3) return { error: "Enter your child's full name." };
  if (!Number.isInteger(age) || age < 1 || age > 16) return { error: "The challenge is for children aged 16 and below." };
  if (gender !== "Male" && gender !== "Female") return { error: "Choose your child's gender." };

  const admin = createAdminClient();
  const email = phoneEmail(phone);
  const { data: created, error } = await admin.auth.admin.createUser({ email, password: pin, email_confirm: true });
  if (error || !created.user) {
    if (error?.code === "email_exists" || /already/i.test(error?.message ?? "")) return { error: ALREADY };
    return { error: "We could not create your account. Try again in a moment." };
  }
  const uid = created.user.id;

  const { error: pErr } = await admin.from("parents").insert({ id: uid, full_name: parentName, phone, relationship, area });
  if (pErr) {
    await admin.auth.admin.deleteUser(uid);
    return { error: pErr.code === "23505" ? ALREADY : "We could not save your details. Try again." };
  }
  const { error: cErr } = await admin.from("children").insert({
    parent_id: uid,
    full_name: childName,
    age,
    gender,
    school: school || null,
    class_grade: classGrade || null,
  });
  if (cErr) {
    await admin.auth.admin.deleteUser(uid); // removes the parent row too
    return { error: "We could not save your child's details. Try again." };
  }

  const supabase = await createClient();
  const { error: sErr } = await supabase.auth.signInWithPassword({ email, password: pin });
  if (sErr) redirect("/login");
  redirect("/tracker?welcome=1");
}

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const phone = normalizePhone(str(fd, "phone"));
  const pin = str(fd, "pin");
  if (!phone) return { error: "Enter the phone number you registered with." };
  if (!/^\d{6}$/.test(pin)) return { error: "Your PIN is 6 digits." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: phoneEmail(phone), password: pin });
  if (error) return { error: "That phone number and PIN do not match." };
  redirect("/tracker");
}

export async function adminLoginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "That email and password do not match." };

  const { data: row } = await createAdminClient().from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!row) {
    await supabase.auth.signOut();
    return { error: "This account is not an admin." };
  }
  redirect("/admin");
}

export async function changePinAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireParent({ allowTempPin: true });
  const pin = str(fd, "pin");
  const pin2 = str(fd, "pin2");
  if (!/^\d{6}$/.test(pin)) return { error: "Your new PIN must be exactly 6 digits." };
  if (pin !== pin2) return { error: "The two PINs do not match." };

  const { error } = await supabase.auth.updateUser({ password: pin });
  if (error) {
    return {
      error: error.code === "same_password" ? "Choose a PIN that is different from your current one." : "We could not change your PIN. Try again.",
    };
  }
  await createAdminClient().auth.admin.updateUserById(user.id, { app_metadata: { must_change_pin: false } });
  redirect("/tracker");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
