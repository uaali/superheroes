export type ChildRow = {
  id: string;
  participant_no: number;
  full_name: string;
  age: number;
  gender: string;
  school: string | null;
  class_grade: string | null;
  created_at: string;
  parent_name: string;
  phone: string;
  area: string;
  relationship: string;
  total: number;
  task_count: number;
  payment_status: "pending" | "confirmed" | "rejected" | null;
  mpesa_code: string | null;
  payment_submitted_at: string | null;
};

export type TaskRow = {
  id: string;
  child_id: string;
  description: string;
  amount: number;
  done_on: string;
  created_at: string;
};

export type PaymentRow = {
  id: string;
  child_id: string;
  mpesa_code: string;
  amount: number;
  status: "pending" | "confirmed" | "rejected";
  note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
};
