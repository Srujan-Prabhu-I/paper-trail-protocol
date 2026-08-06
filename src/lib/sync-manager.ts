/**
 * Paper-Trail Protocol — Sync Manager
 * Offline IndexedDB → cloud API pipeline
 */

import { offlineStorage } from './offline-storage';
import { SyncResult, SyncStatus } from './types';

export class SyncManager {
  private isOnline = true;
  private isSyncing = false;
  private lastSyncTime: string | null = null;
  private syncInterval: ReturnType<typeof setInterval> | null = null;
  private onlineListeners: Array<(isOnline: boolean) => void> = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.isOnline = navigator.onLine;
      window.addEventListener('online', () => this.handleOnlineChange(true));
      window.addEventListener('offline', () => this.handleOnlineChange(false));
    }
  }

  private handleOnlineChange(isOnline: boolean): void {
    this.isOnline = isOnline;
    this.onlineListeners.forEach((listener) => listener(isOnline));
    if (isOnline) {
      void this.syncPendingEvents();
    }
  }

  onOnlineStatusChange(listener: (isOnline: boolean) => void): void {
    this.onlineListeners.push(listener);
  }

  async syncPendingEvents(officialMeta?: {
    id: string;
    name: string;
    role: string;
    publicKeyJwk: object;
    centerId: string;
  }): Promise<SyncResult> {
    if (!this.isOnline || this.isSyncing) {
      return this.emptyResult(false);
    }

    this.isSyncing = true;

    try {
      const unsyncedEvents = await offlineStorage.getUnsyncedEvents();
      if (unsyncedEvents.length === 0) {
        this.lastSyncTime = new Date().toISOString();
        return this.emptyResult(true);
      }

      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          events: unsyncedEvents,
          official: officialMeta,
        }),
      });

      if (!response.ok) {
        throw new Error('Sync API failed');
      }

      const result = (await response.json()) as {
        syncedIds: string[];
        failedIds: string[];
        alerts: SyncResult['alerts'];
        lastSyncTime: string;
      };

      for (const id of result.syncedIds) {
        await offlineStorage.markEventAsSynced(id);
      }

      this.lastSyncTime = result.lastSyncTime;

      return {
        success: result.failedIds.length === 0,
        syncedEvents: result.syncedIds.length,
        failedEvents: result.failedIds.length,
        violations: [],
        alerts: result.alerts ?? [],
        lastSyncTime: result.lastSyncTime,
      };
    } catch {
      return this.emptyResult(false);
    } finally {
      this.isSyncing = false;
    }
  }

  async getSyncStatus(): Promise<SyncStatus> {
    const pendingSyncCount = (await offlineStorage.getUnsyncedEvents()).length;
    return {
      isOnline: this.isOnline,
      lastSyncTime: this.lastSyncTime,
      pendingSyncCount,
      isSyncing: this.isSyncing,
    };
  }

  startAutoSync(intervalMs = 30000): void {
    if (this.syncInterval) clearInterval(this.syncInterval);
    this.syncInterval = setInterval(() => {
      if (this.isOnline && !this.isSyncing) {
        void this.syncPendingEvents();
      }
    }, intervalMs);
  }

  stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  async forceSync(officialMeta?: Parameters<SyncManager['syncPendingEvents']>[0]): Promise<SyncResult> {
    return this.syncPendingEvents(officialMeta);
  }

  private emptyResult(success: boolean): SyncResult {
    return {
      success,
      syncedEvents: 0,
      failedEvents: 0,
      violations: [],
      alerts: [],
      lastSyncTime: this.lastSyncTime ?? new Date().toISOString(),
    };
  }
}

export const syncManager = new SyncManager();
export type { SyncResult, SyncStatus };
