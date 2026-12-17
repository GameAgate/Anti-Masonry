import { SaveData, SaveSlotSummary } from '../types/game';
import { validateSaveData } from '../game/formulas';

const DB_NAME = 'shihe_chronicles_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const ACTIVE_SLOT_KEY = 'shihe_active_slot';
const FALLBACK_PREFIX = 'shihe_save_';

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveGameToSlot(save: SaveData): Promise<SaveData> {
  const stamped: SaveData = {
    ...save,
    updatedAt: Date.now(),
  };

  try {
    window.localStorage.setItem(FALLBACK_PREFIX + stamped.slotId, JSON.stringify(stamped));
    window.localStorage.setItem(ACTIVE_SLOT_KEY, stamped.slotId);
  } catch {
    // ignore localStorage quota errors
  }

  const db = await openDatabase();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(stamped);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  }

  return stamped;
}

export async function loadGameFromSlot(slotId: string): Promise<SaveData | null> {
  const db = await openDatabase();
  if (db) {
    const idbData = await new Promise<SaveData | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(slotId);
        req.onsuccess = () => {
          db.close();
          resolve(validateSaveData(req.result));
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
    if (idbData) {
      try {
        window.localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
      } catch {
        // ignore
      }
      return idbData;
    }
  }

  try {
    const raw = window.localStorage.getItem(FALLBACK_PREFIX + slotId);
    if (!raw) return null;
    const parsed = validateSaveData(JSON.parse(raw));
    if (parsed) {
      window.localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function listAllSaves(): Promise<SaveSlotSummary[]> {
  const slotIds = ['slot-1', 'slot-2', 'slot-3'];
  const map = new Map<string, SaveData>();

  const db = await openDatabase();
  if (db) {
    const allIdb = await new Promise<SaveData[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          db.close();
          const valid = (Array.isArray(req.result) ? req.result : [])
            .map((item) => validateSaveData(item))
            .filter((item): item is SaveData => item !== null);
          resolve(valid);
        };
        req.onerror = () => {
          db.close();
          resolve([]);
        };
      } catch {
        db.close();
        resolve([]);
      }
    });
    for (const s of allIdb) {
      map.set(s.slotId, s);
    }
  }

  for (const slotId of slotIds) {
    if (!map.has(slotId)) {
      try {
        const raw = window.localStorage.getItem(FALLBACK_PREFIX + slotId);
        if (raw) {
          const parsed = validateSaveData(JSON.parse(raw));
          if (parsed) map.set(slotId, parsed);
        }
      } catch {
        // ignore
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((s) => ({
      slotId: s.slotId,
      commanderName: s.commanderName,
      continent: s.continent,
      leaderId: s.leaderId,
      playerLevel: s.playerLevel,
      clearedCount: Object.keys(s.clearedStages).length,
      liberatedCount: s.liberatedRegions.length,
      fisherUnlocked: s.fisherUnlocked,
      glukaUnlocked: s.glukaUnlocked,
      verdoUnlocked: s.verdoUnlocked,
      nanpingUnlocked: s.nanpingUnlocked,
      yuannanUnlocked: s.yuannanUnlocked,
      jiuhuUnlocked: s.jiuhuUnlocked,
      yutianUnlocked: s.yutianUnlocked,
      suiyueUnlocked: s.suiyueUnlocked,
      sakuragaokaUnlocked: s.sakuragaokaUnlocked,
      tanbetsuUnlocked: s.tanbetsuUnlocked,
      yakaUnlocked: s.yakaUnlocked,
      gameCompleted: s.gameCompleted,
      updatedAt: s.updatedAt,
    }));
}

export async function deleteSaveSlot(slotId: string): Promise<void> {
  try {
    window.localStorage.removeItem(FALLBACK_PREFIX + slotId);
    if (window.localStorage.getItem(ACTIVE_SLOT_KEY) === slotId) {
      window.localStorage.removeItem(ACTIVE_SLOT_KEY);
    }
  } catch {
    // ignore
  }

  const db = await openDatabase();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(slotId);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  }
}

export async function loadMostRecentSave(): Promise<SaveData | null> {
  try {
    const activeSlot = window.localStorage.getItem(ACTIVE_SLOT_KEY);
    if (activeSlot) {
      const loaded = await loadGameFromSlot(activeSlot);
      if (loaded) return loaded;
    }
  } catch {
    // ignore
  }

  const summaries = await listAllSaves();
  if (summaries.length === 0) return null;
  return loadGameFromSlot(summaries[0].slotId);
}

export function exportSaveJson(save: SaveData): string {
  return JSON.stringify(save, null, 2);
}

export function importSaveJson(jsonText: string, targetSlotId?: string): SaveData | null {
  try {
    const parsed = JSON.parse(jsonText);
    const validated = validateSaveData(parsed);
    if (!validated) return null;
    if (targetSlotId) {
      validated.slotId = targetSlotId;
    }
    validated.updatedAt = Date.now();
    return validated;
  } catch {
    return null;
  }
}
