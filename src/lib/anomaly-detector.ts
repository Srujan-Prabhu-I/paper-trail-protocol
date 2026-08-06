/**
 * Paper-Trail Protocol — Client-side Anomaly Detection
 */

import { AnomalyAlert, CustodyViolation, StoredCustodyEvent } from './types';

export interface AnomalyRule {
  id: string;
  name: string;
  severity: CustodyViolation['severity'];
  check: (events: StoredCustodyEvent[]) => CustodyViolation[];
}

const ACTIONS: Record<string, string> = {
  'early-access': 'Immediate phone call to Center Superintendent. Document violation for prosecution.',
  'chain-break': 'Immediate investigation. Contact all officials in the chain.',
  'stagnant-custody': 'Contact current custodian. Verify bundle status and integrity.',
  'rapid-transfers': 'Review transfer sequence. Investigate potential collusion.',
  'time-inconsistency': 'Critical security breach. Investigate device tampering.',
};

export class AnomalyDetector {
  private rules: AnomalyRule[] = [
    {
      id: 'early-access',
      name: 'Early Access Attempt',
      severity: 'CRITICAL',
      check: (events) =>
        events
          .filter((e) => new Date(e.timestamp) < new Date(e.policy.custodyOpenEarliest))
          .map((e) => ({
            type: 'EARLY_ACCESS' as const,
            severity: 'CRITICAL' as const,
            message: `Early access at ${new Date(e.timestamp).toLocaleTimeString()}`,
            timestamp: e.timestamp,
            detectedAt: new Date().toISOString(),
          })),
    },
    {
      id: 'time-inconsistency',
      name: 'Time Inconsistency',
      severity: 'CRITICAL',
      check: (events) => {
        const violations: CustodyViolation[] = [];
        for (let i = 1; i < events.length; i++) {
          if (new Date(events[i].timestamp) <= new Date(events[i - 1].timestamp)) {
            violations.push({
              type: 'CAUSAL_VIOLATION',
              severity: 'CRITICAL',
              message: 'Impossible timestamp ordering detected',
              timestamp: events[i].timestamp,
              detectedAt: new Date().toISOString(),
            });
          }
        }
        return violations;
      },
    },
  ];

  analyzeEvents(events: StoredCustodyEvent[]): AnomalyAlert[] {
    const alerts: AnomalyAlert[] = [];
    for (const rule of this.rules) {
      for (const violation of rule.check(events)) {
        alerts.push({
          id: `ALERT-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          ruleId: rule.id,
          ruleName: rule.name,
          severity: rule.severity,
          message: violation.message,
          assetId: events.find((e) => e.timestamp === violation.timestamp)?.assetId ?? 'UNKNOWN',
          timestamp: violation.timestamp,
          recommendedAction: ACTIONS[rule.id] ?? 'Follow standard security protocols.',
        });
      }
    }
    return alerts;
  }
}

export const anomalyDetector = new AnomalyDetector();
export type { AnomalyAlert };
