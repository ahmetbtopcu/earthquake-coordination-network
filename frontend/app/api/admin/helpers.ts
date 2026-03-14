import { NextRequest, NextResponse } from "next/server";
import { getSession, findUserById } from "@/lib/store";

export function getAdminUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const userId = getSession(token);
  if (userId == null) return null;
  const user = findUserById(userId);
  if (!user) return null;
  const adminTc = (process.env.ADMIN_TC || "").trim();
  if (!adminTc || user.tc !== adminTc) return null;
  return userId;
}

export function requireAdmin(request: NextRequest): NextResponse | null {
  const userId = getAdminUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Yetkisiz — Kriz masası erişimi için yetki gerekli" }, { status: 403 });
  }
  return null;
}
