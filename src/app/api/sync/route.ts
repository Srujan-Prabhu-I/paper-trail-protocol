import { NextResponse } from 'next/server';
import {
  addAnomalyAlerts,
  addCustodyEvent,
  upsertAsset,
  upsertOfficial,
} from '@/lib/server/store';
import { analyzeEventsServer } from '@/lib/server/anomaly';
import { StoredCustodyEvent } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      events?: StoredCustodyEvent[];
      official?: {
        id: string;
        name: string;
        role: string;
        publicKeyJwk: StoredCustodyEvent['signerPublicKey'];
        centerId: string;
      };
      asset?: {
        assetId: string;
        currentCustodian: string;
        policy: StoredCustodyEvent['policy'];
        centerId?: string;
        examId?: string;
      };
    };

    if (!body.events && !body.official && !body.asset) {
      return NextResponse.json({ error: 'No payload provided' }, { status: 400 });
    }

    const syncedIds: string[] = [];
    const failedIds: string[] = [];

    if (body.official?.id) {
      await upsertOfficial({
        id: body.official.id,
        name: body.official.name ?? 'Unknown',
        role: body.official.role ?? 'INVIGILATOR',
        publicKeyJwk: body.official.publicKeyJwk ?? {},
        centerId: body.official.centerId ?? 'CENTER-001',
        createdAt: new Date().toISOString(),
      });
    }

    if (body.asset?.assetId) {
      const now = new Date().toISOString();
      await upsertAsset({
        id: `ASSET-${body.asset.assetId}`,
        examId: body.asset.examId ?? 'NEET-2026',
        centerId: body.asset.centerId ?? 'CENTER-001',
        assetId: body.asset.assetId,
        currentCustodian: body.asset.currentCustodian,
        policy: body.asset.policy,
        status: 'IN_TRANSIT',
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const event of body.events ?? []) {
      if (!event.id || !event.assetId || !event.hash) {
        failedIds.push(event.id ?? 'unknown');
        continue;
      }
      try {
        await addCustodyEvent({
          id: event.id,
          assetId: event.assetId,
          fromOfficialId: event.fromOfficialId,
          toOfficialId: event.toOfficialId,
          timestamp: event.timestamp,
          hash: event.hash,
          previousHash: event.previousHash ?? '',
          signature: JSON.parse(event.signature),
          signerPublicKey: event.signerPublicKey,
          policy: event.policy,
          createdAt: event.createdAt ?? new Date().toISOString(),
        });
        syncedIds.push(event.id);
      } catch {
        failedIds.push(event.id);
      }
    }

    const allAlerts = analyzeEventsServer(body.events ?? []);
    await addAnomalyAlerts(allAlerts);

    return NextResponse.json({
      success: failedIds.length === 0,
      syncedIds,
      failedIds,
      alerts: allAlerts,
      syncedEvents: syncedIds.length,
      failedEvents: failedIds.length,
      lastSyncTime: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Sync failed' },
      { status: 500 }
    );
  }
}
