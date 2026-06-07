import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import {
  getUnsyncedAttendance,
  deleteUnsyncedAttendance,
  getUnsyncedMarks,
  deleteUnsyncedMarks
} from '../services/indexedDB';

export const SyncContext = createContext();

export const SyncProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncLogs, setSyncLogs] = useState([]);

  const addLog = (message) => {
    setSyncLogs((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  // Sync attendance records to server
  const syncAttendance = async () => {
    try {
      const unsynced = await getUnsyncedAttendance();
      if (unsynced.length === 0) return;

      addLog(`Found ${unsynced.length} offline attendance sheets. Syncing...`);
      for (const item of unsynced) {
        // Send to server
        await axios.post('/api/attendance/mark', {
          date: item.date,
          class: item.class,
          division: item.division,
          records: item.records
        });
        // Delete from local DB
        await deleteUnsyncedAttendance(item.tempId);
      }
      addLog(`Synced all offline attendance sheets successfully.`);
    } catch (err) {
      console.error('Failed to sync attendance', err);
      addLog(`Attendance sync paused: ${err.message}`);
      throw err;
    }
  };

  // Sync marks records to server
  const syncMarks = async () => {
    try {
      const unsynced = await getUnsyncedMarks();
      if (unsynced.length === 0) return;

      addLog(`Found ${unsynced.length} offline marks sheets. Syncing...`);
      for (const item of unsynced) {
        await axios.post('/api/marks/enter', {
          studentId: item.studentId,
          examId: item.examId,
          subjectMarks: item.subjectMarks
        });
        await deleteUnsyncedMarks(item.tempId);
      }
      addLog(`Synced all offline marks sheets successfully.`);
    } catch (err) {
      console.error('Failed to sync marks', err);
      addLog(`Marks sync paused: ${err.message}`);
      throw err;
    }
  };

  // Trigger full sync
  const triggerSync = async () => {
    if (!navigator.onLine) return;
    setIsSyncing(true);
    try {
      await syncAttendance();
      await syncMarks();
    } catch (err) {
      console.error('Sync failed', err);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      addLog('Connection restored. Triggering automatic synchronization...');
      triggerSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
      addLog('Device went offline. Subsequent logs will be queued locally.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check and sync
    if (navigator.onLine) {
      triggerSync();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <SyncContext.Provider value={{ isOnline, isSyncing, syncLogs, triggerSync }}>
      {children}
    </SyncContext.Provider>
  );
};
