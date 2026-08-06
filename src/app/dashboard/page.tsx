'use client';

import {
  AlertsPanel,
  CustodyPanel,
  IdentityPanel,
  QRPanel,
  QRReceivePanel,
  StatusBar,
  TimelinePanel,
} from '@/components/dashboard';
import { AppShell } from '@/components/site-shell';
import { usePaperTrail } from '@/hooks/usePaperTrail';

export default function DashboardPage() {
  const app = usePaperTrail();

  return (
    <AppShell
      active="/dashboard"
      title="Official Console"
      subtitle="Secure custody operations for exam officials"
    >
      <IdentityPanel officialId={app.officialId} hasKeyPair={!!app.keyPair} />

      <StatusBar
        isOnline={app.syncStatus.isOnline}
        officialId={app.officialId}
        currentTime={app.mounted ? app.currentTime.toLocaleTimeString() : '--:--:--'}
        pendingSync={app.syncStatus.pendingSyncCount}
        isSyncing={app.syncStatus.isSyncing}
        onSync={() => void app.forceSync()}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <CustodyPanel
            assetId={app.assetId}
            onAssetIdChange={app.setAssetId}
            officialName={app.officialName}
            onOfficialNameChange={app.setOfficialName}
            witnesses={app.witnesses}
            onCreateAsset={() => void app.createAsset()}
            onTransfer={() => void app.attemptTransfer()}
            onGenerateQr={() => void app.generateQr()}
            onAddWitness={app.addWitness}
          />
          <QRPanel qrData={app.qrCodeData} visible={app.showQr} />
          <QRReceivePanel
            qrInput={app.qrInput}
            onQrInputChange={app.setQrInput}
            onReceive={() => void app.receiveQr()}
          />
        </div>

        <div className="space-y-6">
          <AlertsPanel
            alerts={app.anomalyAlerts}
            message={app.message}
            onDismiss={app.clearMessage}
          />
          <TimelinePanel events={app.custodyEvents} />
        </div>
      </div>
    </AppShell>
  );
}
