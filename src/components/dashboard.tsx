'use client';

import { QRCode } from 'react-qr-code';
import { SignedCustodyTransfer } from '@/lib/types';

function severityStyle(severity: string) {
  if (severity === 'CRITICAL')
    return 'border-red-500/30 bg-red-500/5 text-red-200';
  if (severity === 'WARNING')
    return 'border-amber-500/30 bg-amber-500/5 text-amber-200';
  return 'border-blue-500/30 bg-blue-500/5 text-blue-200';
}

function Card({
  title,
  subtitle,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`glass rounded-2xl p-6 ${className}`}>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function StatusBar({
  isOnline,
  officialId,
  currentTime,
  pendingSync,
  isSyncing,
  onSync,
}: {
  isOnline: boolean;
  officialId: string;
  currentTime: string;
  pendingSync: number;
  isSyncing: boolean;
  onSync: () => void;
}) {
  return (
    <div className="glass mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4">
      <div className="flex flex-wrap items-center gap-5 text-sm">
        <span className={`flex items-center gap-2 ${isOnline ? 'text-emerald-400' : 'text-red-400'}`}>
          <span
            className={`relative flex h-2 w-2 ${isOnline ? 'text-emerald-400' : 'text-red-400'}`}
          >
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-40 ${
                isOnline ? 'bg-emerald-400' : 'bg-red-400'
              }`}
            />
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isOnline ? 'bg-emerald-400' : 'bg-red-400'
              }`}
            />
          </span>
          {isOnline ? 'Connected' : 'Offline mode'}
        </span>
        <div className="h-4 w-px bg-white/10" />
        <span className="text-zinc-500">
          ID{' '}
          <span className="font-mono text-xs text-zinc-300">
            {officialId ? `${officialId.slice(0, 18)}…` : '—'}
          </span>
        </span>
        <div className="h-4 w-px bg-white/10" />
        <span className="font-mono text-zinc-300">{currentTime}</span>
      </div>
      <div className="flex items-center gap-4">
        {pendingSync > 0 && (
          <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-400">
            {pendingSync} pending
          </span>
        )}
        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          className="btn-primary px-5 py-2 text-xs disabled:opacity-50"
        >
          {isSyncing ? 'Syncing…' : 'Sync now'}
        </button>
      </div>
    </div>
  );
}

