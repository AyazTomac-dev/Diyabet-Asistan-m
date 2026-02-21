/**
 * IndexedDB ile veri saklama yardımcıları
 */

import type { UserProfile, GlucoseReading, MealEntry, InsulinDose } from '../types';

const DB_NAME = 'GlucoPilotDB';
const DB_VERSION = 1;

const STORES = {
  PROFILE: 'profile',
  GLUCOSE: 'glucose',
  MEALS: 'meals',
  DOSES: 'doses',
} as const;

let db: IDBDatabase | null = null;

/** Veritabanını başlat */
export async function initDB(): Promise<IDBDatabase> {
  if (db) return db;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;

      // Profil deposu (tek kayıt)
      if (!database.objectStoreNames.contains(STORES.PROFILE)) {
        database.createObjectStore(STORES.PROFILE, { keyPath: 'id' });
      }

      // Glikoz okumaları (timestamp ile indekslenmiş)
      if (!database.objectStoreNames.contains(STORES.GLUCOSE)) {
        const glucoseStore = database.createObjectStore(STORES.GLUCOSE, {
          keyPath: 'timestamp',
        });
        glucoseStore.createIndex('timestamp', 'timestamp', { unique: true });
      }

      // Öğün girişleri
      if (!database.objectStoreNames.contains(STORES.MEALS)) {
        const mealsStore = database.createObjectStore(STORES.MEALS, {
          keyPath: 'timestamp',
        });
        mealsStore.createIndex('timestamp', 'timestamp', { unique: true });
      }

      // İnsülin dozları
      if (!database.objectStoreNames.contains(STORES.DOSES)) {
        const dosesStore = database.createObjectStore(STORES.DOSES, {
          keyPath: 'timestamp',
        });
        dosesStore.createIndex('timestamp', 'timestamp', { unique: true });
      }
    };
  });
}

/** Kullanıcı profilini kaydet */
export async function saveProfile(profile: UserProfile): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.PROFILE], 'readwrite');
    const store = transaction.objectStore(STORES.PROFILE);
    const request = store.put({ id: 'current', ...profile });
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Kullanıcı profilini yükle */
export async function loadProfile(): Promise<UserProfile | null> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.PROFILE], 'readonly');
    const store = transaction.objectStore(STORES.PROFILE);
    const request = store.get('current');
    request.onsuccess = () => {
      const result = request.result;
      if (result) {
        const { id, ...profile } = result;
        resolve(profile as UserProfile);
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

/** Glikoz okuması ekle */
export async function addGlucoseReading(reading: GlucoseReading): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.GLUCOSE], 'readwrite');
    const store = transaction.objectStore(STORES.GLUCOSE);
    const request = store.add(reading);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Son glikoz okumasını al */
export async function getLatestGlucose(): Promise<GlucoseReading | null> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.GLUCOSE], 'readonly');
    const store = transaction.objectStore(STORES.GLUCOSE);
    const index = store.index('timestamp');
    const request = index.openCursor(null, 'prev');
    request.onsuccess = () => {
      const cursor = request.result;
      resolve(cursor ? cursor.value : null);
    };
    request.onerror = () => reject(request.error);
  });
}

/** Öğün girişi ekle */
export async function addMealEntry(meal: MealEntry): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.MEALS], 'readwrite');
    const store = transaction.objectStore(STORES.MEALS);
    const request = store.add(meal);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Son 3 öğünü al */
export async function getRecentMeals(limit: number = 3): Promise<MealEntry[]> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.MEALS], 'readonly');
    const store = transaction.objectStore(STORES.MEALS);
    const index = store.index('timestamp');
    const request = index.openCursor(null, 'prev');
    const meals: MealEntry[] = [];
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor && meals.length < limit) {
        meals.push(cursor.value);
        cursor.continue();
      } else {
        resolve(meals);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

/** İnsülin dozu ekle */
export async function addInsulinDose(dose: InsulinDose): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.DOSES], 'readwrite');
    const store = transaction.objectStore(STORES.DOSES);
    const request = store.add(dose);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/** Bugünkü toplam insülini al */
export async function getTodayTotalInsulin(): Promise<number> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.DOSES], 'readonly');
    const store = transaction.objectStore(STORES.DOSES);
    const index = store.index('timestamp');
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const request = index.openCursor(IDBKeyRange.lowerBound(todayStart.getTime()));
    let total = 0;
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        if (cursor.value.timestamp >= todayStart.getTime()) {
          total += cursor.value.dose;
        }
        cursor.continue();
      } else {
        resolve(total);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

/** Son 24 saatteki tüm dozları al (IOB hesaplama için) */
export async function getRecentDoses(hours: number = 24): Promise<InsulinDose[]> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STORES.DOSES], 'readonly');
    const store = transaction.objectStore(STORES.DOSES);
    const index = store.index('timestamp');
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    const request = index.openCursor(IDBKeyRange.lowerBound(cutoff));
    const doses: InsulinDose[] = [];
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        doses.push(cursor.value);
        cursor.continue();
      } else {
        resolve(doses);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

/** Profili JSON olarak export et */
export async function exportProfile(): Promise<string> {
  const profile = await loadProfile();
  return JSON.stringify(profile, null, 2);
}

/** Profili JSON'dan import et */
export async function importProfile(json: string): Promise<void> {
  const profile = JSON.parse(json) as UserProfile;
  await saveProfile(profile);
}
