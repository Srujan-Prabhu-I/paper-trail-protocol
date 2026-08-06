import { NextResponse } from 'next/server';
import {
  getAllAnomalyAlerts,
  getAllCustodyEvents,
  readCloudStore,
} from '@/lib/server/store';

export async function GET() {
  const store = await readCloudStore();
  const events = await getAllCustodyEvents();
  const alerts = await getAllAnomalyAlerts();

  const stats = {
    totalOfficials: store.officials.length,
    totalAssets: store.assets.length,
    totalEvents: events.length,
    criticalAlerts: alerts.filter((alert) => alert.severity === 'CRITICAL').length,
    warningAlerts: alerts.filter((alert) => alert.severity === 'WARNING').length,
  };

  return NextResponse.json({ events, alerts, assets: store.assets, stats });
}
