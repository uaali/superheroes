import { PHONE_EMAIL_DOMAIN } from "./config";

/** Turns 0712 345 678, +254712345678, 712345678 into 254712345678. Returns null if it is not a Kenyan mobile number. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  let n = digits;
  if (n.startsWith("254")) n = n.slice(3);
  else if (n.startsWith("0")) n = n.slice(1);
  if (!/^[71]\d{8}$/.test(n)) return null;
  return "254" + n;
}

export function phoneEmail(phone: string): string {
  return "p" + phone + "@" + PHONE_EMAIL_DOMAIN;
}

/** 254712345678 -> 0712 345 678 */
export function displayPhone(phone: string): string {
  const n = phone.startsWith("254") ? "0" + phone.slice(3) : phone;
  return n.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");
}
