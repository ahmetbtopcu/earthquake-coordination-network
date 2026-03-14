import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  findUserById,
  findSupplyById,
  createNotification,
  UserTypeAlacak,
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
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }

  const user = findUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 401 });
  }
  if (user.userType !== UserTypeAlacak) {
    return NextResponse.json(
      { error: "Sadece yardım alacak hesabı teslim aldım bildirimi gönderebilir" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const supplyId = typeof body.supply_id === "number" ? body.supply_id : parseInt(String(body.supply_id || ""), 10);
  if (Number.isNaN(supplyId)) {
    return NextResponse.json({ error: "supply_id gerekli" }, { status: 400 });
  }

  const supply = findSupplyById(supplyId);
  if (!supply) {
    return NextResponse.json({ error: "Tır kaydı bulunamadı" }, { status: 404 });
  }

  createNotification(
    supply.user_id,
    "teslim_aldim",
    "Ürünü teslim aldım",
    `Yardım alan taraf ürünü teslim aldı: "${supply.title}" (Plaka: ${supply.plaka || "—"})`,
    supply.id
  );

  return NextResponse.json({ ok: true });
}
