import { NextResponse } from 'next/server';
import { readCloudStore } from '@/lib/server/store';

export async function GET() {
  const store = await readCloudStore();
  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      storage: 'operational',
      crypto: 'operational',
      sync: 'operational',
    },
    counts: {
      officials: store.officials.length,
      assets: store.assets.length,
      events: store.custodyEvents.length,
      alerts: store.anomalyAlerts.length,
    },
  });
}
