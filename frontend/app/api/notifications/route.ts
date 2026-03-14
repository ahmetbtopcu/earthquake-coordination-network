import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  findUserById,
  listNotificationsByUser,
  countUnreadByUser,
  markAllNotificationsRead,
} from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const userId = getSession(token);
  return userId ?? null;
}

export async function GET(request: NextRequest) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }
  const list = listNotificationsByUser(userId);
  const unreadCount = countUnreadByUser(userId);
  return NextResponse.json({ notifications: list, unread_count: unreadCount });
}

export async function PATCH(request: NextRequest) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  if (body.read_all === true) {
    markAllNotificationsRead(userId);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
}
