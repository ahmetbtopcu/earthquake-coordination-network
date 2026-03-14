import { NextRequest, NextResponse } from "next/server";
import { getSession, findSupplyById, updateSupply } from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const userId = getSession(token);
  return userId ?? null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }

  const { id } = await params;
  const numId = parseInt(id, 10);
  if (Number.isNaN(numId)) {
    return NextResponse.json({ error: "Geçersiz tır numarası" }, { status: 400 });
  }

  const supply = findSupplyById(numId);
  if (!supply) {
    return NextResponse.json({ error: "Tır kaydı bulunamadı" }, { status: 404 });
  }
  if (supply.user_id !== userId) {
    return NextResponse.json({ error: "Bu tırı yalnızca ekleyen güncelleyebilir" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const updates: { plaka?: string; renk?: string; current_location?: string; eta?: string; status?: string } = {};
    if (body.plaka !== undefined) updates.plaka = String(body.plaka).trim();
    if (body.renk !== undefined) updates.renk = String(body.renk).trim();
    if (body.current_location !== undefined) updates.current_location = String(body.current_location).trim();
    if (body.eta !== undefined) updates.eta = String(body.eta).trim();
    if (body.status !== undefined) updates.status = String(body.status).trim();

    const updated = updateSupply(numId, updates);
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
