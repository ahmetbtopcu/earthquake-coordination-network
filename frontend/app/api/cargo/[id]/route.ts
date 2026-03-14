import { NextRequest, NextResponse } from "next/server";
import { getSession, findCargoById, updateCargoItem } from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  return getSession(token) ?? null;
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
  const cargoId = parseInt(id, 10);
  if (Number.isNaN(cargoId)) {
    return NextResponse.json({ error: "Geçersiz yük numarası" }, { status: 400 });
  }

  const cargo = findCargoById(cargoId);
  if (!cargo) {
    return NextResponse.json({ error: "Yük bulunamadı" }, { status: 404 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const status = body.status as string | undefined;
    const proof_url = typeof body.proof_url === "string" ? body.proof_url.trim() : undefined;

    const validStatuses = ["pending", "at_hub", "delivered"];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json({ error: "Geçersiz durum" }, { status: 400 });
    }

    const updated = updateCargoItem(cargoId, {
      status: status as "pending" | "at_hub" | "delivered" | undefined,
      proof_url,
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
