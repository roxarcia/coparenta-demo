/**
 * CoParenta by CobraTEK — Componente: AiFieldHelperModal
 * Asistente "Ayúdame a responder" (icono vectorial Sparkles, cero emojis) para
 * redactar cláusulas descriptivas en el constructor de documentos.
 */

import React from 'react';
import { CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';
import { AiHelperQuestion } from '../models/types';

interface AiFieldHelperModalProps {
  isOpen: boolean;
  isThinking: boolean;
  title?: string;
  questions: AiHelperQuestion[];
  answers: Record<string, string>;
  onSelectAnswer: (questionId: string, value: string) => void;
  onClose: () => void;
  onConfirmClause: () => void;
}

export const AiFieldHelperModal: React.FC<AiFieldHelperModalProps> = ({
  isOpen,
  isThinking,
  title = 'Asistente de Redacción Legal',
  questions,
  answers,
  onSelectAnswer,
  onClose,
  onConfirmClause,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="helper-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
        <div className="flex items-center justify-between border-b border-brand-silver px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="helper-modal-title"
                className="font-title text-sm font-bold text-brand-pine"
              >
                {title}
              </h2>
              <p className="text-xs text-brand-steel">
                Responde brevemente y CoParenta redactará la cláusula en tu documento
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistente de redacción"
            className="rounded-lg p-1.5 text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {isThinking ? (
            <div
              className="flex flex-col items-center justify-center gap-3 py-14 text-center"
              aria-live="polite"
            >
              <Loader2 className="h-7 w-7 animate-spin text-brand-pine" aria-hidden="true" />
              <p className="text-sm font-semibold text-neutral-800">
                Analizando estructura jurídica de la cláusula...
              </p>
              <p className="text-xs text-brand-steel">
                Preparando preguntas orientativas para redactar el texto automáticamente.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {questions.map((q, index) => (
                <fieldset
                  key={q.id}
                  className="rounded-xl border border-brand-silver bg-neutral-50/70 p-4"
                >
                  <legend className="px-1 text-[11px] font-bold uppercase tracking-wider text-brand-pine">
                    {index + 1}. {q.topic}
                  </legend>
                  <p className="mb-3 text-sm font-medium text-neutral-900">{q.question}</p>

                  <div className="mb-3 flex flex-col gap-2">
                    {q.suggestions.map((suggestion) => {
                      const isSelected = answers[q.id] === suggestion;
                      return (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => onSelectAnswer(q.id, suggestion)}
                          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? 'border-brand-emerald bg-brand-emerald/10 font-medium text-neutral-900'
                              : 'border-brand-silver bg-brand-white text-neutral-700 hover:border-brand-mint'
                          }`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isSelected ? 'text-brand-pine' : 'text-brand-silver'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{suggestion}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label htmlFor={`helper-custom-${q.id}`} className="sr-only">
                    Respuesta personalizada para {q.topic}
                  </label>
                  <input
                    id={`helper-custom-${q.id}`}
                    type="text"
                    value={answers[q.id] || ''}
                    onChange={(e) => onSelectAnswer(q.id, e.target.value)}
                    placeholder="O redacta tu propia condición aquí..."
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-xs text-neutral-900 focus:border-brand-emerald"
                  />
                </fieldset>
              ))}
            </div>
          )}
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
            disabled={isThinking}
            onClick={onConfirmClause}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Redactar e Insertar Cláusula
          </button>
        </div>
      </div>
    </div>
  );
};
