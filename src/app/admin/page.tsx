'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/site-shell';
import { AnomalyAlert, CloudAsset, CloudCustodyEvent } from '@/lib/types';

interface AdminData {
  events: CloudCustodyEvent[];
  alerts: AnomalyAlert[];
  assets: CloudAsset[];
  stats: {
    totalOfficials: number;
    totalAssets: number;
    totalEvents: number;
    criticalAlerts: number;
    warningAlerts: number;
  };
}

interface GroqAnalysis {
  summary: string;
  riskLevel: string;
  recommendations: string[];
  source: string;
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: 'red' | 'amber' | 'emerald';
}) {
  const colors = {
    red: 'text-red-400',
    amber: 'text-amber-400',
    emerald: 'text-emerald-400',
  };
  return (
    <div className="glass rounded-2xl p-5">
      <div className={`text-3xl font-bold ${accent ? colors[accent] : 'text-white'}`}>{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wider text-zinc-500">{label}</div>
    </div>
  );
}

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [analysis, setAnalysis] = useState<GroqAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  async function loadAdmin() {
    const response = await fetch('/api/admin');
    const json = (await response.json()) as AdminData;
    setData(json);
    setLoading(false);
  }

  async function runAnalysis() {
    setAnalyzing(true);
    try {
      const response = await fetch('/api/anomalies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = (await response.json()) as { analysis: GroqAnalysis; alerts: AnomalyAlert[] };
      setAnalysis(json.analysis);
      if (data) setData({ ...data, alerts: json.alerts });
    } finally {
      setAnalyzing(false);
    }
  }

  useEffect(() => {
    void loadAdmin();
    const interval = setInterval(() => void loadAdmin(), 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <AppShell
      active="/admin"
      title="Admin Overview"
      subtitle="National exam custody monitoring and intelligence"
    >
      <div className="mb-8 flex flex-wrap items-center justify-end gap-3">
        <button type="button" onClick={() => void loadAdmin()} className="btn-secondary py-2 text-xs">
          Refresh data
        </button>
        <button
          type="button"
          onClick={() => void runAnalysis()}
          disabled={analyzing}
          className="btn-primary py-2 text-xs disabled:opacity-50"
        >
          {analyzing ? 'Analyzing…' : 'Run intelligence analysis'}
        </button>
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center py-24">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-400" />
        </div>
      ) : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Officials" value={data?.stats.totalOfficials ?? 0} />
            <StatCard label="Active bundles" value={data?.stats.totalAssets ?? 0} />
            <StatCard label="Custody events" value={data?.stats.totalEvents ?? 0} accent="emerald" />
            <StatCard label="Critical alerts" value={data?.stats.criticalAlerts ?? 0} accent="red" />
            <StatCard label="Warnings" value={data?.stats.warningAlerts ?? 0} accent="amber" />
          </div>

          {analysis && (
            <div className="glass mb-8 rounded-2xl border border-purple-500/20 p-6">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-white">Intelligence brief</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    analysis.riskLevel === 'CRITICAL'
                      ? 'bg-red-500/20 text-red-300'
                      : analysis.riskLevel === 'HIGH'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {analysis.riskLevel} risk
                </span>
              </div>
              <p className="text-sm leading-relaxed text-zinc-300">{analysis.summary}</p>
              {analysis.recommendations.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {analysis.recommendations.map((rec, i) => (
                    <li key={i} className="flex gap-2 text-sm text-zinc-400">
                      <span className="text-emerald-500">→</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass rounded-2xl p-6">
              <h3 className="mb-1 text-lg font-semibold text-white">Custody timeline</h3>
              <p className="mb-5 text-sm text-zinc-500">Synced events across all centers</p>
              {!data?.events.length ? (
                <p className="py-12 text-center text-sm text-zinc-600">No events synced yet</p>
              ) : (
                <div className="max-h-[420px] space-y-2 overflow-y-auto">
                  {data.events.map((event) => (
                    <div
                      key={event.id}
                      className="rounded-xl border border-white/5 bg-white/[0.02] p-4 transition hover:border-white/10"
                    >
                      <div className="font-mono text-sm text-emerald-300">{event.assetId}</div>
                      <div className="mt-1 text-xs text-zinc-400">
                        {event.fromOfficialId.slice(0, 14)}… → {event.toOfficialId.slice(0, 14)}…
                      </div>
                      <div className="mt-2 text-xs text-zinc-600">
                        {new Date(event.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass rounded-2xl p-6">
              <h3 className="mb-1 text-lg font-semibold text-white">Anomaly alerts</h3>
              <p className="mb-5 text-sm text-zinc-500">Flagged violations requiring action</p>
              {!data?.alerts.length ? (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-500/10 bg-emerald-500/5 px-4 py-8 justify-center">
                  <div className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-sm text-emerald-300/80">No active alerts</span>
                </div>
              ) : (
                <div className="max-h-[420px] space-y-3 overflow-y-auto">
                  {data.alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`rounded-xl border p-4 ${
                        alert.severity === 'CRITICAL'
                          ? 'border-red-500/20 bg-red-500/5'
                          : 'border-amber-500/20 bg-amber-500/5'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-white">{alert.ruleName}</span>
                        <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                          {alert.severity}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-zinc-400">{alert.message}</p>
                      <p className="mt-2 text-xs text-zinc-600">{alert.recommendedAction}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
