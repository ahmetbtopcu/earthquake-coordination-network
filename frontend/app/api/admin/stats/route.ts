import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "../helpers";
import { listNeeds, listSupplies, listWarehouses, listBlacklist } from "@/lib/store";

export async function GET(request: NextRequest) {
  const err = requireAdmin(request);
  if (err) return err;

  const needs = listNeeds();
  const supplies = listSupplies();
  const warehouses = listWarehouses();
  const blacklist = listBlacklist();

  const openNeeds = needs.filter((n) => n.status === "open").length;
  const fulfilledNeeds = needs.filter((n) => n.status === "fulfilled").length;
  const suppliesYolda = supplies.filter((s) => s.status === "yolda").length;
  const suppliesTeslim = supplies.filter((s) => s.status === "teslim_edildi").length;

  return NextResponse.json({
    needs_open: openNeeds,
    needs_fulfilled: fulfilledNeeds,
    needs_total: needs.length,
    supplies_yolda: suppliesYolda,
    supplies_teslim_edildi: suppliesTeslim,
    supplies_total: supplies.length,
    warehouses_count: warehouses.length,
    blacklist_count: blacklist.length,
  });
}
