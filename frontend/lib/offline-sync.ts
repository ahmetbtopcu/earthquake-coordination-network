/**
 * Çevrimdışı kuyruk senkronizasyonu.
 * Online olunca bekleyen işlemler API'ye gönderilir.
 */

import {
  getQueuedActions,
  removeQueuedAction,
  setCached,
  CACHE_KEYS,
  type QueuedAction,
} from "./offline-db";
import { authHeaders as getAuthHeaders, API_BASE } from "./api";

function authHeaders(): Record<string, string> {
  return getAuthHeaders() as Record<string, string>;
}

async function runAction(action: QueuedAction): Promise<boolean> {
  const base = typeof API_BASE === "string" ? API_BASE : "";
  try {
    if (action.type === "create_need") {
      const res = await fetch(`${base}/api/needs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(action.payload),
      });
      return res.ok;
    }
    if (action.type === "create_supply") {
      const res = await fetch(`${base}/api/supplies`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(action.payload),
      });
      return res.ok;
    }
    if (action.type === "fulfill_need" && typeof action.payload.needId === "number") {
      const res = await fetch(`${base}/api/needs/${action.payload.needId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          status: "fulfilled",
          proof_url: action.payload.proof_url,
        }),
      });
      return res.ok;
    }
    if (action.type === "update_supply" && typeof action.payload.supplyId === "number") {
      const res = await fetch(`${base}/api/supplies/${action.payload.supplyId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          status: action.payload.status,
          current_location: action.payload.current_location,
          eta: action.payload.eta,
        }),
      });
      return res.ok;
    }
    if (action.type === "teslim_aldim" && typeof action.payload.supplyId === "number") {
      const res = await fetch(`${base}/api/notifications/teslim-aldim`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ supply_id: action.payload.supplyId }),
      });
      return res.ok;
    }
  } catch {
    return false;
  }
  return false;
}

export async function flushSyncQueue(): Promise<{ synced: number; failed: number }> {
  if (typeof window === "undefined" || !navigator.onLine) return { synced: 0, failed: 0 };
  window.dispatchEvent(new CustomEvent("offline-sync-state", { detail: true }));
  const queue = await getQueuedActions();
  let synced = 0;
  let failed = 0;
  for (const action of queue) {
    const ok = await runAction(action);
    if (ok) {
      await removeQueuedAction(action.id);
      synced++;
    } else {
      failed++;
    }
  }
  if (synced > 0) {
    try {
      const base = typeof API_BASE === "string" ? API_BASE : "";
      const [needsRes, suppliesRes] = await Promise.all([
        fetch(`${base}/api/needs`, { headers: authHeaders() }),
        fetch(`${base}/api/supplies`, { headers: authHeaders() }),
      ]);
      if (needsRes.ok) {
        const data = await needsRes.json();
        await setCached(CACHE_KEYS.NEEDS, data);
      }
      if (suppliesRes.ok) {
        const data = await suppliesRes.json();
        await setCached(CACHE_KEYS.SUPPLIES, data);
      }
    } catch {}
  }
  window.dispatchEvent(new CustomEvent("offline-sync-state", { detail: false }));
  return { synced, failed };
}

export function dispatchSyncState(syncing: boolean): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("offline-sync-state", { detail: syncing }));
}
