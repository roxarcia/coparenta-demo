/**
 * CoParenta by CobraTEK — Componente: ConfirmLeaveModal
 * Modal de confirmación antes de abandonar un cuestionario con cambios sin guardar.
 */

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmLeaveModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirmLeave: () => void;
}

export const ConfirmLeaveModal: React.FC<ConfirmLeaveModalProps> = ({
  isOpen,
  onCancel,
  onConfirmLeave,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-leave-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
        <div className="flex items-center justify-between border-b border-brand-silver px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2
              id="confirm-leave-title"
              className="font-title text-sm font-bold text-neutral-900"
            >
              ¿Seguro que deseas salir?
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar alerta"
            className="rounded-lg p-1.5 text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm leading-relaxed text-neutral-700">
            Tienes avances sin guardar en este cuestionario. Si sales ahora, perderás los datos
            que aún no hayas guardado en tu bóveda.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-brand-silver bg-neutral-50 px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald"
          >
            Seguir editando
          </button>
          <button
            type="button"
            onClick={onConfirmLeave}
            className="rounded-xl border border-rose-300 bg-brand-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
          >
            Salir sin guardar
          </button>
        </div>
      </div>
    </div>
  );
};
