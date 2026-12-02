import { TARGET } from "./config";
import type { ChildRow } from "./types";

export const money = (n: number) => "KSh " + n.toLocaleString("en-KE");
export const childCode = (no: number) => "SH-" + String(no).padStart(4, "0");

export type Status = "building" | "ready" | "awaiting" | "superhero";

export function statusOf(r: Pick<ChildRow, "total" | "payment_status">): Status {
  if (r.payment_status === "confirmed") return "superhero";
  if (r.payment_status === "pending") return "awaiting";
  return r.total >= TARGET ? "ready" : "building";
}

export const STATUS_LABEL: Record<Status, string> = {
  building: "Building",
  ready: "Ready to pay",
  awaiting: "Awaiting confirmation",
  superhero: "Superhero",
};

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" });
}

export function today(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
}
