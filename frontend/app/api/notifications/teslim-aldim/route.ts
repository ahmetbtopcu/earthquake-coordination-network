import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  findUserById,
  findSupplyById,
  createNotification,
  UserTypeRecipient,
} from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const userId = getSession(token);
  return userId ?? null;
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
  if (user.userType !== UserTypeRecipient) {
    return NextResponse.json(
      { error: "Only recipient accounts can send delivery confirmation" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const supplyId = typeof body.supply_id === "number" ? body.supply_id : parseInt(String(body.supply_id || ""), 10);
  if (Number.isNaN(supplyId)) {
    return NextResponse.json({ error: "supply_id required" }, { status: 400 });
  }

  const supply = findSupplyById(supplyId);
  if (!supply) {
    return NextResponse.json({ error: "Truck record not found" }, { status: 404 });
  }

  createNotification(
    supply.user_id,
    "teslim_aldim",
    "Delivery received",
    `Recipient confirmed delivery: "${supply.title}" (Plate: ${supply.plaka || "—"})`,
    supply.id
  );

  return NextResponse.json({ ok: true });
}
