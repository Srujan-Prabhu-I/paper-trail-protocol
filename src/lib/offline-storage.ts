/**
 * Paper-Trail Protocol — Offline Storage (IndexedDB / Dexie)
 */

import Dexie, { Table } from 'dexie';
import { CustodyPolicy, JsonWebKey, StoredCustodyEvent } from './types';

export interface CustodyEvent {
  id: string;
  assetId: string;
  fromOfficialId: string;
  toOfficialId: string;
  timestamp: string;
  hash: string;
  previousHash: string;
  policy: CustodyPolicy;
}

export interface StoredKeyPair {
  id: string;
  officialId: string;
  publicKey: JsonWebKey;
  privateKey: string;
  createdAt: string;
}

export interface StoredAsset {
  id: string;
  assetId: string;
  currentCustodian: string;
  policy: CustodyPolicy;
  status: 'IN_TRANSIT' | 'SECURE' | 'COMPROMISED';
  createdAt: string;
  updatedAt: string;
}

class PaperTrailDatabase extends Dexie {
  keyPairs!: Table<StoredKeyPair, string>;
  custodyEvents!: Table<StoredCustodyEvent, string>;
  assets!: Table<StoredAsset, string>;

  constructor() {
    super('PaperTrailDB');
    this.version(1).stores({
      keyPairs: 'id, officialId, createdAt',
      custodyEvents: 'id, assetId, timestamp, synced, createdAt',
      assets: 'id, assetId, currentCustodian, status, updatedAt',
    });
  }
}

const db = new PaperTrailDatabase();

export class OfflineStorage {
  async storeKeyPair(
    officialId: string,
    publicKey: JsonWebKey,
    privateKeyJwk: JsonWebKey
  ): Promise<void> {
    await db.keyPairs.put({
      id: `KEY-${officialId}`,
      officialId,
      publicKey,
      privateKey: JSON.stringify(privateKeyJwk),
      createdAt: new Date().toISOString(),
    });
  }

  async getKeyPair(officialId: string): Promise<StoredKeyPair | undefined> {
    return db.keyPairs.get(`KEY-${officialId}`);
  }

  async storeCustodyEvent(
    event: CustodyEvent,
    signature: string,
    signerPublicKey: JsonWebKey
  ): Promise<void> {
    await db.custodyEvents.put({
      ...event,
      signature,
      signerPublicKey,
      synced: 0,
      createdAt: new Date().toISOString(),
    });
  }

  async getUnsyncedEvents(): Promise<StoredCustodyEvent[]> {
    return db.custodyEvents.where('synced').equals(0).toArray();
  }

  async markEventAsSynced(eventId: string): Promise<void> {
    await db.custodyEvents.update(eventId, { synced: 1 });
  }

  async getCustodyChain(assetId: string): Promise<StoredCustodyEvent[]> {
    return db.custodyEvents.where('assetId').equals(assetId).sortBy('timestamp');
  }

  async storeAsset(
    assetId: string,
    currentCustodian: string,
    policy: CustodyPolicy
  ): Promise<void> {
    const now = new Date().toISOString();
    await db.assets.put({
      id: `ASSET-${assetId}`,
      assetId,
      currentCustodian,
      policy,
      status: 'IN_TRANSIT',
      createdAt: now,
      updatedAt: now,
    });
  }

  async getAsset(assetId: string): Promise<StoredAsset | undefined> {
    return db.assets.get(`ASSET-${assetId}`);
  }

  async updateAssetCustody(
    assetId: string,
    newCustodian: string,
    status: StoredAsset['status']
  ): Promise<void> {
    await db.assets.update(`ASSET-${assetId}`, {
      currentCustodian: newCustodian,
      status,
      updatedAt: new Date().toISOString(),
    });
  }

  async getAllAssets(): Promise<StoredAsset[]> {
    return db.assets.toArray();
  }

  async clearAll(): Promise<void> {
    await db.keyPairs.clear();
    await db.custodyEvents.clear();
    await db.assets.clear();
  }
}

export const offlineStorage = new OfflineStorage();
export type { StoredCustodyEvent };
