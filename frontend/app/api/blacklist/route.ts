import { NextRequest, NextResponse } from "next/server";
import { getSession, findUserById, listBlacklist, addToBlacklist } from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  return getSession(token) ?? null;
}

export async function GET(request: NextRequest) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }
  const list = listBlacklist();
  return NextResponse.json(list);
}

export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }
  // Demo: herhangi bir giriş yapmış kullanıcı ekleyebilir. Prod'da admin rolü kontrolü eklenmeli.
  try {
    const body = await request.json();
    const identifier_type = body.identifier_type as "tc" | "user_id" | "phone";
    const identifier_value = String(body.identifier_value || "").trim();
    const reason = String(body.reason || "Suistimal").trim();

    if (!identifier_value) {
      return NextResponse.json({ error: "TC, kullanıcı ID veya telefon zorunludur" }, { status: 400 });
    }
    if (!["tc", "user_id", "phone"].includes(identifier_type)) {
      return NextResponse.json({ error: "identifier_type: tc, user_id veya phone olmalı" }, { status: 400 });
    }

    const entry = addToBlacklist(identifier_type, identifier_value, reason);
    return NextResponse.json(entry, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
