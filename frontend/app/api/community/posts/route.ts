import { NextRequest, NextResponse } from "next/server";
import { getSession, findUserById, listCommunityPosts, createCommunityPost } from "@/lib/store";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const userId = getSession(token);
  return userId ?? null;
}

/** GET: Tüm timeline paylaşımları (yeniden eskiye) */
export async function GET() {
  const posts = listCommunityPosts();
  const users = posts.map((p) => findUserById(p.user_id));
  const list = posts.map((p, i) => ({
    id: p.id,
    user_id: p.user_id,
    author_label: users[i] ? `Üye ***${users[i].tc.slice(-4)}` : "Üye",
    body: p.body,
    created_at: p.created_at,
    phones: p.phones ?? [],
  }));
  return NextResponse.json(list);
}

/** POST: Yeni paylaşım (giriş gerekli) */
export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Giriş yapmanız gerekiyor." }, { status: 401 });
  }
  let body: { body?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text) {
    return NextResponse.json({ error: "Paylaşım metni boş olamaz." }, { status: 400 });
  }
  const post = createCommunityPost(userId, text);
  const user = findUserById(userId);
  return NextResponse.json({
    id: post.id,
    user_id: post.user_id,
    author_label: user ? `Üye ***${user.tc.slice(-4)}` : "Üye",
    body: post.body,
    created_at: post.created_at,
    phones: post.phones ?? [],
  });
}
