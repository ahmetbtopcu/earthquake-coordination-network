import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../../helpers";
import { listSupplies } from "@/lib/store";

export async function GET(request: NextRequest) {
  const err = requireAdmin(request);
  if (err) return err;

  const supplies = listSupplies();
  const headers = ["id", "user_id", "title", "content_summary", "plaka", "renk", "current_location", "eta", "status", "warehouse_id", "created_at"];
  const rows = supplies.map((s) =>
    headers.map((h) => {
      const v = (s as Record<string, unknown>)[h];
      const str = v == null ? "" : String(v);
      return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
    }).join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const bom = "\uFEFF";
  return new NextResponse(bom + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="tirlar.csv"',
    },
  });
}
