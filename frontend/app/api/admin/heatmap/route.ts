import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../helpers";
import { listNeeds } from "@/lib/store";

/** Konum metninden bölge adı çıkar (ilk kelime veya Enlem varsa "Konum bilgisi" gibi). */
function normalizeLocation(loc: string): string {
  if (!loc || !loc.trim()) return "Konum yok";
  const t = loc.trim();
  if (/Enlem:[\d.]+\s*Boylam:[\d.]+/.test(t)) return "GPS ile konum";
  const first = t.split(/[\s,;]+/)[0] || t.slice(0, 20);
  return first.length > 25 ? first.slice(0, 25) + "…" : first;
}

export async function GET(request: NextRequest) {
  const err = requireAdmin(request);
  if (err) return err;

  const needs = listNeeds().filter((n) => n.status === "open");

  const byCategory: Record<string, number> = {};
  const byLocation: Record<string, number> = {};

  for (const n of needs) {
    byCategory[n.category] = (byCategory[n.category] || 0) + 1;
    const loc = normalizeLocation(n.location);
    byLocation[loc] = (byLocation[loc] || 0) + 1;
  }

  const byLocationList = Object.entries(byLocation)
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  return NextResponse.json({
    by_category: byCategory,
    by_location: byLocationList,
  });
}
