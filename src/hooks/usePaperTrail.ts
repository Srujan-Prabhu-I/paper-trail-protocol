'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  buildSignedTransfer,
  generateAssetId,
  generateDeviceKeyPair,
  generateOfficialId,
  checkTimeLockCompliance,
  importPublicKey,
  verifyCustodySignature,
} from '@/lib/crypto';
import { custodyEnforcer } from '@/lib/custody-enforcer';
import { offlineStorage } from '@/lib/offline-storage';
import { syncManager } from '@/lib/sync-manager';
import { qrHandoverManager } from '@/lib/qr-handover';
import { anomalyDetector } from '@/lib/anomaly-detector';
import {
  AnomalyAlert,
  CustodyPolicy,
  JsonWebKey,
  KeyPair,
  SignedCustodyTransfer,
  SyncStatus,
} from '@/lib/types';

export function usePaperTrail() {
  const [officialId, setOfficialId] = useState('');
  const [officialName, setOfficialName] = useState('Center Official');
  const [assetId, setAssetId] = useState('');
  const [keyPair, setKeyPair] = useState<KeyPair | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [custodyEvents, setCustodyEvents] = useState<SignedCustodyTransfer[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isOnline: true,
    lastSyncTime: null,
    pendingSyncCount: 0,
    isSyncing: false,
  });
  const [anomalyAlerts, setAnomalyAlerts] = useState<AnomalyAlert[]>([]);
  const [qrCodeData, setQrCodeData] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [witnesses, setWitnesses] = useState<string[]>([]);
  const [qrInput, setQrInput] = useState('');

  const loadChainForAsset = useCallback(async (id: string) => {
    if (!id) {
      setCustodyEvents([]);
      return;
    }
    const stored = await offlineStorage.getCustodyChain(id);
    const transfers: SignedCustodyTransfer[] = stored.map((event) => ({
      payload: {
        assetId: event.assetId,
        fromOfficialId: event.fromOfficialId,
        toOfficialId: event.toOfficialId,
        timestamp: event.timestamp,
        previousHash: event.previousHash,
        policy: event.policy,
      },
      signature: JSON.parse(event.signature),
      signerPublicKey: event.signerPublicKey,
      hash: event.hash,
    }));
    setCustodyEvents(transfers);
    const alerts = anomalyDetector.analyzeEvents(stored);
    setAnomalyAlerts(alerts);
  }, []);

  const refreshSyncStatus = useCallback(async () => {
    setSyncStatus(await syncManager.getSyncStatus());
  }, []);

  useEffect(() => {
    setMounted(true);

    async function init() {
      const id = generateOfficialId('INVIGILATOR');
      setOfficialId(id);

      const keys = await generateDeviceKeyPair();
      setKeyPair(keys);

      const privateJwk = (await window.crypto.subtle.exportKey(
        'jwk',
        keys.privateKey
      )) as JsonWebKey;

      await offlineStorage.storeKeyPair(id, keys.publicKeyJwk, privateJwk);
      await refreshSyncStatus();
    }

    void init();
    syncManager.startAutoSync(30000);
    syncManager.onOnlineStatusChange(() => {
      void refreshSyncStatus();
    });

    const clock = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      clearInterval(clock);
      syncManager.stopAutoSync();
    };
  }, [refreshSyncStatus]);

  const createAsset = useCallback(async () => {
    if (!officialId) return;

    const newAssetId = generateAssetId();
    setAssetId(newAssetId);

    const today = new Date();
    const openingTime = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
      8,
      45,
      0
    );

    const policy: CustodyPolicy = {
      custodyOpenEarliest: openingTime.toISOString(),
      requiredWitnesses: 1,
    };

    await offlineStorage.storeAsset(newAssetId, officialId, policy);

    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        events: [],
        official: {
          id: officialId,
          name: officialName,
          role: 'INVIGILATOR',
          publicKeyJwk: keyPair?.publicKeyJwk,
          centerId: 'CENTER-001',
        },
        asset: {
          assetId: newAssetId,
          currentCustodian: officialId,
          policy,
        },
      }),
    });

    setMessage(`Created asset ${newAssetId} — time-lock opens at 8:45 AM`);
  }, [officialId, officialName, keyPair]);

  const attemptTransfer = useCallback(async () => {
    if (!assetId || !keyPair) {
      setMessage('Create an asset first');
      return;
    }

    const asset = await offlineStorage.getAsset(assetId);
    if (!asset) {
      setMessage('Asset not found');
      return;
    }

    const chain = await offlineStorage.getCustodyChain(assetId);
    const previousHash = chain.length > 0 ? chain[chain.length - 1].hash : '';

    const payload = {
      assetId,
      fromOfficialId: officialId,
      toOfficialId: generateOfficialId('NODAL_OFFICER'),
      timestamp: new Date().toISOString(),
      previousHash,
      policy: asset.policy,
    };

    const timeCheck = checkTimeLockCompliance(payload.timestamp, payload.policy);
    if (!timeCheck.compliant) {
      setMessage(`CUSTODY DENIED: ${timeCheck.reason}`);
      const alerts = anomalyDetector.analyzeEvents([
        {
          id: `EVENT-${Date.now()}`,
          ...payload,
          hash: '',
          signature: '',
          signerPublicKey: keyPair.publicKeyJwk,
          synced: 0,
          createdAt: new Date().toISOString(),
        },
      ]);
      setAnomalyAlerts((prev) => [...prev, ...alerts]);
      return;
    }

    const activeWitnesses = witnesses.length > 0 ? witnesses : [officialId];
    const result = await custodyEnforcer.enforceCustodyTransfer(payload, activeWitnesses);

    if (!result.success) {
      setMessage(`CUSTODY DENIED: ${result.reason}`);
      return;
    }

    const signed = await buildSignedTransfer(
      payload,
      keyPair.privateKey,
      keyPair.publicKeyJwk,
      previousHash
    );

    const eventId = `EVENT-${Date.now()}`;
    await offlineStorage.storeCustodyEvent(
      {
        id: eventId,
        assetId: payload.assetId,
        fromOfficialId: payload.fromOfficialId,
        toOfficialId: payload.toOfficialId,
        timestamp: payload.timestamp,
        hash: signed.hash,
        previousHash,
        policy: payload.policy,
      },
      JSON.stringify(signed.signature),
      keyPair.publicKeyJwk
    );

    await offlineStorage.updateAssetCustody(assetId, payload.toOfficialId, 'IN_TRANSIT');
    setCustodyEvents((prev) => [...prev, signed]);
    setMessage('CUSTODY TRANSFER APPROVED — cryptographically signed');
  }, [assetId, keyPair, officialId, witnesses]);

  const generateQr = useCallback(async () => {
    if (!assetId || !keyPair) {
      setMessage('Create an asset first');
      return;
    }

    const asset = await offlineStorage.getAsset(assetId);
    if (!asset) return;

    const chain = await offlineStorage.getCustodyChain(assetId);
    const previousHash = chain.length > 0 ? chain[chain.length - 1].hash : '';

    const payload = {
      assetId,
      fromOfficialId: officialId,
      toOfficialId: generateOfficialId('STRONG_ROOM'),
      timestamp: new Date().toISOString(),
      previousHash,
      policy: asset.policy,
    };

    const signed = await buildSignedTransfer(
      payload,
      keyPair.privateKey,
      keyPair.publicKeyJwk,
      previousHash
    );

    setQrCodeData(JSON.stringify(qrHandoverManager.toQRHandoverPayload(signed)));
    setShowQr(true);
    setMessage('QR code generated — scan on receiving device (offline OK)');
  }, [assetId, keyPair, officialId]);

  const forceSync = useCallback(async () => {
    const result = await syncManager.forceSync({
      id: officialId,
      name: officialName,
      role: 'INVIGILATOR',
      publicKeyJwk: keyPair?.publicKeyJwk ?? {},
      centerId: 'CENTER-001',
    });

    await refreshSyncStatus();

    if (assetId) {
      const events = await offlineStorage.getCustodyChain(assetId);
      const localAlerts = anomalyDetector.analyzeEvents(events);
      setAnomalyAlerts((prev) => [...prev, ...localAlerts, ...result.alerts]);
    } else {
      setAnomalyAlerts((prev) => [...prev, ...result.alerts]);
    }

    setMessage(
      `Sync: ${result.syncedEvents} synced, ${result.failedEvents} failed, ${result.alerts.length} alerts`
    );
  }, [officialId, officialName, keyPair, assetId, refreshSyncStatus]);

  const addWitness = useCallback(() => {
    const witnessId = generateOfficialId('WITNESS');
    setWitnesses((prev) => [...prev, witnessId]);
    setMessage(`Witness added: ${witnessId}`);
  }, []);

  const receiveQr = useCallback(async () => {
    if (!qrInput.trim() || !keyPair) {
      setMessage('Paste QR payload JSON first');
      return;
    }

    try {
      const qrPayload = qrHandoverManager.parseHandoverQR(qrInput.trim());
      const signed = qrHandoverManager.fromQRHandoverPayload(qrPayload);
      const publicKey = await importPublicKey(signed.signerPublicKey);
      const valid = await verifyCustodySignature(
        signed.payload,
        signed.signature.raw,
        publicKey
      );

      if (!valid) {
        setMessage('QR REJECTED: Invalid signature');
        return;
      }

      setAssetId(signed.payload.assetId);

      const existing = await offlineStorage.getAsset(signed.payload.assetId);
      if (!existing) {
        await offlineStorage.storeAsset(
          signed.payload.assetId,
          signed.payload.toOfficialId,
          signed.payload.policy
        );
      }

      await offlineStorage.storeCustodyEvent(
        {
          id: `EVENT-${Date.now()}`,
          assetId: signed.payload.assetId,
          fromOfficialId: signed.payload.fromOfficialId,
          toOfficialId: officialId,
          timestamp: signed.payload.timestamp,
          hash: signed.hash,
          previousHash: signed.payload.previousHash ?? '',
          policy: signed.payload.policy,
        },
        JSON.stringify(signed.signature),
        signed.signerPublicKey
      );

      await offlineStorage.updateAssetCustody(
        signed.payload.assetId,
        officialId,
        'IN_TRANSIT'
      );

      await loadChainForAsset(signed.payload.assetId);
      setQrInput('');
      setMessage('QR ACCEPTED — custody received and stored offline');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to parse QR payload');
    }
  }, [qrInput, keyPair, officialId, loadChainForAsset]);

  useEffect(() => {
    if (assetId) {
      void loadChainForAsset(assetId);
    }
  }, [assetId, loadChainForAsset]);

  return {
    officialId,
    officialName,
    setOfficialName,
    assetId,
    setAssetId,
    keyPair,
    currentTime,
    custodyEvents,
    syncStatus,
    anomalyAlerts,
    qrCodeData,
    showQr,
    message,
    mounted,
    witnesses,
    qrInput,
    setQrInput,
    createAsset,
    attemptTransfer,
    generateQr,
    receiveQr,
    forceSync,
    addWitness,
    clearMessage: () => setMessage(null),
  };
}
