/**
 * CoParenta (CobraTEK) — Controlador: useSignature
 * Gestiona el modal de firma electrónica (RF-R09): selección de firmante,
 * dibujo a mano alzada en canvas o firma tipográfica manuscrita, sello UTC
 * y cálculo de integridad SHA-256.
 */

import { useCallback, useState } from 'react';
import { ACTORS } from '../models/pilotData';
import { SignaturePayload } from '../models/types';
import { computeSha256 } from '../utils/documentExport';

function renderTypedSignatureToDataUrl(text: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 44px "Dancing Script", "Brush Script MT", cursive';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.trim(), 24, 74);

  return canvas.toDataURL('image/png');
}

export function useSignature(defaultSignerName: string, defaultSignerRole: string) {
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [selectedSignerId, setSelectedSignerId] = useState<string>(
    ACTORS.find((a) => a.name === defaultSignerName)?.id || ACTORS[0].id
  );
  const [signatureMode, setSignatureMode] = useState<'draw' | 'type'>('draw');
  const [typedName, setTypedName] = useState<string>(defaultSignerName);
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const [isFinalizing, setIsFinalizing] = useState(false);

  const openSignatureModal = useCallback(
    (signerName?: string) => {
      const targetName = signerName || defaultSignerName;
      const actor = ACTORS.find((a) => a.name === targetName) || ACTORS[0];
      setSelectedSignerId(actor.id);
      setTypedName(actor.name);
      setSignatureError(null);
      setIsSignatureModalOpen(true);
    },
    [defaultSignerName]
  );

  const closeSignatureModal = useCallback(() => {
    setIsSignatureModalOpen(false);
    setSignatureError(null);
  }, []);

  const selectSignerById = useCallback((actorId: string) => {
    const actor = ACTORS.find((a) => a.id === actorId);
    if (actor) {
      setSelectedSignerId(actor.id);
      setTypedName(actor.name);
    }
  }, []);

  const finalizeSignature = useCallback(
    async (params: {
      documentHtml: string;
      drawnDataUrl: string | null;
      isCanvasEmpty: boolean;
    }): Promise<SignaturePayload | null> => {
      setSignatureError(null);
      const actor = ACTORS.find((a) => a.id === selectedSignerId);
      const signerName = actor ? actor.name : defaultSignerName;
      const signerRole = actor ? actor.roleTitle : defaultSignerRole;

      let imageDataUrl = '';
      if (signatureMode === 'draw') {
        if (params.isCanvasEmpty || !params.drawnDataUrl) {
          setSignatureError('Dibuja tu firma en el recuadro antes de confirmar.');
          return null;
        }
        imageDataUrl = params.drawnDataUrl;
      } else {
        if (typedName.trim().length < 3) {
          setSignatureError('Escribe tu nombre completo para generar la firma manuscrita.');
          return null;
        }
        imageDataUrl = renderTypedSignatureToDataUrl(typedName);
      }

      setIsFinalizing(true);
      try {
        const signedAtUtc = new Date().toISOString();
        const hashSha256 = await computeSha256(
          `${params.documentHtml}|${signerName}|${signedAtUtc}`
        );

        const payload: SignaturePayload = {
          signerName,
          signerRole,
          mode: signatureMode,
          imageDataUrl,
          signedAtUtc,
          hashSha256,
        };
        setIsSignatureModalOpen(false);
        return payload;
      } finally {
        setIsFinalizing(false);
      }
    },
    [defaultSignerName, defaultSignerRole, selectedSignerId, signatureMode, typedName]
  );

  return {
    actors: ACTORS,
    isSignatureModalOpen,
    selectedSignerId,
    signatureMode,
    typedName,
    signatureError,
    isFinalizing,
    setSignatureMode,
    setTypedName,
    selectSignerById,
    openSignatureModal,
    closeSignatureModal,
    finalizeSignature,
  };
}
