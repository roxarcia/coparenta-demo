/**
 * CoParenta by CobraTEK — Componente: SignatureModal (RF-R09)
 * Modal sobrio para formalizar firma electrónica (dibujo en canvas o manuscrita)
 * con sello temporal UTC y Hash SHA-256.
 */

import React, { useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { AlertCircle, Eraser, PenTool, ShieldCheck, Type, X } from 'lucide-react';
import { ActorProfile } from '../models/types';

interface SignatureModalProps {
  isOpen: boolean;
  documentTitle?: string;
  actors: ActorProfile[];
  selectedSignerId: string;
  signatureMode: 'draw' | 'type';
  typedName: string;
  error: string | null;
  isFinalizing: boolean;
  onSelectSigner: (actorId: string) => void;
  onChangeMode: (mode: 'draw' | 'type') => void;
  onChangeTypedName: (value: string) => void;
  onClose: () => void;
  onConfirm: (drawnDataUrl: string | null, isCanvasEmpty: boolean) => void;
}

export const SignatureModal: React.FC<SignatureModalProps> = ({
  isOpen,
  documentTitle,
  actors,
  selectedSignerId,
  signatureMode,
  typedName,
  error,
  isFinalizing,
  onSelectSigner,
  onChangeMode,
  onChangeTypedName,
  onClose,
  onConfirm,
}) => {
  const sigCanvasRef = useRef<SignatureCanvas | null>(null);

  if (!isOpen) return null;

  const handleClearCanvas = () => {
    sigCanvasRef.current?.clear();
  };

  const handleConfirmClick = () => {
    if (signatureMode === 'draw') {
      const isEmpty = sigCanvasRef.current ? sigCanvasRef.current.isEmpty() : true;
      const dataUrl =
        !isEmpty && sigCanvasRef.current
          ? sigCanvasRef.current.getCanvas().toDataURL('image/png')
          : null;
      onConfirm(dataUrl, isEmpty);
    } else {
      onConfirm(null, false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signature-modal-title"
    >
      {/* [ESTILO PERSONALIZABLE] Modal de Firma Electrónica CobraTEK */}
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
        <div className="flex items-center justify-between border-b border-brand-silver px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <PenTool className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="signature-modal-title"
                className="font-title text-sm font-bold text-brand-pine"
              >
                Formalizar y Firmar Documento
              </h2>
              <p className="text-xs text-brand-steel">
                {documentTitle
                  ? documentTitle
                  : 'Estampado con sello temporal UTC e integridad SHA-256'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de firma"
            className="rounded-lg p-1.5 text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <label
              htmlFor="signer-select"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-steel"
            >
              Firmante autorizado
            </label>
            <select
              id="signer-select"
              value={selectedSignerId}
              onChange={(e) => onSelectSigner(e.target.value)}
              className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:border-brand-emerald"
            >
              {actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-brand-silver bg-neutral-50 p-1">
            <button
              type="button"
              onClick={() => onChangeMode('draw')}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                signatureMode === 'draw'
                  ? 'bg-brand-pine text-brand-white'
                  : 'text-neutral-600 hover:text-brand-pine'
              }`}
            >
              <PenTool className="h-4 w-4" aria-hidden="true" />
              Dibujar a mano alzada
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('type')}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                signatureMode === 'type'
                  ? 'bg-brand-pine text-brand-white'
                  : 'text-neutral-600 hover:text-brand-pine'
              }`}
            >
              <Type className="h-4 w-4" aria-hidden="true" />
              Escribir firma manuscrita
            </button>
          </div>

          {signatureMode === 'draw' ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs text-brand-steel">
                  Traza tu firma dentro del recuadro
                </span>
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  Limpiar
                </button>
              </div>
              <div className="overflow-hidden rounded-xl border border-dashed border-brand-emerald bg-brand-white">
                <SignatureCanvas
                  ref={sigCanvasRef}
                  penColor="#1F2937"
                  canvasProps={{
                    width: 520,
                    height: 170,
                    className: 'h-[170px] w-full cursor-crosshair bg-brand-white',
                    'aria-label': 'Lienzo de firma manuscrita',
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="typed-signature-input"
                  className="mb-1.5 block text-xs font-medium text-brand-steel"
                >
                  Nombre completo para firma manuscrita
                </label>
                <input
                  id="typed-signature-input"
                  type="text"
                  value={typedName}
                  onChange={(e) => onChangeTypedName(e.target.value)}
                  placeholder="Nombre y apellido del firmante"
                  className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:border-brand-emerald"
                />
              </div>
              <div className="flex min-h-[110px] items-center justify-center rounded-xl border border-brand-silver bg-neutral-50 px-6 py-4">
                <span className="font-signature text-4xl text-neutral-900">
                  {typedName.trim() || 'Vista previa de firma'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-brand-silver bg-neutral-50 px-3 py-2.5 text-[11px] text-neutral-700">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand-pine" aria-hidden="true" />
            <span>
              Al confirmar se generará una huella criptográfica <strong>SHA-256</strong> y marca
              temporal <strong>UTC</strong> vinculadas al contenido del documento.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-brand-silver bg-neutral-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-brand-silver bg-brand-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isFinalizing}
            onClick={handleConfirmClick}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {isFinalizing ? 'Sellando documento...' : 'Confirmar y Estampar Firma'}
          </button>
        </div>
      </div>
    </div>
  );
};
