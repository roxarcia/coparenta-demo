/**
 * CoParenta (CobraTEK) — Componente: DocumentViewerModal
 * Modal visor de expedientes cifrados de la Bóveda con descarga real a PDF.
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-viewer-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="doc-viewer-title" className="text-sm font-bold text-slate-900 sm:text-base">
                {document.file_name}
              </h2>
              <p className="text-xs text-slate-500">
                {document.vault} / {document.folder} · Versión {document.version} · {document.file_size}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {isDownloading ? 'Generando PDF...' : 'Descargar PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de documento"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-8">
          <article className="document-paper mx-auto max-w-3xl">
            <div
              dangerouslySetInnerHTML={{
                __html:
                  document.html_content ||
                  '<p>Vista previa no disponible para este archivo binario.</p>',
              }}
            />
          </article>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 text-[11px] text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Descifrado localmente en memoria · AES-256 Zero-Knowledge</span>
          </div>
          {document.hash_sha256 && (
            <span className="font-mono text-[10px] text-slate-500">
              SHA-256: {document.hash_sha256.slice(0, 24)}...
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
