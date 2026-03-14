import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../helpers";
import { listSharedPhones } from "@/lib/store";

export async function GET(request: NextRequest) {
  const err = requireAdmin(request);
  if (err) return err;

  return NextResponse.json(listSharedPhones());
}
