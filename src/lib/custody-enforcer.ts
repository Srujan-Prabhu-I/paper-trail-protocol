/**
 * Paper-Trail Protocol — Custody Enforcement Engine
 */

import {
  checkTimeLockCompliance,
  createHashChain,
  verifyCausalOrdering,
} from './crypto';
import { CustodyPayload, CustodyViolation } from './types';

export interface CustodyTransferResult {
  success: boolean;
  reason?: string;
  violation?: CustodyViolation;
}

export interface CustodyEvent {
  id: string;
  assetId: string;
  fromOfficialId: string;
  toOfficialId: string;
  timestamp: string;
  hash: string;
  previousHash: string;
  policy: CustodyPayload['policy'];
}

export class CustodyEnforcer {
  private custodyEvents = new Map<string, CustodyEvent[]>();

  async enforceCustodyTransfer(
    payload: CustodyPayload,
    witnesses: string[] = []
  ): Promise<CustodyTransferResult> {
    const timeLockCheck = checkTimeLockCompliance(payload.timestamp, payload.policy);
    if (!timeLockCheck.compliant) {
      return this.fail('EARLY_ACCESS', timeLockCheck.reason ?? 'Time-lock violation', payload.timestamp);
    }

    if (witnesses.length < payload.policy.requiredWitnesses) {
      return this.fail(
        'INSUFFICIENT_WITNESSES',
        `Need ${payload.policy.requiredWitnesses} witness(es), have ${witnesses.length}`,
        payload.timestamp
      );
    }

    if (payload.previousHash) {
      const previous = this.getPreviousEvent(payload.assetId);
      if (previous && !verifyCausalOrdering(payload.timestamp, previous.timestamp)) {
        return this.fail(
          'CAUSAL_VIOLATION',
          'Causal ordering violation — timestamp spoofing detected',
          payload.timestamp
        );
      }
    }

    const hash = await createHashChain(
      payload.assetId,
      payload.toOfficialId,
      payload.timestamp,
      payload.previousHash
    );

    this.storeEvent({
      id: `EVENT-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      assetId: payload.assetId,
      fromOfficialId: payload.fromOfficialId,
      toOfficialId: payload.toOfficialId,
      timestamp: payload.timestamp,
      hash,
      previousHash: payload.previousHash ?? '',
      policy: payload.policy,
    });

    return { success: true };
  }

  private fail(
    type: CustodyViolation['type'],
    message: string,
    timestamp: string
  ): CustodyTransferResult {
    return {
      success: false,
      reason: message,
      violation: {
        type,
        severity: 'CRITICAL',
        message,
        timestamp,
        detectedAt: new Date().toISOString(),
      },
    };
  }

  private getPreviousEvent(assetId: string): CustodyEvent | null {
    const events = this.custodyEvents.get(assetId);
    return events?.length ? events[events.length - 1] : null;
  }

  private storeEvent(event: CustodyEvent): void {
    const events = this.custodyEvents.get(event.assetId) ?? [];
    events.push(event);
    this.custodyEvents.set(event.assetId, events);
  }

  getCustodyChain(assetId: string): CustodyEvent[] {
    return this.custodyEvents.get(assetId) ?? [];
  }

  clearCustodyEvents(): void {
    this.custodyEvents.clear();
  }
}

export const custodyEnforcer = new CustodyEnforcer();
export type { CustodyViolation };
