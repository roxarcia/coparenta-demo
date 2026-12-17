/**
 * CoParenta by CobraTEK — Componente: DocumentViewerModal
 * Modal visor real de PDF:
 *  - Si el archivo fue subido como PDF real, renderiza directamente el PDF original en un iframe
 *    y descarga exactamente el mismo archivo PDF byte a byte.
 *  - Si el documento fue redactado en CoParenta (HTML), genera un PDF real en memoria y lo
 *    muestra dentro del visor PDF nativo del navegador (con opción de cambiar a vista lectura)
 *    para que lo que ves sea 100 % idéntico a lo que se descarga.
 */

import React, { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DocumentItem } from '../models/types';
import {
  dataUrlToBlob,
  downloadBlob,
  generatePdfBlobFromHtml,
} from '../utils/documentExport';

interface DocumentViewerModalProps {
  document: DocumentItem | null;
  onClose: () => void;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  document,
  onClose,
}) => {
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [isPreparingPdf, setIsPreparingPdf] = useState(false);
  const [viewMode, setViewMode] = useState<'pdf' | 'html'>('pdf');

  useEffect(() => {
    if (!document) {
      setPdfBlob(null);
      setPdfObjectUrl(null);
      setImageDataUrl(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setIsPreparingPdf(true);
    setViewMode('pdf');
    setImageDataUrl(null);
    setPdfBlob(null);
    setPdfObjectUrl(null);

    const prepare = async () => {
      try {
        const uploadedUrl =
          typeof document.form_data?.uploadedFileDataUrl === 'string'
            ? document.form_data.uploadedFileDataUrl
            : null;

        if (uploadedUrl && uploadedUrl.startsWith('data:image/')) {
          if (!cancelled) {
            setImageDataUrl(uploadedUrl);
            setIsPreparingPdf(false);
          }
          return;
        }

        let blob: Blob;
        if (uploadedUrl && uploadedUrl.startsWith('data:application/pdf')) {
          blob = dataUrlToBlob(uploadedUrl);
        } else {
          const html =
            document.html_content ||
            `<div style="font-family: Georgia, serif; padding: 20px;"><h1>${document.file_name}</h1><p>Documento cifrado en CoParenta (${document.vault}/${document.folder}).</p></div>`;
          blob = await generatePdfBlobFromHtml(html);
        }

        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setPdfBlob(blob);
        setPdfObjectUrl(createdUrl);
      } catch {
        if (!cancelled) {
          setViewMode('html');
        }
      } finally {
        if (!cancelled) setIsPreparingPdf(false);
      }
    };

    prepare();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [document]);

  if (!document) return null;

  const safePdfName = document.file_name.endsWith('.pdf')
    ? document.file_name
    : `${document.file_name}.pdf`;

  const handleDownloadPdf = async () => {
    if (imageDataUrl) {
      const blob = dataUrlToBlob(imageDataUrl);
      downloadBlob(blob, document.file_name);
      return;
    }
    if (pdfBlob) {
      downloadBlob(pdfBlob, safePdfName);
      return;
    }
    setIsPreparingPdf(true);
    try {
      const html =
        document.html_content ||
        `<div style="font-family: Georgia, serif; padding: 20px;"><h1>${document.file_name}</h1></div>`;
      const blob = await generatePdfBlobFromHtml(html);
      downloadBlob(blob, safePdfName);
    } finally {
      setIsPreparingPdf(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-viewer-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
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

          <div className="flex flex-wrap items-center gap-2">
            {!imageDataUrl && document.html_content && pdfObjectUrl && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'pdf' ? 'html' : 'pdf'))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-brand-pine hover:text-brand-pine"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                {viewMode === 'pdf' ? 'Vista lectura' : 'Vista PDF'}
              </button>
            )}
            {pdfObjectUrl && (
              <a
                href={pdfObjectUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-brand-pine hover:text-brand-pine"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Abrir PDF
              </a>
            )}
            <button
              type="button"
              disabled={isPreparingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3.5 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {isPreparingPdf ? 'Preparando PDF...' : 'Descargar PDF'}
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

        <div className="flex-1 overflow-y-auto bg-neutral-100/80 p-4 sm:p-6">
          {isPreparingPdf ? (
            <div className="flex h-[65vh] flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-brand-pine" aria-hidden="true" />
              <p className="text-sm font-semibold text-neutral-800">
                Descifrando y renderizando vista previa PDF real...
              </p>
            </div>
          ) : imageDataUrl ? (
            <div className="flex justify-center">
              <img
                src={imageDataUrl}
                alt={document.file_name}
                className="max-h-[68vh] rounded-xl border border-brand-silver bg-white object-contain shadow-sm"
              />
            </div>
          ) : viewMode === 'pdf' && pdfObjectUrl ? (
            <iframe
              title={`Visor PDF de ${document.file_name}`}
              src={pdfObjectUrl}
              className="h-[68vh] w-full rounded-xl border border-brand-silver bg-white shadow-sm"
            />
          ) : (
            <article className="document-paper mx-auto max-w-3xl">
              <div
                dangerouslySetInnerHTML={{
                  __html:
                    document.html_content ||
                    '<p>Vista previa no disponible para este archivo.</p>',
                }}
              />
            </article>
          )}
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
