/**
 * CoParenta by CobraTEK — Vista: PublicSharedView (`/#/shared/:token`)
 * Portal público de verificación externa para terceros y autoridades sin iniciar sesión.
 * Soporta tanto documentos individuales como bóvedas completas, exige el código de
 * seguridad de 6 caracteres y se suscribe en tiempo real a revocaciones.
 */

import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Download,
  FileText,
  FolderLock,
  KeyRound,
  Loader2,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { CoParentaBrandMark } from '../components/Navbar';
import { usePublicSharedVerification } from '../controllers/useShareLinks';
import { DocumentItem } from '../models/types';
import { exportHtmlToPdf } from '../utils/documentExport';

export const PublicSharedView: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const verification = usePublicSharedVerification(token);
  const [codeInput, setCodeInput] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [selectedVaultDoc, setSelectedVaultDoc] = useState<DocumentItem | null>(null);

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verification.verifySecurityCode(codeInput);
  };

  const handleDownloadPdf = async (doc: DocumentItem) => {
    setDownloadingId(doc.id);
    try {
      const html =
        doc.html_content ||
        `<div style="font-family: Georgia, serif; padding: 24px;"><h1>${doc.file_name}</h1></div>`;
      await exportHtmlToPdf(html, doc.file_name);
    } finally {
      setDownloadingId(null);
    }
  };

  const activeDocToRender =
    verification.link?.scope === 'vault'
      ? selectedVaultDoc || verification.vaultDocuments[0] || null
      : verification.document;

  return (
    <div className="min-h-screen bg-brand-surface">
      <header className="brand-banner-gradient border-b border-white/15 text-brand-white shadow-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-white p-1.5 shadow-sm">
              <CoParentaBrandMark className="h-full w-full" />
            </div>
            <div>
              <span className="font-title text-base font-bold text-brand-white">CoParenta</span>
              <p className="text-[11px] text-white/80">
                Portal Público de Verificación Probatoria · CobraTEK
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-brand-white">
            <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
            Verificación en vivo
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {verification.isLoading ? (
          <div className="modular-card flex flex-col items-center justify-center gap-3 p-14 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand-pine" aria-hidden="true" />
            <p className="text-sm font-medium text-neutral-700">
              Verificando integridad y vigencia del enlace probatorio...
            </p>
          </div>
        ) : verification.isRevokedOrExpired || !verification.link ? (
          <section
            role="alert"
            aria-live="assertive"
            className="mx-auto max-w-xl rounded-2xl border-2 border-rose-300 bg-brand-white p-8 text-center shadow-sm"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-title text-lg font-bold text-rose-900">
              Acceso Restringido
            </h1>
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
              Acceso denegado: Este enlace ha expirado, fue eliminado o sus permisos fueron
              revocados por el propietario
            </p>
            <p className="mt-4 text-xs text-brand-steel">
              El propietario controla en tiempo real la validez de los enlaces compartidos desde
              CoParenta.
            </p>
            <div className="mt-6">
              <Link
                to="/"
                className="inline-flex items-center rounded-xl border border-brand-silver bg-brand-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:border-brand-emerald"
              >
                Ir a CoParenta
              </Link>
            </div>
          </section>
        ) : !verification.isAuthorized ? (
          <section
            aria-labelledby="verify-code-title"
            className="modular-card mx-auto max-w-md p-6 sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 id="verify-code-title" className="font-title text-base font-bold text-brand-pine">
                  Verificación de Seguridad
                </h1>
                <p className="text-xs text-brand-steel">{verification.link.file_name}</p>
              </div>
            </div>

            <form onSubmit={handleVerifySubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="security-code-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700"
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
                  className="w-full rounded-xl border border-brand-silver bg-brand-white px-4 py-2.5 text-center font-mono text-lg font-bold tracking-[0.25em] text-neutral-900 focus:border-brand-emerald"
                />
              </div>

              {verification.codeError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{verification.codeError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-brand-pine px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-emerald"
              >
                Desbloquear Expediente Verificado
              </button>
            </form>

            <p className="mt-4 text-center text-[11px] text-brand-steel">
              Vigencia hasta el <strong className="text-neutral-800">{verification.link.expires_at}</strong> ·
              Transporte cifrado TLS 1.3
            </p>
          </section>
        ) : (
          <section aria-label="Recurso verificado" className="space-y-5">
            <div className="modular-card flex flex-wrap items-center justify-between gap-3 border-brand-emerald p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-emerald/15 px-2.5 py-0.5 text-xs font-semibold text-brand-pine">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {verification.link.scope === 'vault'
                      ? 'Bóveda Verificada y Vigente'
                      : 'Expediente Auténtico y Vigente'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-brand-steel">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Vigente hasta: <strong className="text-neutral-800">{verification.link.expires_at}</strong>
                  </span>
                </div>
                <h1 className="mt-1.5 font-title text-base font-bold text-neutral-900">
                  {verification.link.file_name}
                </h1>
              </div>

              {activeDocToRender && (
                <button
                  type="button"
                  disabled={downloadingId === activeDocToRender.id}
                  onClick={() => handleDownloadPdf(activeDocToRender)}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2.5 text-xs font-semibold text-brand-white hover:bg-brand-emerald disabled:opacity-60"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {downloadingId === activeDocToRender.id
                    ? 'Preparando PDF...'
                    : 'Descargar PDF Certificado'}
                </button>
              )}
            </div>

            {/* Si el enlace comparte una bóveda completa, listar todos los documentos */}
            {verification.link.scope === 'vault' && (
              <div className="modular-card p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold text-brand-pine">
                  <FolderLock className="h-4 w-4" aria-hidden="true" />
                  Documentos incluidos en la bóveda ({verification.vaultDocuments.length})
                </div>
                {verification.vaultDocuments.length === 0 ? (
                  <p className="text-xs text-brand-steel">
                    Esta bóveda aún no contiene documentos archivados.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {verification.vaultDocuments.map((doc) => {
                      const isSelected = activeDocToRender?.id === doc.id;
                      return (
                        <div
                          key={doc.id}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                            isSelected
                              ? 'border-brand-emerald bg-brand-emerald/10'
                              : 'border-brand-silver bg-brand-white'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedVaultDoc(doc)}
                            className="inline-flex items-center gap-2 text-left font-semibold text-neutral-900"
                          >
                            <FileText className="h-4 w-4 text-brand-emerald" aria-hidden="true" />
                            <span>{doc.file_name}</span>
                            <span className="text-[11px] font-normal text-brand-steel">
                              ({doc.folder})
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={downloadingId === doc.id}
                            onClick={() => handleDownloadPdf(doc)}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1 text-[11px] font-semibold text-brand-pine hover:border-brand-emerald"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            PDF
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeDocToRender && (
              <article className="document-paper">
                {activeDocToRender.hash_sha256 && (
                  <p className="mb-4 rounded-lg border border-brand-silver bg-neutral-50 px-3 py-2 font-mono text-[11px] text-neutral-600">
                    SHA-256: {activeDocToRender.hash_sha256}
                  </p>
                )}
                <div
                  dangerouslySetInnerHTML={{
                    __html:
                      activeDocToRender.html_content ||
                      `<p>Expediente certificado: ${activeDocToRender.file_name}</p>`,
                  }}
                />
              </article>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
