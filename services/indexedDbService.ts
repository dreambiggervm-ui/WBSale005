const DB_NAME = 'WbManagerDB';
const DB_VERSION = 2;
const STORE_FETCHED_DATA = 'fetchedData';
const STORE_REPORT = 'reportData';
const STORE_ANALYTICS = 'analyticsData';

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      const oldVersion = event.oldVersion;

      if (oldVersion < 1) {
        if (!db.objectStoreNames.contains(STORE_FETCHED_DATA)) {
          db.createObjectStore(STORE_FETCHED_DATA);
        }
        if (!db.objectStoreNames.contains(STORE_REPORT)) {
          db.createObjectStore(STORE_REPORT);
        }
        if (!db.objectStoreNames.contains(STORE_ANALYTICS)) {
          db.createObjectStore(STORE_ANALYTICS);
        }
      }

      if (oldVersion < 2) {
        if (db.objectStoreNames.contains(STORE_REPORT)) {
          const reportStore = (event.target as IDBOpenDBRequest).transaction!.objectStore(STORE_REPORT);
          if (!reportStore.indexNames.contains('nm_id')) {
            reportStore.createIndex('nm_id', 'report_data.nm_id', { unique: false });
          }
        }
      }
    };
  });
};

export const dbPut = async <T = unknown>(storeName: string, key: string, value: T): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.put(value, key);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
    request.onerror = () => reject(request.error);
  });
};

export const dbGet = async <T = unknown>(storeName: string, key: string): Promise<T | undefined> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.get(key);

    request.onsuccess = () => {
      db.close();
      resolve(request.result as T | undefined);
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
};

export const dbDelete = async (storeName: string, key: string): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.delete(key);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
    request.onerror = () => reject(request.error);
  });
};