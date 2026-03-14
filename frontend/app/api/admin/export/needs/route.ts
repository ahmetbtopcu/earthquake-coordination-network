import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../helpers";
import { listNeeds } from "@/lib/store";

export async function GET(request: NextRequest) {
  const err = requireAdmin(request);
  if (err) return err;

  const needs = listNeeds();
  const headers = ["id", "user_id", "title", "description", "category", "location", "status", "created_at", "flagged"];
  const rows = needs.map((n) =>
    headers.map((h) => {
      const v = (n as Record<string, unknown>)[h];
      const s = v == null ? "" : String(v);
      return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const bom = "\uFEFF";
  return new NextResponse(bom + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ihtiyaclar.csv"',
    },
  });
}
