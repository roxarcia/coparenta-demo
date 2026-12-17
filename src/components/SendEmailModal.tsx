/**
 * CoParenta by CobraTEK — Componente: SendEmailModal
 * Permite enviar un documento o enlace probatorio por correo electrónico real:
 *  - Envío automático vía SMTP/Gmail o EmailJS si está configurado en `.env`
 *  - Envío real directo en 1 clic vía Gmail Web o app de correo del dispositivo
 *  - Validación inline en rojo (sin tooltips HTML nativos) y registro en Activity Log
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
import {
  buildGmailComposeUrl,
  buildMailtoUrl,
  checkRealEmailStatus,
  sendRealEmail,
} from '../services/emailService';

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
  const [fieldErrors, setFieldErrors] = useState<{
    to?: string;
    subject?: string;
    body?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [emailConfig, setEmailConfig] = useState<{
    configured: boolean;
    provider: 'smtp' | 'emailjs' | 'none';
    sender?: string | null;
  }>({ configured: false, provider: 'none', sender: null });

  const [sentReceipt, setSentReceipt] = useState<{
    to: string;
    subject: string;
    sentAt: string;
    messageId: string;
    deliveredReal: boolean;
    from?: string;
    notice?: string;
  } | null>(null);

  useEffect(() => {
    if (!context) return;
    setTo(context.defaultRecipient || '');
    setSubject(context.defaultSubject);
    setBody(context.defaultBody);
    setFieldErrors({});
    setServerError(null);
    setSentReceipt(null);
    setIsSending(false);
    checkRealEmailStatus().then(setEmailConfig);
  }, [context]);

  if (!context) return null;

  const mailtoHref = buildMailtoUrl(to, subject, body);
  const gmailHref = buildGmailComposeUrl(to, subject, body);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const errors: { to?: string; subject?: string; body?: string } = {};

    const cleanTo = to.trim();
    if (!cleanTo) {
      errors.to = 'Ingresa el correo electrónico del destinatario.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
      errors.to = 'El formato del correo electrónico no es válido.';
    }

    if (subject.trim().length < 3) {
      errors.subject = 'Escribe un asunto de al menos 3 caracteres.';
    }

    if (body.trim().length < 5) {
      errors.body = 'Incluye un mensaje antes de enviar el correo.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSending(true);
    try {
      const result = await sendRealEmail({
        to: cleanTo,
        subject: subject.trim(),
        body: body.trim(),
        senderName,
      });

      if (!result.ok) {
        setServerError(result.error || 'No se pudo enviar el correo.');
        return;
      }

      setSentReceipt({
        to: cleanTo,
        subject: subject.trim(),
        sentAt: new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        messageId: result.messageId,
        deliveredReal: result.deliveredReal,
        from: result.from,
        notice: result.notice,
      });

      onEmailSent?.({
        to: cleanTo,
        subject: subject.trim(),
        resourceLabel: context.resourceLabel,
      });
    } finally {
      setIsSending(false);
    }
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
            <div
              className={`rounded-2xl border p-5 ${
                sentReceipt.deliveredReal
                  ? 'border-[#92D7B1] bg-[#E8F6EE]'
                  : 'border-amber-200 bg-amber-50/70'
              }`}
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    sentReceipt.deliveredReal ? 'text-brand-pine' : 'text-amber-700'
                  }`}
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p
                    className={`text-sm font-bold ${
                      sentReceipt.deliveredReal ? 'text-brand-pine' : 'text-amber-900'
                    }`}
                  >
                    {sentReceipt.deliveredReal
                      ? 'Correo real entregado al destinatario'
                      : 'Envío registrado en CoParenta (falta configurar SMTP en .env)'}
                  </p>
                  <p className="text-xs text-neutral-700">
                    Para: <strong>{sentReceipt.to}</strong>
                  </p>
                  <p className="text-xs text-neutral-700">
                    Asunto: <strong>{sentReceipt.subject}</strong>
                  </p>
                  {sentReceipt.from && (
                    <p className="text-xs text-neutral-700">
                      Enviado desde: <strong>{sentReceipt.from}</strong>
                    </p>
                  )}
                  <p className="font-mono text-[11px] text-brand-steel">
                    Referencia: {sentReceipt.messageId} · Hora: {sentReceipt.sentAt}
                  </p>
                  {sentReceipt.notice && (
                    <p className="pt-1.5 text-xs text-amber-900">{sentReceipt.notice}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={gmailHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-pine bg-brand-tint px-3.5 py-2 text-xs font-semibold text-brand-pine hover:bg-[#D9F0E3]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Abrir redactado en Gmail Web
                </a>
                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                >
                  App de correo
                </a>
              </div>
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
          <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
            {emailConfig.configured && (
              <div className="flex items-center gap-2 rounded-xl border border-[#92D7B1] bg-[#E8F6EE] px-3 py-2 text-xs font-medium text-brand-pine">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Correo real conectado ({emailConfig.sender}) · El destinatario recibirá este
                  mensaje en su bandeja de entrada.
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="email-to-input"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Correo del destinatario *
              </label>
              <input
                id="email-to-input"
                type="email"
                aria-invalid={Boolean(fieldErrors.to)}
                aria-describedby={fieldErrors.to ? 'email-to-error' : undefined}
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  if (fieldErrors.to) setFieldErrors((p) => ({ ...p, to: undefined }));
                }}
                placeholder="nombre@correo.com"
                className={`w-full rounded-xl border bg-brand-white px-3 py-2 text-sm text-neutral-900 placeholder:text-brand-steel focus:outline-none ${
                  fieldErrors.to
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-brand-silver focus:border-brand-emerald'
                }`}
              />
              {fieldErrors.to && (
                <p id="email-to-error" role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldErrors.to}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ACTORS.map((actor) => (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => {
                      setTo(actor.email);
                      setFieldErrors((p) => ({ ...p, to: undefined }));
                    }}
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
                Asunto *
              </label>
              <input
                id="email-subject-input"
                type="text"
                aria-invalid={Boolean(fieldErrors.subject)}
                aria-describedby={fieldErrors.subject ? 'email-subject-error' : undefined}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) setFieldErrors((p) => ({ ...p, subject: undefined }));
                }}
                className={`w-full rounded-xl border bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:outline-none ${
                  fieldErrors.subject
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-brand-silver focus:border-brand-emerald'
                }`}
              />
              {fieldErrors.subject && (
                <p
                  id="email-subject-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {fieldErrors.subject}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email-body-textarea"
                className="mb-1 block text-xs font-semibold text-neutral-700"
              >
                Mensaje *
              </label>
              <textarea
                id="email-body-textarea"
                rows={6}
                aria-invalid={Boolean(fieldErrors.body)}
                aria-describedby={fieldErrors.body ? 'email-body-error' : undefined}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (fieldErrors.body) setFieldErrors((p) => ({ ...p, body: undefined }));
                }}
                className={`w-full rounded-xl border bg-brand-white px-3 py-2 text-xs leading-relaxed text-neutral-900 focus:outline-none ${
                  fieldErrors.body
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-brand-silver focus:border-brand-emerald'
                }`}
              />
              {fieldErrors.body && (
                <p
                  id="email-body-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {fieldErrors.body}
                </p>
              )}
            </div>

            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-silver pt-4">
              <a
                href={gmailHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-3 py-2 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Abrir en Gmail Web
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
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark disabled:opacity-60"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      {emailConfig.configured ? 'Enviar correo real' : 'Enviar correo'}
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
