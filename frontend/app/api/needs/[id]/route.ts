import { NextRequest, NextResponse } from "next/server";
import { getSession, setNeedStatus, findNeedById } from "@/lib/store";
import { urgencyScore, getTriageBand } from "@/lib/triage";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  return getSession(token) ?? null;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (Number.isNaN(numId)) {
    return NextResponse.json({ error: "Geçersiz talep numarası" }, { status: 400 });
  }
  const need = findNeedById(numId);
  if (!need) {
    return NextResponse.json({ error: "Talep bulunamadı" }, { status: 404 });
  }
  const score = urgencyScore(need);
  const band = getTriageBand(score);
  return NextResponse.json({ ...need, urgency_score: score, triage_band: band });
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
    return NextResponse.json({ error: "Geçersiz talep numarası" }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const status = String(body.status || "");
    if (status !== "fulfilled") {
      return NextResponse.json(
        { error: "Durum yalnızca fulfilled olabilir" },
        { status: 400 }
      );
    }

    const proof_url = typeof body.proof_url === "string" ? body.proof_url.trim() : undefined;
    const result = setNeedStatus(numId, "fulfilled", { proof_url });
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || "Talep güncellenemedi" },
        { status: result.error?.includes("bulunamadı") ? 404 : 400 }
      );
    }
    return NextResponse.json({ status: "fulfilled" });
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
