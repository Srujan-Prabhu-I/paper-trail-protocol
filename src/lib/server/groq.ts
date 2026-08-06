import { AnomalyAlert, StoredCustodyEvent } from '@/lib/types';

export interface GroqAnalysis {
  summary: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendations: string[];
  source: 'groq' | 'fallback';
}

export async function analyzeCustodyWithGroq(
  events: StoredCustodyEvent[],
  alerts: AnomalyAlert[]
): Promise<GroqAnalysis> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || events.length === 0) {
    return buildFallbackAnalysis(events, alerts);
  }

  const prompt = `You are a security analyst for exam paper chain-of-custody.
Analyze these custody events and anomaly alerts. Respond in JSON only with keys: summary, riskLevel (LOW|MEDIUM|HIGH|CRITICAL), recommendations (array of strings).

Events: ${JSON.stringify(events.slice(-10))}
Alerts: ${JSON.stringify(alerts.slice(-5))}`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      return buildFallbackAnalysis(events, alerts);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return buildFallbackAnalysis(events, alerts);
    }

    const parsed = JSON.parse(content) as {
      summary?: string;
      riskLevel?: GroqAnalysis['riskLevel'];
      recommendations?: string[];
    };

    return {
      summary: parsed.summary ?? 'Groq analysis completed.',
      riskLevel: parsed.riskLevel ?? 'MEDIUM',
      recommendations: parsed.recommendations ?? [],
      source: 'groq',
    };
  } catch {
    return buildFallbackAnalysis(events, alerts);
  }
}

function buildFallbackAnalysis(
  events: StoredCustodyEvent[],
  alerts: AnomalyAlert[]
): GroqAnalysis {
  const criticalCount = alerts.filter((alert) => alert.severity === 'CRITICAL').length;
  const riskLevel: GroqAnalysis['riskLevel'] =
    criticalCount > 0 ? 'CRITICAL' : alerts.length > 0 ? 'HIGH' : events.length > 0 ? 'LOW' : 'LOW';

  return {
    summary:
      alerts.length > 0
        ? `${alerts.length} anomaly alert(s) detected across ${events.length} custody event(s).`
        : `No anomalies detected in ${events.length} custody event(s). Chain appears compliant.`,
    riskLevel,
    recommendations:
      alerts.length > 0
        ? alerts.slice(0, 3).map((alert) => alert.recommendedAction)
        : ['Continue monitoring custody chain until exam start.'],
    source: 'fallback',
  };
}
