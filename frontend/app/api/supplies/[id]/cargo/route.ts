import { NextRequest, NextResponse } from "next/server";
import { getSession, findSupplyById, listCargoBySupply, createCargoItem } from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  return getSession(token) ?? null;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supplyId = parseInt(id, 10);
  if (Number.isNaN(supplyId)) {
    return NextResponse.json({ error: "Geçersiz tır numarası" }, { status: 400 });
  }
  const list = listCargoBySupply(supplyId);
  return NextResponse.json(list);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }

  const { id } = await params;
  const supplyId = parseInt(id, 10);
  if (Number.isNaN(supplyId)) {
    return NextResponse.json({ error: "Geçersiz tır numarası" }, { status: 400 });
  }

  const supply = findSupplyById(supplyId);
  if (!supply || supply.user_id !== userId) {
    return NextResponse.json({ error: "Tır bulunamadı veya yetkiniz yok" }, { status: 404 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const description = String(body.description || "Yük").trim();
    const item = createCargoItem(supplyId, description);
    return NextResponse.json(item, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
