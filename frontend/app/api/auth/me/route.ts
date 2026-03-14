import { NextRequest, NextResponse } from "next/server";
import { getSession, findUserById } from "@/lib/store";

export async function GET(request: NextRequest) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  }

  const userId = getSession(token);
  if (userId === undefined) {
    return NextResponse.json({ error: "Oturum geçersiz veya süresi dolmuş" }, { status: 401 });
  }

  const user = findUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 401 });
  }

  const adminTc = process.env.ADMIN_TC || "";
  const isAdmin = !!adminTc && user.tc === adminTc.trim();

  return NextResponse.json({
    id: user.id,
    tc: user.tc,
    user_type: user.userType,
    is_admin: isAdmin,
  });
}
