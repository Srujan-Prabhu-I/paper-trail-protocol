export type JsonWebKey = {
  kty?: string;
  crv?: string;
  x?: string;
  y?: string;
  d?: string;
  key_ops?: string[];
  ext?: boolean;
};

export interface CustodyPolicy {
  custodyOpenEarliest: string;
  custodyOpenLatest?: string;
  requiredWitnesses: number;
}

export interface CustodyPayload {
  assetId: string;
  fromOfficialId: string;
  toOfficialId: string;
  timestamp: string;
  previousHash?: string;
  policy: CustodyPolicy;
}

export interface Signature {
  r: string;
  s: string;
  raw: ArrayBuffer;
}

export interface SignedCustodyTransfer {
  payload: CustodyPayload;
  signature: Signature;
  signerPublicKey: JsonWebKey;
  hash: string;
}

export interface KeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
  publicKeyJwk: JsonWebKey;
}

export type AssetStatus = 'IN_TRANSIT' | 'SECURE' | 'COMPROMISED';
export type ViolationSeverity = 'CRITICAL' | 'WARNING' | 'INFO';
export type ViolationType =
  | 'EARLY_ACCESS'
  | 'LATE_ACCESS'
  | 'CAUSAL_VIOLATION'
  | 'INSUFFICIENT_WITNESSES';

export interface CustodyViolation {
  type: ViolationType;
  severity: ViolationSeverity;
  message: string;
  timestamp: string;
  detectedAt: string;
}

export interface StoredCustodyEvent {
  id: string;
  assetId: string;
  fromOfficialId: string;
  toOfficialId: string;
  timestamp: string;
  hash: string;
  previousHash: string;
  policy: CustodyPolicy;
  signature: string;
  signerPublicKey: JsonWebKey;
  synced: number;
  createdAt: string;
}

export interface CloudOfficial {
  id: string;
  name: string;
  role: string;
  publicKeyJwk: JsonWebKey;
  centerId: string;
  createdAt: string;
}

export interface CloudAsset {
  id: string;
  examId: string;
  centerId: string;
  assetId: string;
  currentCustodian: string;
  policy: CustodyPolicy;
  status: AssetStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CloudCustodyEvent {
  id: string;
  assetId: string;
  fromOfficialId: string;
  toOfficialId: string;
  timestamp: string;
  hash: string;
  previousHash: string;
  signature: string;
  signerPublicKey: JsonWebKey;
  policy: CustodyPolicy;
  createdAt: string;
}

export interface AnomalyAlert {
  id: string;
  ruleId: string;
  ruleName: string;
  severity: ViolationSeverity;
  message: string;
  assetId: string;
  centerId?: string;
  timestamp: string;
  recommendedAction: string;
}

export interface SyncStatus {
  isOnline: boolean;
  lastSyncTime: string | null;
  pendingSyncCount: number;
  isSyncing: boolean;
}

export interface SyncResult {
  success: boolean;
  syncedEvents: number;
  failedEvents: number;
  violations: CustodyViolation[];
  alerts: AnomalyAlert[];
  lastSyncTime: string;
}
