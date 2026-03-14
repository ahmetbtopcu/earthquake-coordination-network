import { NextRequest, NextResponse } from "next/server";
import { getSession, markNotificationRead } from "@/lib/store";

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
    return NextResponse.json({ error: "Geçersiz bildirim numarası" }, { status: 400 });
  }

  const ok = markNotificationRead(numId, userId);
  if (!ok) {
    return NextResponse.json({ error: "Bildirim bulunamadı" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
