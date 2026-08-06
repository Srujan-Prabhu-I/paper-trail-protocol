import { NextRequest, NextResponse } from 'next/server';
import { getAllAnomalyAlerts, getAllCustodyEvents } from '@/lib/server/store';
import { analyzeEventsServer } from '@/lib/server/anomaly';
import { analyzeCustodyWithGroq } from '@/lib/server/groq';
import { StoredCustodyEvent } from '@/lib/types';

export async function GET() {
  const events = await getAllCustodyEvents();
  const alerts = await getAllAnomalyAlerts();
  return NextResponse.json({ events, alerts });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { events?: StoredCustodyEvent[] };
    const events = body.events ?? (await getAllCustodyEvents()).map((event) => ({
      id: event.id,
      assetId: event.assetId,
      fromOfficialId: event.fromOfficialId,
      toOfficialId: event.toOfficialId,
      timestamp: event.timestamp,
      hash: event.hash,
      previousHash: event.previousHash,
      policy: event.policy,
      signature: JSON.stringify(event.signature),
      signerPublicKey: event.signerPublicKey,
      synced: 1,
      createdAt: event.createdAt,
    }));

    const alerts = analyzeEventsServer(events);
    const analysis = await analyzeCustodyWithGroq(events, alerts);

    return NextResponse.json({ alerts, analysis });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Analysis failed' },
      { status: 500 }
    );
  }
}
