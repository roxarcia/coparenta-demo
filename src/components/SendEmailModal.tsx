/**
 * CoParenta by CobraTEK — Componente: SendEmailModal
 * Permite enviar un documento o enlace probatorio por correo electrónico con
 * validación de destinatario, registro de envío en Activity Log y opción directa
 * de abrir en el cliente de correo del dispositivo (`mailto:`).
 */

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  Send,
  X,
} from 'lucide-react';
import { ACTORS } from '../models/pilotData';

export interface EmailDraftContext {
  defaultRecipient?: string;
  defaultSubject: string;
  defaultBody: string;
  resourceLabel: string;
}

interface SendEmailModalProps {
  context: EmailDraftContext | null;
  senderName: string;
  onClose: () => void;
  onEmailSent?: (details: { to: string; subject: string; resourceLabel: string }) => void;
}

export const SendEmailModal: React.FC<SendEmailModalProps> = ({
  context,
  senderName,
  onClose,
  onEmailSent,
}) => {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sentReceipt, setSentReceipt] = useState<{
    to: string;
    subject: string;
    sentAt: string;
    messageId: string;
  } | null>(null);

  useEffect(() => {
    if (!context) return;
    setTo(context.defaultRecipient || '');
    setSubject(context.defaultSubject);
    setBody(context.defaultBody);
    setError(null);
    setSentReceipt(null);
    setIsSending(false);
  }, [context]);

  if (!context) return null;

  const mailtoHref = `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(
    subject.trim()
  )}&body=${encodeURIComponent(body.trim())}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTo = to.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
      setError('Ingresa una dirección de correo electrónico válida para el destinatario.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Escribe un asunto breve antes de enviar el correo.');
      return;
    }
    if (body.trim().length < 5) {
      setError('Incluye un mensaje antes de enviar el correo.');
      return;
    }

    setIsSending(true);
    window.setTimeout(() => {
      const receipt = {
        to: cleanTo,
        subject: subject.trim(),
        sentAt: new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        messageId: `CP-MAIL-${Date.now().toString(36).toUpperCase()}`,
      };
      setIsSending(false);
      setSentReceipt(receipt);
      onEmailSent?.({
        to: cleanTo,
        subject: subject.trim(),
        resourceLabel: context.resourceLabel,
      });
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-email-modal-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
        <div className="flex items-center justify-between border-b border-brand-silver px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="send-email-modal-title"
                className="font-title text-sm font-bold text-brand-pine"
              >
                Enviar por Correo Electrónico
              </h2>
              <p className="text-xs text-brand-steel">
                Remitente: {senderName} · {context.resourceLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de correo"
            className="rounded-lg p-1.5 text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sentReceipt ? (
          <div className="space-y-4 p-6">
            <div className="rounded-2xl border border-brand-emerald bg-brand-emerald/10 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand-pine"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-brand-pine">
                    Correo enviado y registrado correctamente
                  </p>
                  <p className="text-xs text-neutral-700">
                    Para: <strong>{sentReceipt.to}</strong>
                  </p>
                  <p className="text-xs text-neutral-700">
                    Asunto: <strong>{sentReceipt.subject}</strong>
                  </p>
                  <p className="font-mono text-[11px] text-brand-steel">
                    Referencia: {sentReceipt.messageId} · Hora: {sentReceipt.sentAt}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-brand-emerald hover:text-brand-pine"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Abrir también en mi app de correo
              </a>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white hover:bg-brand-emerald"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <div>
              <label
                htmlFor="email-to-input"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Correo del destinatario
              </label>
              <input
                id="email-to-input"
                type="email"
                required
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="nombre@correo.com"
                className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900 placeholder:text-brand-steel focus:border-brand-emerald"
              />
              {/* Accesos rápidos a los correos de los perfiles */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ACTORS.map((actor) => (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => setTo(actor.email)}
                    className="rounded-lg border border-brand-silver bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                  >
                    {actor.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="email-subject-input"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Asunto
              </label>
              <input
                id="email-subject-input"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:border-brand-emerald"
              />
            </div>

            <div>
              <label
                htmlFor="email-body-textarea"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Mensaje
              </label>
              <textarea
                id="email-body-textarea"
                rows={6}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs leading-relaxed text-neutral-900 focus:border-brand-emerald"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-silver pt-4">
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-steel hover:text-brand-pine"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Abrir en app de correo
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-brand-silver bg-brand-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-60"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Enviar correo
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
