import { NextRequest, NextResponse } from "next/server";
import { findUserByTc, verifyPassword, createPersistentToken } from "@/lib/store";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const tc = String(body.tc || "").trim().replace(/\D/g, "");
    const password = String(body.password || "");

    const user = findUserByTc(tc);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "TC Kimlik No veya şifre hatalı" },
        { status: 401 }
      );
    }

    // Kalıcı token: tarayıcı kapansa / sunucu yeniden başlasa bile çıkış yapana kadar geçerli (30 gün).
    const token = createPersistentToken(user.id);

    return NextResponse.json({
      token,
      user: { id: user.id, tc: user.tc, user_type: user.userType },
    });
  } catch {
    return NextResponse.json(
      { error: "Geçersiz istek" },
      { status: 400 }
    );
  }
}
