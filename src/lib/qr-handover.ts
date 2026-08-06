/**
 * Paper-Trail Protocol — QR Handover System
 */

import { toCanvas } from 'qrcode';
import { CustodyPayload, JsonWebKey, Signature, SignedCustodyTransfer } from './types';

export interface QRHandoverPayload {
  version: string;
  payload: CustodyPayload;
  signature: Signature;
  signerPublicKey: JsonWebKey;
  hash: string;
}

export class QRHandoverManager {
  private readonly MAX_QR_SIZE = 2000;

  async generateHandoverQR(
    canvas: HTMLCanvasElement,
    signedTransfer: SignedCustodyTransfer
  ): Promise<void> {
    const payloadString = JSON.stringify(this.toQRHandoverPayload(signedTransfer));
    if (payloadString.length > this.MAX_QR_SIZE) {
      throw new Error(`Payload too large for QR: ${payloadString.length} chars`);
    }

    await toCanvas(canvas, payloadString, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    });
  }

  parseHandoverQR(qrData: string): QRHandoverPayload {
    const payload = JSON.parse(qrData) as QRHandoverPayload;
    if (!payload.version || !payload.payload || !payload.signature) {
      throw new Error('Invalid QR payload structure');
    }
    if (payload.version !== '1.0') {
      throw new Error(`Unsupported QR version: ${payload.version}`);
    }
    return payload;
  }

  toQRHandoverPayload(signedTransfer: SignedCustodyTransfer): QRHandoverPayload {
    return {
      version: '1.0',
      payload: signedTransfer.payload,
      signature: signedTransfer.signature,
      signerPublicKey: signedTransfer.signerPublicKey,
      hash: signedTransfer.hash,
    };
  }

  fromQRHandoverPayload(qrPayload: QRHandoverPayload): SignedCustodyTransfer {
    return {
      payload: qrPayload.payload,
      signature: qrPayload.signature,
      signerPublicKey: qrPayload.signerPublicKey,
      hash: qrPayload.hash,
    };
  }
}

export const qrHandoverManager = new QRHandoverManager();
