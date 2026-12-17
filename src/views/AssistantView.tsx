/**
 * CoParenta by CobraTEK — Vista: AssistantView (Ruta `/asistente`)
 * Interfaz conversacional estable y firme:
 *  - Marco único estructurado con área de mensajes de altura fija y scroll interno
 *    suave (el formulario inferior nunca salta durante la escritura en vivo)
 *  - Paleta de verdes botánicos calmados (dinámica según el tema seleccionado, 0% azul)
 *  - Mensajes renderizados con párrafos limpios y alta legibilidad
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Loader2,
  Paperclip,
  Plus,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { useLegalAssistant } from '../controllers/useLegalAssistant';
import { ActorProfile } from '../models/types';

interface AssistantViewProps {
  activeActor: ActorProfile;
}

const QUICK_PROMPTS = [
  '¿Cómo se calcula una manutención infantil proporcional?',
  '¿Qué necesito para un permiso temporal de viaje con mi hijo?',
  '¿Cómo organizar una distribución justa de bienes comunes?',
];

export const AssistantView: React.FC<AssistantViewProps> = ({ activeActor }) => {
  const assistant = useLegalAssistant('consulta');
  const [promptInput, setPromptInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Scroll interno estable sin mover la ventana completa ni desestabilizar el layout
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [assistant.messages, assistant.isReasoning]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || assistant.isReasoning) return;
    assistant.sendPrompt(promptInput, 'consulta');
    setPromptInput('');
  };

  return (
    <main className="pb-10" aria-label="Asistente de consulta CoParenta">
      {/* Banner con degradado y destello */}
      <section className="brand-banner-gradient px-5 pb-14 pt-8 text-brand-white sm:px-8">
        <div className="mx-auto max-w-5xl">
          <h1 className="hero-title-shadow font-title text-3xl font-extrabold text-brand-white sm:text-4xl">
            Asistente de Consulta Legal
          </h1>
          <p className="mt-2 text-base text-white/95 sm:text-lg">
            Hola, {activeActor.name}. Cuéntame tu situación con tus palabras y te oriento paso a
            paso.
          </p>
        </div>
      </section>

      {/* Marco único y estable de chat + caja de envío anclada */}
      <div className="mx-auto -mt-6 max-w-5xl px-5 sm:px-8">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-lg">
          {/* Área fija con scroll interno para que la altura nunca salte */}
          <div
            ref={scrollContainerRef}
            tabIndex={0}
            role="region"
            aria-label="Conversación con el asistente"
            aria-live="polite"
            className="h-[480px] overflow-y-auto bg-brand-soft/60 p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-pine sm:p-6"
          >
            {assistant.messages.length === 0 && !assistant.isReasoning ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-pine p-3 text-brand-white shadow-sm">
                  <Bot className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-title text-lg font-bold text-neutral-900">
                  ¿En qué te puedo ayudar hoy?
                </h2>
                <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-brand-steel">
                  Escríbeme cualquier duda sobre manutención, viajes con menores o distribución de
                  bienes, o elige una pregunta de ejemplo.
                </p>

                <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2.5">
                  {QUICK_PROMPTS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => assistant.sendPrompt(suggestion, 'consulta')}
                      className="rounded-xl border border-brand-silver bg-brand-white px-4 py-2.5 text-left text-sm font-medium text-neutral-800 shadow-sm transition hover:border-brand-pine hover:bg-brand-tint hover:text-brand-pine"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {assistant.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-pine text-brand-white shadow-sm">
                        <Bot className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}

                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3.5 shadow-sm ${
                        msg.role === 'user'
                          ? 'bg-brand-pine text-brand-white'
                          : 'border border-brand-silver bg-brand-white text-neutral-900'
                      }`}
                    >
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mb-2.5 flex flex-wrap gap-1.5">
                          {msg.attachments.map((att) => (
                            <span
                              key={att.id}
                              className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2 py-0.5 text-[11px] text-brand-white"
                            >
                              <Paperclip className="h-3 w-3" aria-hidden="true" />
                              {att.name}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2 text-sm leading-relaxed">
                        {msg.text.split('\n\n').map((block, bIdx) => (
                          <div key={bIdx} className="whitespace-pre-line">
                            {block}
                          </div>
                        ))}
                        {msg.isStreaming && (
                          <span className="inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-brand-emerald align-middle" />
                        )}
                      </div>

                      {msg.actionCards && msg.actionCards.length > 0 && !msg.isStreaming && (
                        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-brand-silver pt-3.5 sm:grid-cols-3">
                          {msg.actionCards.map((card) => (
                            <Link
                              key={card.route}
                              to={card.route}
                              className="group flex flex-col justify-between rounded-xl border border-brand-silver bg-brand-soft p-3 transition hover:border-brand-pine hover:bg-brand-tint"
                            >
                              <div>
                                <p className="text-xs font-bold text-brand-pine">{card.label}</p>
                                <p className="mt-1 text-[11px] leading-snug text-brand-steel">
                                  {card.description}
                                </p>
                              </div>
                              <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-brand-pine">
                                Abrir formulario
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}

                      <p
                        className={`mt-2 text-right text-[10px] ${
                          msg.role === 'user' ? 'text-white/75' : 'text-brand-steel'
                        }`}
                      >
                        {msg.timestamp}
                      </p>
                    </div>

                    {msg.role === 'user' && (
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-silver bg-brand-white text-brand-pine shadow-sm">
                        <User className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                ))}

                {assistant.isReasoning && (
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-pine text-brand-white shadow-sm">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    </div>
                    <div className="rounded-2xl border border-brand-emerald/60 bg-brand-tint px-4 py-2.5">
                      <p className="text-xs font-semibold text-brand-pine">
                        {assistant.reasoningStatus}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Barra inferior fija de entrada */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-brand-silver bg-brand-white p-4"
            aria-label="Enviar consulta al asistente"
          >
            {assistant.attachmentError && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800"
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-emerald/60 bg-brand-tint px-2.5 py-1 text-xs text-brand-pine"
                  >
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="max-w-[180px] truncate font-semibold">{att.name}</span>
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

            <div className="flex flex-col gap-2.5">
              <label htmlFor="assistant-prompt-textarea" className="sr-only">
                Escribe tu consulta legal
              </label>
              <textarea
                id="assistant-prompt-textarea"
                rows={2}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder="Escribe tu pregunta aquí..."
                className="w-full resize-none rounded-xl border border-brand-silver bg-brand-soft px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-brand-steel focus:border-brand-pine focus:bg-brand-white"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={(e) => {
                      assistant.addAttachments(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                    aria-label="Adjuntar archivos"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:border-brand-pine hover:text-brand-pine"
                  >
                    <Plus className="h-4 w-4 text-brand-pine" aria-hidden="true" />
                    Adjuntar archivos ({assistant.attachments.length}/{assistant.maxAttachments})
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={!promptInput.trim() || assistant.isReasoning}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {assistant.isReasoning ? 'Respondiendo...' : 'Enviar'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
};
