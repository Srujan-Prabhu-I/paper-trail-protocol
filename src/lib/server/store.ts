import { promises as fs } from 'fs';
import path from 'path';
import {
  AnomalyAlert,
  CloudAsset,
  CloudCustodyEvent,
  CloudOfficial,
} from '@/lib/types';

export interface CloudStore {
  officials: CloudOfficial[];
  assets: CloudAsset[];
  custodyEvents: CloudCustodyEvent[];
  anomalyAlerts: AnomalyAlert[];
}

const DEFAULT_STORE: CloudStore = {
  officials: [],
  assets: [],
  custodyEvents: [],
  anomalyAlerts: [],
};

const STORE_PATH = path.join(process.cwd(), 'data', 'cloud-store.json');

async function ensureStoreFile(): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    await fs.writeFile(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2));
  }
}

export async function readCloudStore(): Promise<CloudStore> {
  await ensureStoreFile();
  const raw = await fs.readFile(STORE_PATH, 'utf-8');
  return JSON.parse(raw) as CloudStore;
}

export async function writeCloudStore(store: CloudStore): Promise<void> {
  await ensureStoreFile();
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

export async function upsertOfficial(official: CloudOfficial): Promise<void> {
  const store = await readCloudStore();
  const index = store.officials.findIndex((item) => item.id === official.id);
  if (index >= 0) {
    store.officials[index] = official;
  } else {
    store.officials.push(official);
  }
  await writeCloudStore(store);
}

export async function upsertAsset(asset: CloudAsset): Promise<void> {
  const store = await readCloudStore();
  const index = store.assets.findIndex((item) => item.assetId === asset.assetId);
  if (index >= 0) {
    store.assets[index] = asset;
  } else {
    store.assets.push(asset);
  }
  await writeCloudStore(store);
}

export async function addCustodyEvent(event: CloudCustodyEvent): Promise<void> {
  const store = await readCloudStore();
  if (store.custodyEvents.some((item) => item.id === event.id)) {
    return;
  }
  store.custodyEvents.push(event);
  await writeCloudStore(store);
}

export async function addAnomalyAlerts(alerts: AnomalyAlert[]): Promise<void> {
  if (alerts.length === 0) return;
  const store = await readCloudStore();
  for (const alert of alerts) {
    if (!store.anomalyAlerts.some((item) => item.id === alert.id)) {
      store.anomalyAlerts.push(alert);
    }
  }
  await writeCloudStore(store);
}

export async function getAllCustodyEvents(): Promise<CloudCustodyEvent[]> {
  const store = await readCloudStore();
  return store.custodyEvents.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

export async function getCustodyEventsByAsset(assetId: string): Promise<CloudCustodyEvent[]> {
  const events = await getAllCustodyEvents();
  return events.filter((event) => event.assetId === assetId);
}

export async function getAllAnomalyAlerts(): Promise<AnomalyAlert[]> {
  const store = await readCloudStore();
  return store.anomalyAlerts.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}
