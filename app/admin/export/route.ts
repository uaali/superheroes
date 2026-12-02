import ExcelJS from "exceljs";
import { requireAdmin } from "@/lib/auth";
import { childCode, statusOf, STATUS_LABEL, today } from "@/lib/format";
import { displayPhone } from "@/lib/phone";
import type { ChildRow } from "@/lib/types";

export async function GET() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("child_overview").select("*").order("participant_no");
  const rows = (data ?? []) as ChildRow[];

  const wb = new ExcelJS.Workbook();
  wb.creator = "Superheroes Holiday Challenge";
  const ws = wb.addWorksheet("Children", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Child number", key: "no", width: 14 },
    { header: "Child", key: "child", width: 28 },
    { header: "Age", key: "age", width: 7 },
    { header: "Gender", key: "gender", width: 10 },
    { header: "School", key: "school", width: 24 },
    { header: "Class", key: "class", width: 12 },
    { header: "Area", key: "area", width: 20 },
    { header: "Parent", key: "parent", width: 26 },
    { header: "Relationship", key: "rel", width: 14 },
    { header: "Phone", key: "phone", width: 16 },
    { header: "Tasks", key: "tasks", width: 8 },
    { header: "Total (KSh)", key: "total", width: 14, style: { numFmt: "#,##0" } },
    { header: "Status", key: "status", width: 22 },
    { header: "M-Pesa code", key: "code", width: 16 },
  ];
  rows.forEach((k) =>
    ws.addRow({
      no: childCode(k.participant_no), child: k.full_name, age: k.age, gender: k.gender,
      school: k.school ?? "", class: k.class_grade ?? "", area: k.area, parent: k.parent_name,
      rel: k.relationship, phone: displayPhone(k.phone), tasks: k.task_count, total: k.total,
      status: STATUS_LABEL[statusOf(k)], code: k.mpesa_code ?? "",
    }),
  );

  const head = ws.getRow(1);
  head.height = 22;
  head.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B1B4D" } };
    c.alignment = { vertical: "middle" };
  });
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };

  const buffer = await wb.xlsx.writeBuffer();
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="superheroes-tracker-${today()}.xlsx"`,
    },
  });
}
