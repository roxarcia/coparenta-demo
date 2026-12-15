/**
 * CoParenta (CobraTEK) — Componente: CoParentingHelperModal
 * Asistente IA "✨ Ayúdame a responder" para el Plan de Crianza (RF-R03).
 * Formula 5 preguntas breves de convivencia con respuestas rápidas sugeridas y
 * redacta automáticamente la cláusula jurídica en el documento en vivo.
 */

import React from 'react';
import { Sparkles, X, Loader2, CheckCircle2 } from 'lucide-react';
import { CoParentingAiQuestion } from '../models/types';

interface CoParentingHelperModalProps {
  isOpen: boolean;
  isThinking: boolean;
  questions: CoParentingAiQuestion[];
  answers: Record<string, string>;
  onSelectAnswer: (questionId: string, value: string) => void;
  onClose: () => void;
  onConfirmClause: () => void;
}

export const CoParentingHelperModal: React.FC<CoParentingHelperModalProps> = ({
  isOpen,
  isThinking,
  questions,
  answers,
  onSelectAnswer,
  onClose,
  onConfirmClause,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="helper-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="helper-modal-title" className="text-base font-semibold text-slate-900">
                Asistente de Redacción — Custodia Física Compartida
              </h2>
              <p className="text-xs text-slate-500">
                Responde 5 puntos clave y CoParenta redactará la cláusula legal automáticamente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistente de redacción"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-800">
                Asistente IA analizando parámetros de convivencia familiar...
              </p>
              <p className="text-xs text-slate-500">
                Preparando las 5 preguntas esenciales para una cláusula clara y ejecutable.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {questions.map((q, index) => (
                <fieldset
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <legend className="px-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
                    {index + 1}. {q.topic}
                  </legend>
                  <p className="mb-3 text-sm font-medium text-slate-900">{q.question}</p>

                  {/* Respuestas rápidas sugeridas */}
                  <div className="mb-3 flex flex-col gap-2">
                    {q.suggestions.map((suggestion) => {
                      const isSelected = answers[q.id] === suggestion;
                      return (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => onSelectAnswer(q.id, suggestion)}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-medium'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              isSelected ? 'text-indigo-600' : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{suggestion}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Personalización libre */}
                  <label htmlFor={`helper-custom-${q.id}`} className="sr-only">
                    Respuesta personalizada para {q.topic}
                  </label>
                  <input
                    id={`helper-custom-${q.id}`}
                    type="text"
                    value={answers[q.id] || ''}
                    onChange={(e) => onSelectAnswer(q.id, e.target.value)}
                    placeholder="O personaliza tu propia regla aquí..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-600"
                  />
                </fieldset>
              ))}
            </div>
          )}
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
            disabled={isThinking}
            onClick={onConfirmClause}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Redactar e Insertar Cláusula
          </button>
        </div>
      </div>
    </div>
  );
};
