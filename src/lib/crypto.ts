/**
 * Paper-Trail Protocol — Cryptographic Core
 * ECDSA P-256 via Web Crypto API
 */

import type {
  CustodyPayload,
  CustodyPolicy,
  JsonWebKey,
  KeyPair,
  Signature,
  SignedCustodyTransfer,
} from './types';

export type {
  CustodyPayload,
  CustodyPolicy,
  JsonWebKey,
  KeyPair,
  Signature,
  SignedCustodyTransfer,
} from './types';

export async function generateDeviceKeyPair(): Promise<KeyPair> {
  const keyPair = await window.crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const publicKeyJwk = (await window.crypto.subtle.exportKey(
    'jwk',
    keyPair.publicKey
  )) as JsonWebKey;

  return { publicKey: keyPair.publicKey, privateKey: keyPair.privateKey, publicKeyJwk };
}

export async function importPublicKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return window.crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['verify']
  );
}

export async function importPrivateKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return window.crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign']
  );
}

export async function signCustodyPayload(
  payload: CustodyPayload,
  privateKey: CryptoKey
): Promise<Signature> {
  const data = new TextEncoder().encode(JSON.stringify(payload));
  const signature = await window.crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    data
  );

  const signatureArray = new Uint8Array(signature);
  return {
    r: bufferToHex(signatureArray.slice(0, 32)),
    s: bufferToHex(signatureArray.slice(32, 64)),
    raw: signature,
  };
}

export async function verifyCustodySignature(
  payload: CustodyPayload,
  signature: ArrayBuffer,
  publicKey: CryptoKey
): Promise<boolean> {
  const data = new TextEncoder().encode(JSON.stringify(payload));
  return window.crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    signature,
    data
  );
}

export async function createHashChain(
  assetId: string,
  receiverId: string,
  timestamp: string,
  previousHash = ''
): Promise<string> {
  const data = new TextEncoder().encode(`${assetId}${receiverId}${timestamp}${previousHash}`);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  return bufferToHex(new Uint8Array(hashBuffer));
}

export function verifyCausalOrdering(currentTimestamp: string, previousTimestamp: string): boolean {
  return new Date(currentTimestamp).getTime() > new Date(previousTimestamp).getTime();
}

export function checkTimeLockCompliance(
  transferTime: string,
  policy: CustodyPolicy
): { compliant: boolean; reason?: string } {
  const transferDate = new Date(transferTime);
  const earliestDate = new Date(policy.custodyOpenEarliest);

  if (transferDate < earliestDate) {
    return {
      compliant: false,
      reason: `Custody denied. Opening window begins ${formatTime(earliestDate)}`,
    };
  }

  if (policy.custodyOpenLatest) {
    const latestDate = new Date(policy.custodyOpenLatest);
    if (transferDate > latestDate) {
      return {
        compliant: false,
        reason: `Custody denied. Opening window closed at ${formatTime(latestDate)}`,
      };
    }
  }

  return { compliant: true };
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function bufferToHex(buffer: Uint8Array): string {
  return Array.from(buffer)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hexToBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

export function generateAssetId(): string {
  return `BUNDLE-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
}

export function generateOfficialId(role = 'OFFICIAL'): string {
  return `${role}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
}

export async function buildSignedTransfer(
  payload: CustodyPayload,
  privateKey: CryptoKey,
  publicKeyJwk: JsonWebKey,
  previousHash = ''
): Promise<SignedCustodyTransfer> {
  const signature = await signCustodyPayload(payload, privateKey);
  const hash = await createHashChain(
    payload.assetId,
    payload.toOfficialId,
    payload.timestamp,
    previousHash
  );

  return { payload, signature, signerPublicKey: publicKeyJwk, hash };
}
