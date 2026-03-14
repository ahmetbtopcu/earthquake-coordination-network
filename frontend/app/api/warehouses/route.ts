import { NextRequest, NextResponse } from "next/server";
import { getSession, findUserById, listWarehouses, createWarehouse } from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  return getSession(token) ?? null;
}

export async function GET() {
  const list = listWarehouses();
  return NextResponse.json(list);
}

export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const location = String(body.location || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Depo adı zorunludur" }, { status: 400 });
    }
    const warehouse = createWarehouse(name, location);
    return NextResponse.json(warehouse, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
