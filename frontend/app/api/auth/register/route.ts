import { NextRequest, NextResponse } from "next/server";
import {
  createUser,
  createPersistentToken,
  UserTypeGonderen,
  UserTypeAlacak,
} from "@/lib/store";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const tc = String(body.tc || "").trim().replace(/\D/g, "");
    const password = String(body.password || "");
    const userType = String(body.user_type || "");

    if (tc.length !== 11) {
      return NextResponse.json(
        { error: "TC Kimlik No 11 haneli olmalıdır" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Şifre en az 6 karakter olmalıdır" },
        { status: 400 }
      );
    }
    if (userType !== UserTypeGonderen && userType !== UserTypeAlacak) {
      return NextResponse.json(
        { error: "Hesap türü: yardim_gonderecek veya yardim_alacak olmalıdır" },
        { status: 400 }
      );
    }

    const user = createUser(tc, password, userType);
    if (!user) {
      return NextResponse.json(
        { error: "Bu TC Kimlik No ile zaten kayıt yapılmış" },
        { status: 409 }
      );
    }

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
