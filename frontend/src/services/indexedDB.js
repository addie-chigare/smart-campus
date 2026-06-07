const DB_NAME = 'smart-campus-offline-db';
const DB_VERSION = 1;
const STORE_ATTENDANCE = 'unsynced-attendance';
const STORE_MARKS = 'unsynced-marks';

// Initialize the database
const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Store attendance sheets waiting to sync
      if (!db.objectStoreNames.contains(STORE_ATTENDANCE)) {
        db.createObjectStore(STORE_ATTENDANCE, { keyPath: 'tempId', autoIncrement: true });
      }

      // Store marks waiting to sync
      if (!db.objectStoreNames.contains(STORE_MARKS)) {
        db.createObjectStore(STORE_MARKS, { keyPath: 'tempId', autoIncrement: true });
      }
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = (event) => {
      reject(`Database error: ${event.target.errorCode}`);
    };
  });
};

// Generic helper to get all items from a store
const getAllItems = async (storeName) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Generic helper to add an item
const addItem = async (storeName, item) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.add(item);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Generic helper to delete an item
const deleteItem = async (storeName, id) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// Attendance Exports
export const getUnsyncedAttendance = () => getAllItems(STORE_ATTENDANCE);
export const saveUnsyncedAttendance = (attendance) => addItem(STORE_ATTENDANCE, { ...attendance, timestamp: Date.now() });
export const deleteUnsyncedAttendance = (id) => deleteItem(STORE_ATTENDANCE, id);

// Marks Exports
export const getUnsyncedMarks = () => getAllItems(STORE_MARKS);
export const saveUnsyncedMarks = (marks) => addItem(STORE_MARKS, { ...marks, timestamp: Date.now() });
export const deleteUnsyncedMarks = (id) => deleteItem(STORE_MARKS, id);
