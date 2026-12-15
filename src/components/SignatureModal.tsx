/**
 * CoParenta (CobraTEK) — Componente: SignatureModal
 * Modal de firma electrónica integrada (RF-R09):
 *  - Selección de firmante
 *  - Dibujo a mano alzada en canvas (react-signature-canvas) o firma tipográfica manuscrita
 *  - Estampado con marca temporal UTC y Hash SHA-256
 */

import React, { useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { PenTool, Type, X, Eraser, ShieldCheck, AlertCircle } from 'lucide-react';
import { ActorProfile } from '../models/types';

interface SignatureModalProps {
  isOpen: boolean;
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signature-modal-title"
    >
      {/* [ESTILO PERSONALIZABLE] Contenedor principal del modal de firma */}
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <PenTool className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="signature-modal-title" className="text-base font-semibold text-slate-900">
                Formalizar y Firmar Documento
              </h2>
              <p className="text-xs text-slate-500">
                Estampado con sello temporal UTC e integridad SHA-256
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de firma"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Selección de firmante */}
          <div>
            <label
              htmlFor="signer-select"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Firmante autorizado
            </label>
            <select
              id="signer-select"
              value={selectedSignerId}
              onChange={(e) => onSelectSigner(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600"
            >
              {actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.label}
                </option>
              ))}
            </select>
          </div>

          {/* Selector de modalidad: Dibujo a mano alzada vs Tipografía manuscrita */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onChangeMode('draw')}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                signatureMode === 'draw'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Type className="h-4 w-4" aria-hidden="true" />
              Escribir firma manuscrita
            </button>
          </div>

          {/* Área de captura */}
          {signatureMode === 'draw' ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Traza tu firma dentro del recuadro con el ratón o pantalla táctil
                </span>
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  Limpiar
                </button>
              </div>
              <div className="overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50">
                <SignatureCanvas
                  ref={sigCanvasRef}
                  penColor="#0f172a"
                  canvasProps={{
                    width: 520,
                    height: 170,
                    className: 'w-full h-[170px] cursor-crosshair bg-white',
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
                  className="mb-1.5 block text-xs font-medium text-slate-600"
                >
                  Nombre completo para firma manuscrita
                </label>
                <input
                  id="typed-signature-input"
                  type="text"
                  value={typedName}
                  onChange={(e) => onChangeTypedName(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600"
                />
              </div>
              <div className="flex min-h-[110px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-6 py-4">
                <span className="font-signature text-4xl text-slate-900">
                  {typedName.trim() || 'Vista previa de firma'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-[11px] text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              Al confirmar, CoParenta generará una huella criptográfica <strong>SHA-256</strong> y
              marca de tiempo <strong>UTC</strong> vinculadas al contenido íntegro del documento.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isFinalizing}
            onClick={handleConfirmClick}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {isFinalizing ? 'Sellando documento...' : 'Confirmar y Estampar Firma'}
          </button>
        </div>
      </div>
    </div>
  );
};
