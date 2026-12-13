import club from '@course/club.json';
import type { Round } from './round';

const result = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

let opening: Promise<IDBDatabase> | undefined;
const open = () =>
  (opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(`golf-${club.id}`, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('rounds', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));

const rounds = async (mode: IDBTransactionMode): Promise<IDBObjectStore> => {
  const store = async () => (await open()).transaction('rounds', mode).objectStore('rounds');
  try { return await store(); } catch { opening = undefined; return store(); } // the browser may drop the connection of a page left in the background
};

/** Resolves only once the transaction is committed. */
const write = async (change: (store: IDBObjectStore) => void): Promise<void> => {
  const store = await rounds('readwrite');
  return new Promise((resolve, reject) => {
    store.transaction.oncomplete = () => resolve();
    store.transaction.onabort = () => reject(store.transaction.error);
    change(store);
  });
};

export const getRound = async (id: string): Promise<Round | undefined> => result((await rounds('readonly')).get(id));

/** Newest first. */
export const allRounds = async (): Promise<Round[]> =>
  (await result<Round[]>((await rounds('readonly')).getAll())).sort(
    (a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt),
  );

export const saveRound = (round: Round): Promise<void> => {
  round.updatedAt = new Date().toISOString();
  return write((store) => store.put(round));
};

/** From a backup: as they were, all or none. */
export const restoreRounds = (list: Round[]): Promise<void> => write((store) => list.forEach((round) => store.put(round)));

export const deleteRound = (id: string): Promise<void> => write((store) => store.delete(id));
