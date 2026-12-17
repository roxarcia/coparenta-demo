/**
 * CoParenta by CobraTEK — Vista: AssistantView (Ruta `/asistente`)
 * Chatbot limpio y enfocado únicamente en consultas legales (sin pestañas extra
 * ni accesos redundantes en la cabecera). Alto contraste CobraTEK.
 */

import React, { useRef, useState } from 'react';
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || assistant.isReasoning) return;
    assistant.sendPrompt(promptInput, 'consulta');
    setPromptInput('');
  };

  return (
    <main className="pb-10" aria-label="Asistente de consulta CoParenta">
      {/* Banner unicolor CobraTEK para la cabecera del chat */}
      <section className="bg-brand-pine px-4 pb-12 pt-7 text-brand-white sm:px-6">
        <div className="mx-auto max-w-4xl">
          <h1 className="hero-title-shadow font-title text-2xl font-bold text-brand-white sm:text-3xl">
            Asistente de Consulta Legal
          </h1>
          <p className="mt-1.5 text-sm text-white/90">
            Hola, {activeActor.name}. Cuéntame tu situación con tus palabras y te oriento paso a
            paso.
          </p>
        </div>
      </section>

      <div className="mx-auto -mt-6 max-w-4xl px-4 sm:px-6">
        {/* Historial conversacional */}
        <section
          aria-label="Conversación con el asistente"
          aria-live="polite"
          className="modular-card mb-4 min-h-[380px] space-y-5 p-5 shadow-md sm:p-6"
        >
          {assistant.messages.length === 0 && !assistant.isReasoning ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-pine text-brand-white shadow-sm">
                <Bot className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-title text-base font-bold text-neutral-900">
                ¿En qué te puedo ayudar hoy?
              </h2>
              <p className="mt-1 max-w-md text-xs text-neutral-600">
                Escríbeme cualquier pregunta sobre acuerdos familiares, manutención, permisos de
                viaje o bienes comunes.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {QUICK_PROMPTS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => assistant.sendPrompt(suggestion, 'consulta')}
                    className="rounded-xl border border-[#CBD5CF] bg-[#F7FAF8] px-3.5 py-2 text-left text-xs font-medium text-neutral-800 transition hover:border-brand-pine hover:bg-[#E8F3ED] hover:text-brand-pine"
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
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-pine text-brand-white">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl border p-4 shadow-sm ${
                      msg.role === 'user'
                        ? 'border-brand-pine bg-brand-pine text-brand-white'
                        : 'border-[#CBD5CF] bg-[#F7FAF8] text-neutral-900'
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

                    <pre className="whitespace-pre-wrap font-body text-xs leading-relaxed">
                      {msg.text}
                      {msg.isStreaming && (
                        <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-brand-pine align-middle" />
                      )}
                    </pre>

                    {msg.actionCards && msg.actionCards.length > 0 && !msg.isStreaming && (
                      <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[#CBD5CF] pt-3.5 sm:grid-cols-3">
                        {msg.actionCards.map((card) => (
                          <Link
                            key={card.route}
                            to={card.route}
                            className="group flex flex-col justify-between rounded-xl border border-[#CBD5CF] bg-brand-white p-3 transition hover:border-brand-pine hover:bg-[#E8F3ED]"
                          >
                            <div>
                              <p className="text-xs font-bold text-brand-pine">{card.label}</p>
                              <p className="mt-1 text-[11px] text-neutral-600">
                                {card.description}
                              </p>
                            </div>
                            <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-brand-pine">
                              Ir al formulario
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}

                    <p
                      className={`mt-2 text-[10px] ${
                        msg.role === 'user' ? 'text-white/80' : 'text-neutral-500'
                      }`}
                    >
                      {msg.timestamp}
                    </p>
                  </div>

                  {msg.role === 'user' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#CBD5CF] bg-brand-white text-brand-pine">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </div>
              ))}

              {assistant.isReasoning && (
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-pine text-brand-white">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  </div>
                  <div className="rounded-2xl border border-brand-emerald bg-[#E8F3ED] px-4 py-3">
                    <p className="text-xs font-semibold text-brand-pine">
                      {assistant.reasoningStatus}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Caja de mensaje y adjuntos */}
        <form
          onSubmit={handleSubmit}
          className="modular-card p-4 shadow-md"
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-emerald bg-[#E8F3ED] px-2.5 py-1 text-xs text-brand-pine"
                >
                  <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="max-w-[180px] truncate font-semibold">{att.name}</span>
                  <span className="text-[10px] text-neutral-600">({att.sizeLabel})</span>
                  <button
                    type="button"
                    onClick={() => assistant.removeAttachment(att.id)}
                    aria-label={`Quitar ${att.name}`}
                    className="ml-0.5 rounded p-0.5 text-neutral-600 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <label htmlFor="assistant-prompt-textarea" className="sr-only">
            Escribe tu consulta legal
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
            placeholder="Escribe tu pregunta aquí..."
            className="w-full resize-none rounded-xl border border-[#CBD5CF] bg-[#F7FAF8] px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-brand-pine focus:bg-brand-white"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5CF] bg-[#F7FAF8] px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:border-brand-pine hover:text-brand-pine"
              >
                <Plus className="h-4 w-4 text-brand-pine" aria-hidden="true" />
                Adjuntar archivos ({assistant.attachments.length}/{assistant.maxAttachments})
              </button>
            </div>

            <button
              type="submit"
              disabled={!promptInput.trim() || assistant.isReasoning}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-[#3B7A5B] disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {assistant.isReasoning ? 'Respondiendo...' : 'Enviar'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};
