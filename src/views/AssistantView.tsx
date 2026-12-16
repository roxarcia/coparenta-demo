/**
 * CoParenta by CobraTEK — Vista: AssistantView (Ruta `/asistente`)
 * Asistente IA conversacional con selector de modo (Crear Documento, Hacer Consulta
 * Legal, Analizar Documento), prompt libre, carga de hasta 5 archivos, razonamiento
 * progresivo, escritura en streaming y tarjetas interactivas hacia cada cuestionario.
 *
 * Regla estricta: Cero emojis Unicode. Iconos exclusivamente de `lucide-react`.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  FilePlus2,
  FileSearch,
  Loader2,
  MessageSquareText,
  Paperclip,
  Plus,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { useLegalAssistant } from '../controllers/useLegalAssistant';
import { ActorProfile, AssistantMode } from '../models/types';

interface AssistantViewProps {
  activeActor: ActorProfile;
}

const MODE_OPTIONS: {
  id: AssistantMode;
  label: string;
  placeholder: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'crear',
    label: 'Crear Documento',
    placeholder:
      'Describe el acuerdo que necesitas redactar (por ejemplo: necesito formalizar una manutención infantil o un permiso de viaje)...',
    icon: FilePlus2,
  },
  {
    id: 'consulta',
    label: 'Hacer Consulta Legal',
    placeholder:
      'Escribe tu consulta sobre obligaciones alimentarias, permisos temporales de viaje o distribución de bienes...',
    icon: MessageSquareText,
  },
  {
    id: 'analizar',
    label: 'Analizar Documento',
    placeholder:
      'Adjunta hasta 5 archivos y cuéntame qué cláusulas, montos o condiciones deseas revisar...',
    icon: FileSearch,
  },
];

const QUICK_PROMPTS: Record<AssistantMode, string[]> = {
  crear: [
    'Necesito crear un acuerdo de manutención infantil proporcional',
    'Quiero redactar un permiso temporal de viaje para un menor con autorización médica',
    'Necesito formalizar un acuerdo de distribución de bienes comunes y pasivos',
  ],
  consulta: [
    '¿Cómo se calcula la proporción de manutención infantil según ingresos de ambos padres?',
    '¿Qué datos obligatorios exige un permiso temporal de viaje para menores?',
    '¿Cómo se determina el patrimonio neto común antes de adjudicar bienes?',
  ],
  analizar: [
    'Revisa las constancias adjuntas y señala qué cláusulas deben reforzarse',
    'Verifica si este borrador contempla gastos extraordinarios y revisión anual',
  ],
};

function parseModeParam(raw: string | null): AssistantMode {
  if (raw === 'crear' || raw === 'consulta' || raw === 'analizar') return raw;
  return 'consulta';
}

export const AssistantView: React.FC<AssistantViewProps> = ({ activeActor }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = parseModeParam(searchParams.get('modo'));
  const assistant = useLegalAssistant(initialMode);

  const [promptInput, setPromptInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const paramMode = parseModeParam(searchParams.get('modo'));
    assistant.setMode(paramMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleChangeMode = (nextMode: AssistantMode) => {
    assistant.setMode(nextMode);
    setSearchParams({ modo: nextMode });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || assistant.isReasoning) return;
    assistant.sendPrompt(promptInput, assistant.mode);
    setPromptInput('');
  };

  const currentModeObj =
    MODE_OPTIONS.find((m) => m.id === assistant.mode) || MODE_OPTIONS[1];

  return (
    <main
      className="mx-auto flex max-w-5xl flex-col px-4 py-8 sm:px-6"
      aria-label="Asistente IA conversacional CoParenta"
    >
      {/* Encabezado y selector de modo */}
      <section className="mb-6 flex flex-col justify-between gap-4 border-b border-brand-silver pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-emerald">
            Asistente Inteligente · CoParenta by CobraTEK
          </p>
          <h1 className="mt-1 font-title text-2xl font-bold text-brand-pine">
            Orientación y Análisis Legal
          </h1>
          <p className="mt-1 text-xs text-brand-steel">
            Sesión activa: {activeActor.name} · Respuestas guiadas y accesos directos a plantillas
          </p>
        </div>

        {/* Selector de modo en cabecera */}
        <div
          role="tablist"
          aria-label="Modo del asistente IA"
          className="flex flex-wrap gap-1.5 rounded-xl border border-brand-silver bg-neutral-50 p-1"
        >
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isActive = assistant.mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleChangeMode(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-brand-pine text-brand-white'
                    : 'text-neutral-700 hover:bg-brand-mint/20 hover:text-brand-pine'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Historial conversacional */}
      <section
        aria-label="Conversación con el asistente IA"
        aria-live="polite"
        className="modular-card mb-5 min-h-[360px] flex-1 space-y-5 p-5 sm:p-6"
      >
        {assistant.messages.length === 0 && !assistant.isReasoning ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <Bot className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-title text-base font-bold text-neutral-900">
              {currentModeObj.label}
            </h2>
            <p className="mt-1 max-w-lg text-xs text-brand-steel">
              Escribe tu consulta o instrucción abajo. Puedes adjuntar hasta 5 archivos de soporte
              y abrir el constructor legal correspondiente en un clic.
            </p>

            {/* Sugerencias rápidas clicables */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS[assistant.mode].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => assistant.sendPrompt(suggestion, assistant.mode)}
                  className="rounded-xl border border-brand-silver bg-brand-white px-3.5 py-2 text-left text-xs text-neutral-700 transition hover:border-brand-emerald hover:bg-brand-mint/15 hover:text-brand-pine"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {assistant.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl border p-4 ${
                    msg.role === 'user'
                      ? 'border-brand-pine bg-brand-pine text-brand-white'
                      : 'border-brand-silver bg-neutral-50/70 text-neutral-900'
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {msg.attachments.map((att) => (
                        <span
                          key={att.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-white/15 px-2 py-0.5 text-[11px] text-brand-white"
                        >
                          <Paperclip className="h-3 w-3" aria-hidden="true" />
                          {att.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <pre className="whitespace-pre-wrap font-body text-xs leading-relaxed">
                    {msg.text}
                    {msg.isStreaming && (
                      <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-brand-pine align-middle" />
                    )}
                  </pre>

                  {/* Tarjetas interactivas hacia el cuestionario del documento */}
                  {msg.actionCards && msg.actionCards.length > 0 && !msg.isStreaming && (
                    <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-brand-silver pt-3.5 sm:grid-cols-3">
                      {msg.actionCards.map((card) => (
                        <Link
                          key={card.route}
                          to={card.route}
                          className="group flex flex-col justify-between rounded-xl border border-brand-silver bg-brand-white p-3 transition hover:border-brand-emerald hover:bg-brand-mint/15"
                        >
                          <div>
                            <p className="text-xs font-bold text-brand-pine">{card.label}</p>
                            <p className="mt-1 text-[11px] text-brand-steel">
                              {card.description}
                            </p>
                          </div>
                          <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-pine group-hover:text-brand-emerald">
                            Abrir cuestionario
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  <p
                    className={`mt-2 text-[10px] ${
                      msg.role === 'user' ? 'text-brand-white/75' : 'text-brand-steel'
                    }`}
                  >
                    {msg.timestamp}
                  </p>
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-silver bg-brand-white text-brand-pine">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
              </div>
            ))}

            {/* Simulación de razonamiento */}
            {assistant.isReasoning && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                </div>
                <div className="rounded-2xl border border-brand-emerald/50 bg-brand-emerald/10 px-4 py-3">
                  <p className="text-xs font-semibold text-brand-pine">
                    {assistant.reasoningStatus}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Caja de prompt libre y carga de hasta 5 archivos */}
      <form
        onSubmit={handleSubmit}
        className="modular-card p-4"
        aria-label="Enviar consulta al asistente IA"
      >
        {assistant.attachmentError && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{assistant.attachmentError}</span>
          </div>
        )}

        {assistant.attachments.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {assistant.attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-emerald/50 bg-brand-emerald/10 px-2.5 py-1 text-xs text-brand-pine"
              >
                <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-w-[180px] truncate font-medium">{att.name}</span>
                <span className="text-[10px] text-brand-steel">({att.sizeLabel})</span>
                <button
                  type="button"
                  onClick={() => assistant.removeAttachment(att.id)}
                  aria-label={`Quitar ${att.name}`}
                  className="ml-0.5 rounded p-0.5 text-brand-steel hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <label htmlFor="assistant-prompt-textarea" className="sr-only">
          Escribe tu consulta o instrucción legal
        </label>
        <textarea
          id="assistant-prompt-textarea"
          rows={3}
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder={currentModeObj.placeholder}
          className="w-full resize-none rounded-xl border border-brand-silver bg-brand-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-brand-steel focus:border-brand-emerald"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={(e) => {
                assistant.addAttachments(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
              aria-label="Seleccionar archivos adjuntos"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:border-brand-emerald hover:text-brand-pine"
            >
              <Plus className="h-4 w-4 text-brand-emerald" aria-hidden="true" />
              Agregar archivos ({assistant.attachments.length}/{assistant.maxAttachments})
            </button>
          </div>

          <button
            type="submit"
            disabled={!promptInput.trim() || assistant.isReasoning}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {assistant.isReasoning ? 'Procesando...' : 'Enviar consulta'}
          </button>
        </div>
      </form>
    </main>
  );
};
