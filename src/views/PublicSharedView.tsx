/**
 * CoParenta (CobraTEK) — Vista: PublicSharedView (`/#/shared/:token`)
 * Portal público de verificación externa para terceros / autoridades sin requerir
 * inicio de sesión en CoParenta.
 *  - Consulta `token` en Supabase y escucha cambios en tiempo real (Supabase Realtime).
 *  - Exige Código de Seguridad de 6 caracteres.
 *  - En el instante en que el propietario pulsa "Revocar / Eliminar enlace",
 *    bloquea inmediatamente la vista (< 1s) con el mensaje probatorio exacto.
 */

import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Download,
  KeyRound,
  Loader2,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { usePublicSharedVerification } from '../controllers/useShareLinks';
import { exportHtmlToPdf } from '../utils/documentExport';

export const PublicSharedView: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const verification = usePublicSharedVerification(token);
  const [codeInput, setCodeInput] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verification.verifySecurityCode(codeInput);
  };

  const handleDownloadPdf = async () => {
    if (!verification.document) return;
    setIsDownloading(true);
    try {
      const html =
        verification.document.html_content ||
        `<div style="font-family: Georgia, serif; padding: 24px;"><h1>${verification.document.file_name}</h1></div>`;
      await exportHtmlToPdf(html, verification.document.file_name);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Cabecera minimalista del portal externo */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-bold text-slate-900">CoParenta</span>
              <p className="text-[11px] text-slate-500">
                Portal Público de Verificación Probatoria · CobraTEK
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
            <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
            {verification.source === 'supabase'
              ? 'Supabase Realtime Activo'
              : 'Sincronización en vivo'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {verification.isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-14 text-center shadow-sm">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700">
              Verificando integridad y vigencia del enlace probatorio...
            </p>
          </div>
        ) : verification.isRevokedOrExpired || !verification.link ? (
          /* ESTADO BLOQUEADO / REVOCADO EN TIEMPO REAL */
          <section
            role="alert"
            aria-live="assertive"
            className="mx-auto max-w-xl rounded-2xl border-2 border-rose-300 bg-white p-8 text-center shadow-lg"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-rose-900">
              Acceso Restringido
            </h1>
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
              Acceso denegado: Este enlace ha expirado, fue eliminado o sus permisos fueron
              revocados por el propietario
            </p>
            <p className="mt-4 text-xs text-slate-500">
              El propietario controla en tiempo real la validez probatoria de los expedientes
              compartidos desde CoParenta.
            </p>
            <div className="mt-6">
              <Link
                to="/"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Ir a CoParenta
              </Link>
            </div>
          </section>
        ) : !verification.isAuthorized ? (
          /* PANTALLA DE INGRESO DEL CÓDIGO DE SEGURIDAD DE 6 CARACTERES */
          <section
            aria-labelledby="verify-code-title"
            className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 id="verify-code-title" className="text-base font-bold text-slate-900">
                  Verificación de Seguridad
                </h1>
                <p className="text-xs text-slate-500">
                  Documento protegido: {verification.link.file_name}
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifySubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="security-code-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Código de Seguridad (6 caracteres)
                </label>
                <input
                  id="security-code-input"
                  type="text"
                  maxLength={6}
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Ej. 8KieBx"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center font-mono text-lg font-bold tracking-[0.25em] text-slate-900"
                />
              </div>

              {verification.codeError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{verification.codeError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                Desbloquear Expediente Verificado
              </button>
            </form>

            <p className="mt-4 text-center text-[11px] text-slate-500">
              Vigencia del enlace hasta el <strong>{verification.link.expires_at}</strong> ·
              Transporte cifrado TLS 1.3
            </p>
          </section>
        ) : (
          /* EXPEDIENTE AUTORIZADO EN VIVO */
          <section aria-label="Expediente verificado" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Expediente Auténtico y Vigente
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Vigente hasta: <strong>{verification.link.expires_at}</strong>
                  </span>
                </div>
                <h1 className="mt-1.5 text-base font-bold text-slate-900">
                  {verification.link.file_name}
                </h1>
                {verification.document?.hash_sha256 && (
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    SHA-256: {verification.document.hash_sha256}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={isDownloading}
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {isDownloading ? 'Preparando PDF...' : 'Descargar PDF Certificado'}
              </button>
            </div>

            <article className="document-paper">
              <div
                dangerouslySetInnerHTML={{
                  __html:
                    verification.document?.html_content ||
                    `<p>Expediente certificado: ${verification.link.file_name}</p>`,
                }}
              />
            </article>
          </section>
        )}
      </main>
    </div>
  );
};
