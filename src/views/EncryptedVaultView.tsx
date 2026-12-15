/**
 * CoParenta (CobraTEK) — Vista: EncryptedVaultView (Módulo 2)
 * Bóveda Cifrada Zero-Knowledge integrada nativamente en CoParenta:
 *  - Desbloqueo con Clave Maestra (`CobraTek2026*`) + MFA 6 dígitos
 *  - Autolock 30 min, bloqueo manual, insignias AES-256 / TLS 1.3 y Activity Log
 *  - Arquitectura de bóvedas (`CoParenta_Familia`, `CoParenta_Patrimonio`) y carpetas
 *  - Subida, renombrado con Protocolo CobraTEK (`AAAA-MM_...`), visor PDF y enlaces revocables
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Download,
  Edit2,
  Eye,
  FileCheck2,
  Folder,
  FolderLock,
  KeyRound,
  Link2,
  Lock,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Upload,
} from 'lucide-react';
import { DocumentViewerModal } from '../components/DocumentViewerModal';
import { ShareDocumentModal } from '../components/ShareDocumentModal';
import { useShareLinks } from '../controllers/useShareLinks';
import { useVaultStorage } from '../controllers/useVaultStorage';
import { ActorProfile, DocumentItem, VaultName } from '../models/types';

interface EncryptedVaultViewProps {
  activeActor: ActorProfile;
  vaultController: ReturnType<typeof useVaultStorage>;
}

export const EncryptedVaultView: React.FC<EncryptedVaultViewProps> = ({
  activeActor,
  vaultController,
}) => {
  const shareController = useShareLinks(vaultController.appendLog);

  const [masterKeyInput, setMasterKeyInput] = useState('');
  const [mfaInput, setMfaInput] = useState('');
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [sharingDoc, setSharingDoc] = useState<DocumentItem | null>(null);

  // Renombrado de archivo según Protocolo CobraTEK
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);

  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (vaultController.isUnlocked) {
      shareController.loadLinks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vaultController.isUnlocked]);

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = vaultController.unlockVault(masterKeyInput, mfaInput);
    if (ok) {
      setMasterKeyInput('');
      setMfaInput('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus('Cifrando y transfiriendo archivo vía AES-256...');
    const res = await vaultController.uploadLocalFileToVault(file);
    e.target.value = '';
    if (res.ok) {
      setUploadStatus('Archivo cifrado y archivado conforme al Protocolo CobraTEK.');
      window.setTimeout(() => setUploadStatus(null), 3500);
    } else {
      setUploadStatus(res.error || 'Error al subir archivo.');
    }
  };

  const startRenaming = (doc: DocumentItem) => {
    setRenamingId(doc.id);
    setRenameDraft(doc.file_name);
    setRenameError(null);
  };

  const submitRename = async (docId: string) => {
    setRenameError(null);
    const res = await vaultController.renameDocument(docId, renameDraft);
    if (res.ok) {
      setRenamingId(null);
    } else {
      setRenameError(res.error || 'Error al renombrar.');
    }
  };

  // =========================================================================
  // PANTALLA DE DESBLOQUEO ZERO-KNOWLEDGE (RNF-01, RNF-03)
  // =========================================================================
  if (!vaultController.isUnlocked) {
    return (
      <main
        className="mx-auto flex min-h-[75vh] max-w-xl items-center px-4 py-10 sm:px-6"
        aria-label="Desbloqueo de Bóveda Cifrada Zero-Knowledge"
      >
        <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Bóveda Cifrada CoParenta
              </h1>
              <p className="text-xs text-slate-500">
                Arquitectura Zero-Knowledge · Descifrado local en extremo del usuario
              </p>
            </div>
          </div>

          {/* Insignias de seguridad */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Cifrado AES-256
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
              Transporte TLS 1.3
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Autolock 30 min
            </span>
          </div>

          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor="vault-master-key"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Clave Maestra de Bóveda
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMasterKeyInput(vaultController.demoMasterKeyHint);
                    setMfaInput('482910');
                  }}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  Autocompletar demo
                </button>
              </div>
              <input
                id="vault-master-key"
                type="password"
                required
                value={masterKeyInput}
                onChange={(e) => setMasterKeyInput(e.target.value)}
                placeholder="Ingresa la Clave Maestra"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Pista para demostración:{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-800">
                  {vaultController.demoMasterKeyHint}
                </code>
              </p>
            </div>

            <div>
              <label
                htmlFor="vault-mfa-code"
                className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Código de Verificación MFA (6 dígitos)
              </label>
              <input
                id="vault-mfa-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={mfaInput}
                onChange={(e) => setMfaInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Ej. 482910"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm tracking-[0.25em] text-slate-900"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Para esta demostración, cualquier secuencia de 6 dígitos numéricos es válida.
              </p>
            </div>

            {vaultController.unlockError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{vaultController.unlockError}</span>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <Unlock className="h-4 w-4" aria-hidden="true" />
              Desbloquear Bóveda Cifrada
            </button>
          </form>
        </section>
      </main>
    );
  }

  // =========================================================================
  // PANEL PRINCIPAL DE LA BÓVEDA DESBLOQUEADA
  // =========================================================================
  const activeExternalLinks = shareController.links.filter((l) => l.is_active);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6" aria-label="Bóveda Cifrada CoParenta">
      {/* Barra de estado criptográfico y controles de sesión */}
      <section
        aria-label="Controles de seguridad de la bóveda"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            AES-256 / TLS 1.3
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Autolock: <strong className="font-mono">{vaultController.autolockFormatted}</strong>
          </span>
          {vaultController.lastSecurityMeta && (
            <span className="hidden text-[11px] font-mono text-slate-400 md:inline">
              API: {vaultController.lastSecurityMeta.requestId}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={vaultController.downloadActivityLog}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Descargar Activity Log ({vaultController.activityLog.length})
          </button>
          <button
            type="button"
            onClick={vaultController.lockVaultNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Bloquear bóveda ahora
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* SIDEBAR: ÁRBOL DE BÓVEDAS Y CARPETAS */}
        <aside aria-label="Estructura de bóvedas y carpetas" className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Bóvedas Cifradas
            </h2>

            <div className="space-y-4">
              {(Object.keys(vaultController.vaultStructure) as VaultName[]).map((vaultName) => {
                const folders = vaultController.vaultStructure[vaultName];
                const isSelectedVault = vaultController.selectedVault === vaultName;
                return (
                  <div key={vaultName}>
                    <button
                      type="button"
                      onClick={() => vaultController.selectVaultAndFolder(vaultName)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold transition ${
                        isSelectedVault
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <FolderLock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{vaultName}</span>
                    </button>

                    <ul className="mt-1.5 space-y-1 pl-4">
                      {folders.map((folder) => {
                        const isActive =
                          isSelectedVault && vaultController.selectedFolder === folder;
                        const count = vaultController.documents.filter(
                          (d) => d.vault === vaultName && d.folder === folder
                        ).length;
                        return (
                          <li key={folder}>
                            <button
                              type="button"
                              onClick={() => vaultController.selectVaultAndFolder(vaultName, folder)}
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                                isActive
                                  ? 'bg-blue-50 font-semibold text-blue-800'
                                  : 'text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <Folder className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{folder}</span>
                              </span>
                              <span className="rounded-full bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                {count}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Guía rápida Protocolo CobraTEK */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <p className="font-bold text-slate-800">Protocolo CobraTEK</p>
            <p className="mt-1 leading-relaxed">
              Todo archivo custodiado exige el prefijo cronológico{' '}
              <code className="rounded bg-white px-1 py-0.5 font-mono text-slate-900">
                AAAA-MM_
              </code>{' '}
              para trazabilidad probatoria y control de versiones.
            </p>
          </div>
        </aside>

        {/* ÁREA PRINCIPAL DE DOCUMENTOS Y ENLACES ACTIVOS */}
        <section aria-label="Documentos custodiados" className="space-y-6 lg:col-span-9">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                  {vaultController.selectedVault} / {vaultController.selectedFolder}
                </p>
                <h1 className="text-lg font-bold text-slate-900">
                  Expedientes Custodiados ({vaultController.filteredDocuments.length})
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={vaultController.loadDocuments}
                  aria-label="Sincronizar documentos"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${vaultController.isLoadingDocs ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Sincronizar
                </button>
                <input
                  ref={uploadInputRef}
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                  aria-label="Subir documento a la bóveda"
                />
                <button
                  type="button"
                  disabled={!activeActor.canManageVault}
                  onClick={() => uploadInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Subir archivo cifrado
                </button>
              </div>
            </div>

            {uploadStatus && (
              <div className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
                {uploadStatus}
              </div>
            )}

            {renameError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{renameError}</span>
              </div>
            )}

            {/* Tabla / listado de expedientes */}
            <div className="mt-4 divide-y divide-slate-100">
              {vaultController.filteredDocuments.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No hay documentos en esta carpeta todavía. Firma un documento en el Módulo 1 o
                  sube un archivo aquí.
                </p>
              ) : (
                vaultController.filteredDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <FileCheck2 className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                        {renamingId === doc.id ? (
                          <div className="flex flex-1 flex-wrap items-center gap-1.5">
                            <label htmlFor={`rename-${doc.id}`} className="sr-only">
                              Nuevo nombre de archivo
                            </label>
                            <input
                              id={`rename-${doc.id}`}
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              className="min-w-[220px] flex-1 rounded border border-blue-400 px-2 py-1 font-mono text-xs text-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() => submitRename(doc.id)}
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(null);
                                setRenameError(null);
                              }}
                              className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {doc.file_name}
                          </p>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                          {doc.status}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                          {doc.version}
                        </span>
                        <span>{doc.file_size}</span>
                        {doc.hash_sha256 && (
                          <span className="font-mono text-[10px] text-slate-400">
                            SHA-256: {doc.hash_sha256.slice(0, 14)}…
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingDoc(doc)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Ver PDF
                      </button>

                      {activeActor.canManageVault && (
                        <button
                          type="button"
                          onClick={() => startRenaming(doc)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Renombrar
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSharingDoc(doc);
                          shareController.loadLinks(doc.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Compartir
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Panel de monitoreo y revocación rápida de enlaces externos activos */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <h2 className="text-sm font-bold text-slate-900">
                  Enlaces Probatorios Externos Activos ({activeExternalLinks.length})
                </h2>
              </div>
              <span className="text-[11px] text-slate-500">
                Revocación sincronizada en vivo (&lt; 1 seg)
              </span>
            </div>

            {activeExternalLinks.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No hay enlaces externos activos en este momento. Usa el botón{' '}
                <strong>Compartir</strong> en cualquier documento para emitir un enlace con código
                de seguridad.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {activeExternalLinks.map((link) => (
                  <div
                    key={link.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-900">{link.file_name}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <KeyRound className="h-3 w-3" />
                          Código: <strong className="font-mono">{link.security_code}</strong>
                        </span>
                        <span>Expira: {link.expires_at}</span>
                        <a
                          href={shareController.buildPublicUrl(link.token)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-blue-700 underline"
                        >
                          Abrir enlace público
                        </a>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => shareController.revokeLink(link.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      Revocar / Eliminar enlace
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal visor de PDF */}
      <DocumentViewerModal document={viewingDoc} onClose={() => setViewingDoc(null)} />

      {/* Modal de compartición granular y enlaces externos */}
      <ShareDocumentModal
        document={sharingDoc}
        activeActor={activeActor}
        collaborators={vaultController.collaborators}
        links={shareController.links}
        copiedId={shareController.copiedId}
        isCreatingLink={shareController.isCreating}
        onClose={() => {
          setSharingDoc(null);
          shareController.loadLinks();
        }}
        onInviteCollaborator={vaultController.inviteCollaborator}
        onRemoveCollaborator={vaultController.removeCollaborator}
        onGenerateLink={shareController.generateLink}
        onRevokeLink={shareController.revokeLink}
        onCopy={shareController.copyToClipboard}
        buildPublicUrl={shareController.buildPublicUrl}
      />
    </main>
  );
};
