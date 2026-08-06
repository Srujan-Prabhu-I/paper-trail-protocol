import { CustodyViolation, StoredCustodyEvent } from '@/lib/types';
import { AnomalyAlert } from '@/lib/types';

const EXPECTED_NODES = [
  'PRINTING_PRESS',
  'TRANSIT_VEHICLE',
  'BANK_VAULT',
  'STRONG_ROOM',
  'CLASSROOM',
];

function identifyNode(officialId: string): string {
  if (officialId.includes('PRINTING')) return 'PRINTING_PRESS';
  if (officialId.includes('TRANSIT')) return 'TRANSIT_VEHICLE';
  if (officialId.includes('BANK')) return 'BANK_VAULT';
  if (officialId.includes('STRONG_ROOM')) return 'STRONG_ROOM';
  if (officialId.includes('CLASSROOM')) return 'CLASSROOM';
  return 'UNKNOWN';
}

function violationToAlert(
  violation: CustodyViolation,
  ruleId: string,
  ruleName: string,
  assetId: string
): AnomalyAlert {
  const actions: Record<string, string> = {
    'early-access': 'Immediate phone call to Center Superintendent. Document violation for prosecution.',
    'chain-break': 'Immediate investigation. Contact all officials in the chain.',
    'stagnant-custody': 'Contact current custodian. Verify bundle status and integrity.',
    'rapid-transfers': 'Review transfer sequence. Investigate potential collusion.',
    'time-inconsistency': 'Critical security breach. Investigate device tampering.',
  };

  return {
    id: `ALERT-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    ruleId,
    ruleName,
    severity: violation.severity,
    message: violation.message,
    assetId,
    timestamp: violation.timestamp,
    recommendedAction: actions[ruleId] ?? 'Review incident and follow standard security protocols.',
  };
}

export function analyzeEventsServer(events: StoredCustodyEvent[]): AnomalyAlert[] {
  const alerts: AnomalyAlert[] = [];
  const sorted = [...events].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  for (const event of sorted) {
    const eventTime = new Date(event.timestamp);
    const policyOpening = new Date(event.policy.custodyOpenEarliest);
    if (eventTime < policyOpening) {
      alerts.push(
        violationToAlert(
          {
            type: 'EARLY_ACCESS',
            severity: 'CRITICAL',
            message: `Early access at ${eventTime.toLocaleTimeString()} (window opens ${policyOpening.toLocaleTimeString()})`,
            timestamp: event.timestamp,
            detectedAt: new Date().toISOString(),
          },
          'early-access',
          'Early Access Attempt',
          event.assetId
        )
      );
    }
  }

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const previous = sorted[i - 1];
    const currentNode = identifyNode(current.toOfficialId);
    const previousNode = identifyNode(previous.toOfficialId);
    const nodeIndex = EXPECTED_NODES.indexOf(currentNode);
    const prevNodeIndex = EXPECTED_NODES.indexOf(previousNode);

    if (nodeIndex !== -1 && prevNodeIndex !== -1 && nodeIndex !== prevNodeIndex + 1) {
      alerts.push(
        violationToAlert(
          {
            type: 'CAUSAL_VIOLATION',
            severity: 'CRITICAL',
            message: `Chain break: skipped from ${previousNode} to ${currentNode}`,
            timestamp: current.timestamp,
            detectedAt: new Date().toISOString(),
          },
          'chain-break',
          'Custody Chain Break',
          current.assetId
        )
      );
    }

    const currentTime = new Date(current.timestamp).getTime();
    const previousTime = new Date(previous.timestamp).getTime();
    if (currentTime <= previousTime) {
      alerts.push(
        violationToAlert(
          {
            type: 'CAUSAL_VIOLATION',
            severity: 'CRITICAL',
            message: `Time inconsistency between ${previous.timestamp} and ${current.timestamp}`,
            timestamp: current.timestamp,
            detectedAt: new Date().toISOString(),
          },
          'time-inconsistency',
          'Time Inconsistency',
          current.assetId
        )
      );
    }

    const elapsedMinutes = (currentTime - previousTime) / (1000 * 60);
    if (elapsedMinutes < 5) {
      alerts.push(
        violationToAlert(
          {
            type: 'CAUSAL_VIOLATION',
            severity: 'WARNING',
            message: `Rapid transfer: ${elapsedMinutes.toFixed(1)} min between officials`,
            timestamp: current.timestamp,
            detectedAt: new Date().toISOString(),
          },
          'rapid-transfers',
          'Rapid Sequential Transfers',
          current.assetId
        )
      );
    }
  }

  if (sorted.length > 0) {
    const last = sorted[sorted.length - 1];
    const elapsedMinutes =
      (Date.now() - new Date(last.timestamp).getTime()) / (1000 * 60);
    if (elapsedMinutes > 30) {
      alerts.push(
        violationToAlert(
          {
            type: 'CAUSAL_VIOLATION',
            severity: 'WARNING',
            message: `Bundle stagnant with ${last.toOfficialId} for ${Math.round(elapsedMinutes)} minutes`,
            timestamp: last.timestamp,
            detectedAt: new Date().toISOString(),
          },
          'stagnant-custody',
          'Stagnant Custody',
          last.assetId
        )
      );
    }
  }

  return alerts;
}
