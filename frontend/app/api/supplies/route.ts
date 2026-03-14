import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  findUserById,
  listSupplies,
  createSupply,
  UserTypeDonor,
} from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const userId = getSession(token);
  return userId ?? null;
}

export async function GET() {
  const supplies = listSupplies();
  return NextResponse.json(supplies);
}

export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const user = findUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 401 });
  }
  if (user.userType !== UserTypeDonor) {
    return NextResponse.json(
      { error: "Only donor accounts can create truck registrations" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body.title || "Aid truck").trim();
    const content_summary = String(body.content_summary || "").trim();
    const plaka = String(body.plaka || "").trim();
    const renk = String(body.renk || "").trim();
    const current_location = String(body.current_location || "").trim();
    const eta = String(body.eta || "").trim();
    const wid = body.warehouse_id != null ? parseInt(String(body.warehouse_id), 10) : undefined;
    const warehouseId = wid !== undefined && !Number.isNaN(wid) ? wid : undefined;

    const supply = createSupply(
      userId,
      title,
      content_summary,
      plaka,
      renk,
      current_location,
      eta,
      warehouseId
    );
    return NextResponse.json(supply, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
