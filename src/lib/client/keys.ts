/**
 * The programme's secrets. They are made and kept in this browser (IndexedDB).
 * The server only receives SHA-256 hashes, so it cannot take any bond.
 */
export interface StoredKey {
  hash: string;
  secret: string;
  slug: string;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("fidela", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("keys", { keyPath: "hash" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("keys", mode);
    const request = work(transaction.objectStore("keys"));
    transaction.oncomplete = () => resolve(request ? request.result : (undefined as T));
    transaction.onerror = () => reject(transaction.error);
  });
}

const hex = (bytes: Uint8Array) => `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;

/** Saves the new secrets first, then returns only their hashes to send. */
export async function makeKeys(slug: string, count: number): Promise<string[]> {
  const keys: StoredKey[] = [];
  for (let i = 0; i < count; i++) {
    const secret = crypto.getRandomValues(new Uint8Array(32));
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", secret));
    keys.push({ slug, secret: hex(secret), hash: hex(digest) });
  }
  await saveKeys(keys);
  return keys.map((k) => k.hash);
}

export const saveKeys = (keys: StoredKey[]) => run<void>("readwrite", (store) => keys.forEach((k) => store.put(k)));
export const findKey = (hash: string) => run<StoredKey | undefined>("readonly", (store) => store.get(hash));
export const keysFor = async (slug: string) =>
  (await run<StoredKey[]>("readonly", (store) => store.getAll())).filter((k) => k.slug === slug);
