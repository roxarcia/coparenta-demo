/**
 * CoParenta by CobraTEK — Componente: DocumentViewerModal
 * Modal visor de expedientes cifrados con descarga real a PDF.
 */

import React, { useState } from 'react';
import { Download, FileCheck2, ShieldCheck, X } from 'lucide-react';
import { DocumentItem } from '../models/types';
import { exportHtmlToPdf } from '../utils/documentExport';

interface DocumentViewerModalProps {
  document: DocumentItem | null;
  onClose: () => void;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  document,
  onClose,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);

  if (!document) return null;

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      const html =
        document.html_content ||
        `<div style="font-family: Georgia, serif; padding: 20px;"><h1>${document.file_name}</h1><p>Documento cifrado en CoParenta (${document.vault}/${document.folder}).</p></div>`;
      await exportHtmlToPdf(html, document.file_name);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-viewer-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-silver px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="doc-viewer-title"
                className="font-title text-sm font-bold text-neutral-900 sm:text-base"
              >
                {document.file_name}
              </h2>
              <p className="text-xs text-brand-steel">
                {document.vault} / {document.folder} · Versión {document.version} ·{' '}
                {document.file_size}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3.5 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {isDownloading ? 'Generando PDF...' : 'Descargar PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de documento"
              className="rounded-lg p-1.5 text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-neutral-100/70 p-4 sm:p-8">
          <article className="document-paper mx-auto max-w-3xl">
            <div
              dangerouslySetInnerHTML={{
                __html:
                  document.html_content ||
                  '<p>Vista previa no disponible para este archivo.</p>',
              }}
            />
          </article>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-silver bg-brand-white px-6 py-3 text-[11px] text-brand-steel">
          <div className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-brand-pine" aria-hidden="true" />
            <span>Descifrado localmente · AES-256 Zero-Knowledge</span>
          </div>
          {document.hash_sha256 && (
            <span className="font-mono text-[10px]">
              SHA-256: {document.hash_sha256.slice(0, 24)}...
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