export function IdentityPanel({
  officialId,
  hasKeyPair,
}: {
  officialId: string;
  hasKeyPair: boolean;
}) {
  return (
    <div className="glass mb-6 grid gap-4 rounded-2xl p-5 sm:grid-cols-3">
      {[
        { label: 'Device identity', value: officialId || 'Initializing…', mono: true },
        {
          label: 'Cryptographic key',
          value: hasKeyPair ? 'ECDSA P-256 active' : 'Generating…',
          accent: hasKeyPair,
        },
        { label: 'Local vault', value: 'Encrypted offline store' },
      ].map((item) => (
        <div key={item.label}>
          <div className="text-xs uppercase tracking-wider text-zinc-500">{item.label}</div>
          <div
            className={`mt-1 text-sm font-medium ${
              item.mono ? 'font-mono text-emerald-300/90' : 'text-white'
            } ${item.accent === false ? 'text-amber-400' : ''}`}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CustodyPanel({
  assetId,
  onAssetIdChange,
  officialName,
  onOfficialNameChange,
  witnesses,
  onCreateAsset,
  onTransfer,
  onGenerateQr,
  onAddWitness,
}: {
  assetId: string;
  onAssetIdChange: (value: string) => void;
  officialName: string;
  onOfficialNameChange: (value: string) => void;
  witnesses: string[];
  onCreateAsset: () => void;
  onTransfer: () => void;
  onGenerateQr: () => void;
  onAddWitness: () => void;
}) {
  return (
    <Card title="Custody operations" subtitle="Manage bundles and initiate secure transfers">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Official name
          </label>
          <input
            value={officialName}
            onChange={(e) => onOfficialNameChange(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-500">
            Bundle ID
          </label>
          <input
            value={assetId}
            onChange={(e) => onAssetIdChange(e.target.value)}
            placeholder="BUNDLE-XXXXX"
            className="input-field font-mono"
          />
        </div>
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          <button type="button" onClick={onCreateAsset} className="btn-primary py-3 text-sm">
            Create bundle
          </button>
          <button type="button" onClick={onAddWitness} className="btn-secondary py-3 text-sm">
            Add witness · {witnesses.length}
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onTransfer}
            disabled={!assetId}
            className="rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-white transition hover:bg-white/10 disabled:opacity-30"
          >
            Transfer custody
          </button>
          <button
            type="button"
            onClick={onGenerateQr}
            disabled={!assetId}
            className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 py-3 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/15 disabled:opacity-30"
          >
            Generate QR handover
          </button>
        </div>
      </div>
    </Card>
  );
}

export function QRPanel({ qrData, visible }: { qrData: string; visible: boolean }) {
  if (!visible || !qrData) return null;
  return (
    <Card title="Handover QR" subtitle="Scan on receiving device — no network required" className="mt-6">
      <div className="flex flex-col items-center">
        <div className="rounded-2xl bg-white p-4 shadow-2xl shadow-black/50">
          <QRCode value={qrData} size={200} />
        </div>
      </div>
    </Card>
  );
}

export function QRReceivePanel({
  qrInput,
  onQrInputChange,
  onReceive,
}: {
  qrInput: string;
  onQrInputChange: (value: string) => void;
  onReceive: () => void;
}) {
  return (
    <Card title="Receive custody" subtitle="Paste signed payload to verify and accept offline" className="mt-6">
      <textarea
        value={qrInput}
        onChange={(e) => onQrInputChange(e.target.value)}
        placeholder="Paste signed QR payload…"
        rows={4}
        className="input-field font-mono text-xs"
      />
      <button type="button" onClick={onReceive} className="btn-primary mt-3 w-full py-2.5 text-sm">
        Verify signature & accept
      </button>
    </Card>
  );
}

export function TimelinePanel({ events }: { events: SignedCustodyTransfer[] }) {
  return (
    <Card title="Custody chain" subtitle="Immutable hash-linked event log">
      {events.length === 0 ? (
        <div className="py-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/5">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-zinc-600">
              <path d="M12 8v4l3 3M12 22a10 10 0 110-20 10 10 0 010 20z" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>
          <p className="text-sm text-zinc-500">No events recorded yet</p>
        </div>
      ) : (
        <div className="relative max-h-96 space-y-0 overflow-y-auto pl-4">
          <div className="absolute bottom-2 left-[7px] top-2 w-px bg-gradient-to-b from-emerald-500/50 to-transparent" />
          {events.map((event, index) => (
            <div key={`${event.hash}-${index}`} className="relative pb-4 pl-6">
              <div className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-emerald-400 bg-[#030712]" />
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <div className="font-mono text-sm text-emerald-300">{event.payload.assetId}</div>
                <div className="mt-1 text-xs text-zinc-400">
                  {event.payload.fromOfficialId.slice(0, 16)}… →{' '}
                  {event.payload.toOfficialId.slice(0, 16)}…
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-zinc-600">
                  <span>{new Date(event.payload.timestamp).toLocaleString()}</span>
                  <span className="font-mono">{event.hash.slice(0, 12)}…</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export function AlertsPanel({
  alerts,
  message,
  onDismiss,
}: {
  alerts: Array<{
    ruleName: string;
    severity: string;
    message: string;
    recommendedAction: string;
    timestamp: string;
  }>;
  message: string | null;
  onDismiss: () => void;
}) {
  return (
    <Card title="Security alerts" subtitle="Real-time anomaly notifications">
      {message && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-100">
          <span>{message}</span>
          <button type="button" onClick={onDismiss} className="text-emerald-400/60 hover:text-emerald-300">
            ✕
          </button>
        </div>
      )}
      {alerts.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/10 bg-emerald-500/5 px-4 py-3">
          <div className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-sm text-emerald-300/80">All systems nominal</span>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert, index) => (
            <div
              key={`${alert.timestamp}-${index}`}
              className={`rounded-xl border p-4 text-sm ${severityStyle(alert.severity)}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{alert.ruleName}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-60">{alert.severity}</span>
              </div>
              <p className="mt-1.5 opacity-90">{alert.message}</p>
              <p className="mt-2 text-xs opacity-60">{alert.recommendedAction}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
