import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  findUserById,
  listNeeds,
  createNeed,
  countOpenNeedsByUser,
  UserTypeRecipient,
} from "@/lib/store";
import { urgencyScore, getTriageBand, type NeedForTriage } from "@/lib/triage";

function getUserId(request: NextRequest): number | null {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const userId = getSession(token);
  return userId ?? null;
}

const SPARSE_FIELDS = new Set(["id", "title", "location", "category", "status", "urgency_score", "triage_band", "created_at"]);

function pickSparse(need: Record<string, unknown>, fields: string[], withUrgency: number, band: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f === "urgency_score") out[f] = withUrgency;
    else if (f === "triage_band") out[f] = band;
    else if (f in need) out[f] = need[f];
  }
  return out;
}

export async function GET(request: NextRequest) {
  const needs = listNeeds();
  const url = new URL(request.url);
  const fieldsParam = url.searchParams.get("fields");
  const lite = url.searchParams.get("lite") === "1" || fieldsParam != null;

  const allowedFields = fieldsParam
    ? fieldsParam.split(",").map((s) => s.trim()).filter((s) => SPARSE_FIELDS.has(s))
    : null;

  if (allowedFields && allowedFields.length > 0) {
    const withScores = needs.map((n) => {
      const score = urgencyScore(n as NeedForTriage);
      const band = getTriageBand(score);
      return pickSparse(n as unknown as Record<string, unknown>, allowedFields, score, band);
    });
    const openOnly = withScores.filter((r) => r.status === "open") as { urgency_score: number }[];
    const rest = withScores.filter((r) => r.status !== "open");
    openOnly.sort((a, b) => (b.urgency_score ?? 0) - (a.urgency_score ?? 0));
    return NextResponse.json([...openOnly, ...rest]);
  }

  const withUrgency = needs.map((n) => {
    const score = urgencyScore(n as NeedForTriage);
    return { ...n, urgency_score: score, triage_band: getTriageBand(score) };
  });
  const openOnly = withUrgency.filter((n) => n.status === "open");
  const rest = withUrgency.filter((n) => n.status !== "open");
  openOnly.sort((a, b) => (b.urgency_score ?? 0) - (a.urgency_score ?? 0));
  return NextResponse.json([...openOnly, ...rest]);
}

export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  if (userId === null) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const user = findUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 401 });
  }
  if (user.userType !== UserTypeRecipient) {
    return NextResponse.json(
      { error: "Only recipient accounts can create requests" },
      { status: 403 }
    );
  }
  if (countOpenNeedsByUser(userId) >= 1) {
    return NextResponse.json(
      { error: "You already have an open request. One person can only have one open request at a time." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const category = String(body.category || "Diğer").trim() || "Diğer";
    const location = String(body.location || "").trim();

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const need = createNeed(userId, title, description, category, location);
    return NextResponse.json(need, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "BLACKLISTED") {
      return NextResponse.json(
        { error: "This account is blacklisted. Cannot create request." },
        { status: 403 }
      );
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
