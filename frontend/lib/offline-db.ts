/**
 * IndexedDB — Çevrimdışı önbellek ve senkronizasyon kuyruğu.
 * İhtiyaç/liste verisi ve bekleyen işlemler cihazda saklanır.
 */

const DB_NAME = "deprem-yardim-offline";
const DB_VERSION = 1;
const STORE_CACHE = "cache";
const STORE_QUEUE = "sync_queue";

export type CachedData = {
  key: string;
  data: unknown;
  updatedAt: number;
};

export type QueuedAction = {
  id: string;
  type: "create_need" | "create_supply" | "fulfill_need" | "update_supply" | "teslim_aldim";
  payload: Record<string, unknown>;
  createdAt: number;
  retries?: number;
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: "id" });
      }
    };
  });
}

export async function getCached<T>(key: string): Promise<T | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CACHE, "readonly");
    const req = tx.objectStore(STORE_CACHE).get(key);
    req.onsuccess = () => {
      const row = req.result as CachedData | undefined;
      resolve(row ? (row.data as T) : null);
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function setCached(key: string, data: unknown): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CACHE, "readwrite");
    tx.objectStore(STORE_CACHE).put({ key, data, updatedAt: Date.now() });
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  });
}

export async function getQueuedActions(): Promise<QueuedAction[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, "readonly");
    const req = tx.objectStore(STORE_QUEUE).getAll();
    req.onsuccess = () => resolve((req.result || []).sort((a: QueuedAction, b: QueuedAction) => a.createdAt - b.createdAt));
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function addQueuedAction(type: QueuedAction["type"], payload: Record<string, unknown>): Promise<string> {
  const id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, "readwrite");
    const action: QueuedAction = { id, type, payload, createdAt: Date.now() };
    tx.objectStore(STORE_QUEUE).add(action);
    tx.oncomplete = () => { db.close(); resolve(id); };
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeQueuedAction(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, "readwrite");
    tx.objectStore(STORE_QUEUE).delete(id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearQueuedActions(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, "readwrite");
    tx.objectStore(STORE_QUEUE).clear();
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => reject(tx.error);
  });
}

export const CACHE_KEYS = {
  NEEDS: "needs",
  SUPPLIES: "supplies",
  WAREHOUSES: "warehouses",
} as const;
