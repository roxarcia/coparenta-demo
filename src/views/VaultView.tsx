/**
 * CoParenta by CobraTEK — Vista: VaultView (Ruta `/boveda`)
 * Bóveda Cifrada Zero-Knowledge (RF-N01 a RF-N06, RNF-01 a RNF-04):
 *  - Desbloqueo con Clave Maestra (`CobraTek2026*`) y código MFA de 6 dígitos
 *  - Autolock (30 min), bloqueo manual, insignias AES-256 / TLS 1.3 y Activity Log CSV
 *  - Botón "+ Crear Nueva Bóveda" (además de CoParenta_Familia y CoParenta_Patrimonio)
 *  - Subir archivos, renombrar (validando AAAA-MM_...), previsualizar PDF,
 *    firmar documentos pendientes directamente en la bóveda y compartir
 *    tanto un documento individual como una bóveda completa.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Clock,
  Download,
  Edit2,
  Edit3,
  Eye,
  FileCheck2,
  Folder,
  FolderInput,
  FolderLock,
  FolderPlus,
  KeyRound,
  Link2,
  Lock,
  Mail,
  PenTool,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { DocumentViewerModal } from '../components/DocumentViewerModal';
import { EmailDraftContext, SendEmailModal } from '../components/SendEmailModal';
import { ShareDocumentModal, ShareTarget } from '../components/ShareDocumentModal';
import { SignatureModal } from '../components/SignatureModal';
import { useShareLinks } from '../controllers/useShareLinks';
import { useSignature } from '../controllers/useSignature';
import { useVaultStorage } from '../controllers/useVaultStorage';
import { ActorProfile, DocumentItem } from '../models/types';

interface VaultViewProps {
  activeActor: ActorProfile;
  vaultController: ReturnType<typeof useVaultStorage>;
}

export const VaultView: React.FC<VaultViewProps> = ({
  activeActor,
  vaultController,
}) => {
  const navigate = useNavigate();
  const shareController = useShareLinks(vaultController.appendLog);
  const signature = useSignature(activeActor.name, activeActor.roleTitle);

  const [masterKeyInput, setMasterKeyInput] = useState('');
  const [confirmKeyInput, setConfirmKeyInput] = useState('');
  const [mfaInput, setMfaInput] = useState('');
  const [authFieldErrors, setAuthFieldErrors] = useState<{
    key?: string;
    confirm?: string;
    mfa?: string;
  }>({});
  const [confirmResetMasterKey, setConfirmResetMasterKey] = useState(false);
  const [confirmRevokeLinkId, setConfirmRevokeLinkId] = useState<string | null>(null);
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [signingDoc, setSigningDoc] = useState<DocumentItem | null>(null);
  const [emailContext, setEmailContext] = useState<EmailDraftContext | null>(null);

  // Creación, edición y eliminación (CRUD) de bóvedas y carpetas
  const [isCreatingVaultOpen, setIsCreatingVaultOpen] = useState(false);
  const [newVaultName, setNewVaultName] = useState('');
  const [newVaultFolder, setNewVaultFolder] = useState('General');
  const [newVaultKey, setNewVaultKey] = useState('');
  const [newVaultCode, setNewVaultCode] = useState('');
  const [newVaultError, setNewVaultError] = useState<string | null>(null);
  const [newVaultKeyError, setNewVaultKeyError] = useState<string | null>(null);
  const [newVaultCodeError, setNewVaultCodeError] = useState<string | null>(null);

  // Desbloqueo individual de bóveda protegida con su propia clave y código
  const [vaultUnlockKeyInput, setVaultUnlockKeyInput] = useState('');
  const [vaultUnlockCodeInput, setVaultUnlockCodeInput] = useState('');
  const [vaultUnlockErrors, setVaultUnlockErrors] = useState<{
    key?: string;
    code?: string;
  }>({});

  const [editingVaultId, setEditingVaultId] = useState<string | null>(null);
  const [editVaultDraft, setEditVaultDraft] = useState('');
  const [editVaultError, setEditVaultError] = useState<string | null>(null);

  const [addingFolderVaultId, setAddingFolderVaultId] = useState<string | null>(null);
  const [newFolderDraft, setNewFolderDraft] = useState('');
  const [newFolderError, setNewFolderError] = useState<string | null>(null);

  const [confirmDeleteVaultId, setConfirmDeleteVaultId] = useState<string | null>(null);
  const [deleteVaultError, setDeleteVaultError] = useState<string | null>(null);

  // Renombrado, movimiento y confirmación de borrado seguro de documentos
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [movingDocId, setMovingDocId] = useState<string | null>(null);
  const [moveTargetVault, setMoveTargetVault] = useState('');
  const [moveTargetFolder, setMoveTargetFolder] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
    setAuthFieldErrors({});

    if (!vaultController.hasMasterKey) {
      const res = vaultController.setupMasterKey(
        masterKeyInput,
        confirmKeyInput,
        mfaInput
      );
      if (res.ok) {
        setMasterKeyInput('');
        setConfirmKeyInput('');
        setMfaInput('');
        setAuthFieldErrors({});
      } else {
        setAuthFieldErrors(res.errors);
      }
      return;
    }

    const res = vaultController.unlockVault(masterKeyInput, mfaInput);
    if (res.ok) {
      setMasterKeyInput('');
      setMfaInput('');
      setAuthFieldErrors({});
    } else {
      setAuthFieldErrors(res.errors);
    }
  };

  const handleCreateVaultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewVaultError(null);
    setNewVaultKeyError(null);
    setNewVaultCodeError(null);

    let hasErr = false;
    const trimmed = newVaultName.trim();
    if (!trimmed) {
      setNewVaultError('Ingresa un nombre para la nueva bóveda.');
      hasErr = true;
    } else if (trimmed.length < 3) {
      setNewVaultError('El nombre de la bóveda debe tener al menos 3 caracteres.');
      hasErr = true;
    }

    if (!newVaultKey.trim()) {
      setNewVaultKeyError('Define una clave de acceso para esta bóveda.');
      hasErr = true;
    } else if (newVaultKey.trim().length < 6) {
      setNewVaultKeyError('La clave debe tener al menos 6 caracteres.');
      hasErr = true;
    }

    if (!/^\d{6}$/.test(newVaultCode.trim())) {
      setNewVaultCodeError('Ingresa o genera un código de seguridad de 6 dígitos.');
      hasErr = true;
    }

    if (hasErr) return;

    const res = await vaultController.createNewVault({
      name: trimmed,
      folders: [newVaultFolder.trim() || 'General'],
      accessKey: newVaultKey.trim(),
      accessCode: newVaultCode.trim(),
    });
    if (res.ok) {
      setNewVaultName('');
      setNewVaultFolder('General');
      setNewVaultKey('');
      setNewVaultCode('');
      setIsCreatingVaultOpen(false);
    } else {
      setNewVaultError(res.error || 'No se pudo crear la bóveda.');
    }
  };

  const handleUnlockSpecificVaultSubmit = (e: React.FormEvent, vaultId: string) => {
    e.preventDefault();
    setVaultUnlockErrors({});
    const res = vaultController.unlockSpecificVault(
      vaultId,
      vaultUnlockKeyInput,
      vaultUnlockCodeInput
    );
    if (res.ok) {
      setVaultUnlockKeyInput('');
      setVaultUnlockCodeInput('');
      setVaultUnlockErrors({});
    } else {
      setVaultUnlockErrors(res.errors);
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

  const startMovingDoc = (doc: DocumentItem) => {
    setMovingDocId(doc.id);
    setMoveTargetVault(doc.vault);
    setMoveTargetFolder(doc.folder);
  };

  const submitMoveDoc = async (docId: string) => {
    const res = await vaultController.moveDocument(docId, moveTargetVault, moveTargetFolder);
    if (res.ok) {
      setMovingDocId(null);
      vaultController.selectVaultAndFolder(moveTargetVault, moveTargetFolder);
    }
  };

  const handleRenameVaultSubmit = async (e: React.FormEvent, vaultId: string) => {
    e.preventDefault();
    setEditVaultError(null);
    const trimmed = editVaultDraft.trim();
    if (!trimmed) {
      setEditVaultError('Ingresa un nombre para la bóveda.');
      return;
    }
    if (trimmed.length < 3) {
      setEditVaultError('Debe tener al menos 3 caracteres.');
      return;
    }
    const res = await vaultController.renameVault(vaultId, trimmed);
    if (res.ok) {
      setEditingVaultId(null);
      setEditVaultDraft('');
    } else {
      setEditVaultError(res.error || 'No se pudo renombrar la bóveda.');
    }
  };

  const handleAddFolderSubmit = async (e: React.FormEvent, vaultId: string) => {
    e.preventDefault();
    setNewFolderError(null);
    const trimmed = newFolderDraft.trim();
    if (!trimmed) {
      setNewFolderError('Ingresa el nombre de la carpeta.');
      return;
    }
    const res = await vaultController.addFolderToVault(vaultId, trimmed);
    if (res.ok) {
      setAddingFolderVaultId(null);
      setNewFolderDraft('');
    } else {
      setNewFolderError(res.error || 'No se pudo agregar la carpeta.');
    }
  };

  const handleConfirmDeleteVault = async (vaultId: string) => {
    setDeleteVaultError(null);
    const res = await vaultController.deleteVaultById(vaultId);
    if (res.ok) {
      setConfirmDeleteVaultId(null);
    } else {
      setDeleteVaultError(res.error || 'No se pudo eliminar la bóveda.');
    }
  };

  const handleOpenSignInVault = (doc: DocumentItem) => {
    setSigningDoc(doc);
    signature.openSignatureModal(activeActor.name);
  };

  const handleConfirmVaultSignature = async (
    drawnDataUrl: string | null,
    isCanvasEmpty: boolean
  ) => {
    if (!signingDoc) return;
    const payload = await signature.finalizeSignature({
      documentHtml: signingDoc.html_content || signingDoc.file_name,
      drawnDataUrl,
      isCanvasEmpty,
    });
    if (payload) {
      await vaultController.signExistingDocument(signingDoc, payload);
      setSigningDoc(null);
    }
  };

  const handleShareDocument = (doc: DocumentItem) => {
    setShareTarget({
      scope: 'document',
      document: doc,
      vaultName: doc.vault,
      displayName: doc.file_name,
    });
    shareController.loadLinks({ documentId: doc.id });
  };

  const handleShareEntireVault = (vaultName: string) => {
    setShareTarget({
      scope: 'vault',
      vaultName,
      displayName: `Bóveda completa: ${vaultName}`,
    });
    shareController.loadLinks({ vaultName });
  };

  // =========================================================================
  // PANTALLA DE DESBLOQUEO ZERO-KNOWLEDGE (RNF-01, RNF-03)
  // =========================================================================
  if (!vaultController.isUnlocked) {
    return (
      <main className="pb-14" aria-label="Desbloqueo de Bóveda Cifrada Zero-Knowledge">
        <section className="brand-banner-gradient px-5 pb-16 pt-9 text-center text-brand-white sm:px-8">
          <div className="mx-auto max-w-2xl">
            <h1 className="hero-title-shadow font-title text-3xl font-extrabold text-brand-white sm:text-4xl">
              Bóveda Cifrada CoParenta
            </h1>
            <p className="mt-2 text-base text-white/95 sm:text-lg">
              Arquitectura Zero-Knowledge · Acceso protegido con Clave Maestra y MFA
            </p>
          </div>
        </section>

        <div className="mx-auto -mt-10 max-w-xl px-5 sm:px-8">
        <section className="modular-card w-full p-6 shadow-md sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-title text-lg font-bold text-brand-pine">
                {vaultController.hasMasterKey
                  ? 'Desbloquear Bóveda Cifrada'
                  : 'Crea tu Clave Maestra Zero-Knowledge'}
              </h2>
              <p className="text-xs text-brand-steel">
                {vaultController.hasMasterKey
                  ? 'Ingresa la Clave Maestra que configuraste y tu código MFA de 6 dígitos.'
                  : 'Define tu propia Clave Maestra personal. Nadie más —ni siquiera CoParenta— podrá leer tus documentos.'}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-emerald/50 bg-brand-emerald/10 px-2.5 py-1 text-[11px] font-semibold text-brand-pine">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Cifrado AES-256
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-silver bg-brand-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700">
              Transporte TLS 1.3
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-silver bg-brand-white px-2.5 py-1 text-[11px] font-semibold text-brand-steel">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Autolock 30 min
            </span>
          </div>

          <form onSubmit={handleUnlockSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="vault-master-key"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                {vaultController.hasMasterKey
                  ? 'Clave Maestra de Bóveda *'
                  : 'Nueva Clave Maestra (mín. 6 caracteres) *'}
              </label>
              <input
                id="vault-master-key"
                type="password"
                aria-invalid={Boolean(authFieldErrors.key)}
                aria-describedby={authFieldErrors.key ? 'vault-master-key-error' : undefined}
                value={masterKeyInput}
                onChange={(e) => {
                  setMasterKeyInput(e.target.value);
                  if (authFieldErrors.key) {
                    setAuthFieldErrors((prev) => ({ ...prev, key: undefined }));
                  }
                }}
                placeholder={
                  vaultController.hasMasterKey
                    ? 'Ingresa tu Clave Maestra'
                    : 'Crea una clave segura personal'
                }
                className={`w-full rounded-xl border bg-brand-white px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none ${
                  authFieldErrors.key
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-brand-silver focus:border-brand-pine'
                }`}
              />
              {authFieldErrors.key && (
                <p
                  id="vault-master-key-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {authFieldErrors.key}
                </p>
              )}
            </div>

            {!vaultController.hasMasterKey && (
              <div>
                <label
                  htmlFor="vault-confirm-master-key"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700"
                >
                  Confirmar Clave Maestra *
                </label>
                <input
                  id="vault-confirm-master-key"
                  type="password"
                  aria-invalid={Boolean(authFieldErrors.confirm)}
                  aria-describedby={
                    authFieldErrors.confirm ? 'vault-confirm-master-key-error' : undefined
                  }
                  value={confirmKeyInput}
                  onChange={(e) => {
                    setConfirmKeyInput(e.target.value);
                    if (authFieldErrors.confirm) {
                      setAuthFieldErrors((prev) => ({ ...prev, confirm: undefined }));
                    }
                  }}
                  placeholder="Vuelve a escribir tu Clave Maestra"
                  className={`w-full rounded-xl border bg-brand-white px-3.5 py-2.5 text-sm text-neutral-900 focus:outline-none ${
                    authFieldErrors.confirm
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-brand-silver focus:border-brand-pine'
                  }`}
                />
                {authFieldErrors.confirm && (
                  <p
                    id="vault-confirm-master-key-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-rose-700"
                  >
                    {authFieldErrors.confirm}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="vault-mfa-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700"
              >
                Código de Verificación MFA (6 dígitos) *
              </label>
              <input
                id="vault-mfa-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                aria-invalid={Boolean(authFieldErrors.mfa)}
                aria-describedby={authFieldErrors.mfa ? 'vault-mfa-error' : undefined}
                value={mfaInput}
                onChange={(e) => {
                  setMfaInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (authFieldErrors.mfa) {
                    setAuthFieldErrors((prev) => ({ ...prev, mfa: undefined }));
                  }
                }}
                placeholder="000000"
                className={`w-full rounded-xl border bg-brand-white px-3.5 py-2.5 font-mono text-sm tracking-[0.25em] text-neutral-900 focus:outline-none ${
                  authFieldErrors.mfa
                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                    : 'border-brand-silver focus:border-brand-pine'
                }`}
              />
              {authFieldErrors.mfa ? (
                <p
                  id="vault-mfa-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {authFieldErrors.mfa}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-brand-steel">
                  Introduce el código temporal de 6 dígitos generado por tu autenticador.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-pine px-4 py-3 text-sm font-semibold text-brand-white transition hover:bg-brand-pine-dark"
            >
              <Unlock className="h-4 w-4" aria-hidden="true" />
              {vaultController.hasMasterKey
                ? 'Desbloquear Bóveda Cifrada'
                : 'Guardar Clave Maestra y Entrar'}
            </button>

            {vaultController.hasMasterKey && (
              <div className="border-t border-brand-silver/70 pt-3 text-center">
                {!confirmResetMasterKey ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetMasterKey(true)}
                    className="text-xs font-medium text-brand-steel underline-offset-2 hover:text-brand-pine hover:underline"
                  >
                    ¿Deseas crear o cambiar tu Clave Maestra?
                  </button>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900">
                    <p className="font-semibold">
                      ¿Seguro que deseas restablecer tu Clave Maestra actual?
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-800">
                      Podrás definir una nueva clave personal inmediatamente.
                    </p>
                    <div className="mt-2.5 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmResetMasterKey(false)}
                        className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          vaultController.resetMasterKey();
                          setMasterKeyInput('');
                          setConfirmKeyInput('');
                          setMfaInput('');
                          setAuthFieldErrors({});
                          setConfirmResetMasterKey(false);
                        }}
                        className="rounded-lg bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-brand-white hover:bg-brand-pine-dark"
                      >
                        Sí, crear nueva clave
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
        </section>
        </div>
      </main>
    );
  }

  // =========================================================================
  // PANEL PRINCIPAL DE LA BÓVEDA DESBLOQUEADA
  // =========================================================================
  const activeExternalLinks = shareController.links.filter((l) => l.is_active);

  return (
    <main className="pb-12" aria-label="Bóveda Cifrada CoParenta">
      {/* Banner superior con degradado y destello */}
      <section className="brand-banner-gradient px-5 pb-14 pt-8 text-brand-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="hero-title-shadow font-title text-3xl font-extrabold text-brand-white sm:text-4xl">
              Bóveda Cifrada
            </h1>
            <p className="mt-2 text-base text-white/95 sm:text-lg">
              Resguardo AES-256 Zero-Knowledge · Organiza bóvedas, firma expedientes y comparte
              enlaces controlados
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={vaultController.downloadActivityLog}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Activity Log ({vaultController.activityLog.length})
            </button>
            <button
              type="button"
              onClick={vaultController.lockVaultNow}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-white px-3.5 py-1.5 text-xs font-semibold text-brand-pine shadow-sm transition hover:bg-brand-tint"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Bloquear ahora
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-6 max-w-7xl px-5 sm:px-8">
      {/* Barra de estado criptográfico */}
      <section
        aria-label="Controles de seguridad de la bóveda"
        className="modular-card mb-6 flex flex-wrap items-center justify-between gap-3 p-4 shadow-md"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-emerald/50 bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-pine">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            AES-256 / TLS 1.3
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-silver bg-brand-white px-3 py-1 text-xs font-medium text-neutral-700">
            <Clock className="h-3.5 w-3.5 text-brand-pine" aria-hidden="true" />
            Autolock: <strong className="font-mono">{vaultController.autolockFormatted}</strong>
          </span>
          {vaultController.lastSecurityMeta && (
            <span className="hidden font-mono text-[11px] text-brand-steel md:inline">
              API: {vaultController.lastSecurityMeta.requestId}
            </span>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* SIDEBAR: BÓVEDAS DINÁMICAS + CREAR NUEVA BÓVEDA */}
        <aside aria-label="Estructura de bóvedas y carpetas" className="space-y-4 lg:col-span-3">
          <div className="modular-card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-title text-xs font-bold uppercase tracking-wider text-brand-pine">
                Bóvedas Cifradas
              </h2>
              {activeActor.canManageVault && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingVaultOpen((prev) => !prev);
                    setNewVaultError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-brand-emerald bg-brand-emerald/10 px-2 py-1 text-[11px] font-semibold text-brand-pine hover:bg-brand-mint/30"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Crear Nueva Bóveda
                </button>
              )}
            </div>

            {isCreatingVaultOpen && (
              <form
                onSubmit={handleCreateVaultSubmit}
                noValidate
                className="mb-4 space-y-2 rounded-xl border border-brand-emerald/50 bg-neutral-50 p-3"
              >
                <label htmlFor="vault-create-name" className="block text-[11px] font-semibold text-neutral-700">
                  Nombre de la nueva bóveda *
                </label>
                <input
                  id="vault-create-name"
                  type="text"
                  aria-invalid={Boolean(newVaultError)}
                  aria-describedby={newVaultError ? 'vault-create-name-error' : undefined}
                  value={newVaultName}
                  onChange={(e) => {
                    setNewVaultName(e.target.value);
                    if (newVaultError) setNewVaultError(null);
                  }}
                  className={`w-full rounded-lg border bg-brand-white px-2.5 py-1.5 text-xs focus:outline-none ${
                    newVaultError
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-brand-silver focus:border-brand-emerald'
                  }`}
                />
                {newVaultError && (
                  <p
                    id="vault-create-name-error"
                    role="alert"
                    className="text-[11px] font-medium text-rose-700"
                  >
                    {newVaultError}
                  </p>
                )}
                <label htmlFor="vault-create-folder" className="block text-[11px] font-semibold text-neutral-700">
                  Carpeta inicial
                </label>
                <input
                  id="vault-create-folder"
                  type="text"
                  value={newVaultFolder}
                  onChange={(e) => setNewVaultFolder(e.target.value)}
                  placeholder="General"
                  className="w-full rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs focus:border-brand-emerald focus:outline-none"
                />
                <label htmlFor="vault-create-key" className="block text-[11px] font-semibold text-neutral-700">
                  Clave de acceso (mín. 6 caracteres) *
                </label>
                <input
                  id="vault-create-key"
                  type="password"
                  aria-invalid={Boolean(newVaultKeyError)}
                  aria-describedby={newVaultKeyError ? 'vault-create-key-error' : undefined}
                  value={newVaultKey}
                  onChange={(e) => {
                    setNewVaultKey(e.target.value);
                    if (newVaultKeyError) setNewVaultKeyError(null);
                  }}
                  placeholder="Clave para compartir acceso"
                  className={`w-full rounded-lg border bg-brand-white px-2.5 py-1.5 text-xs focus:outline-none ${
                    newVaultKeyError
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-brand-silver focus:border-brand-emerald'
                  }`}
                />
                {newVaultKeyError && (
                  <p
                    id="vault-create-key-error"
                    role="alert"
                    className="text-[11px] font-medium text-rose-700"
                  >
                    {newVaultKeyError}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="vault-create-code" className="text-[11px] font-semibold text-neutral-700">
                    Código de seguridad (6 dígitos) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setNewVaultCode(String(Math.floor(100000 + Math.random() * 900000)));
                      setNewVaultCodeError(null);
                    }}
                    className="text-[10px] font-semibold text-brand-pine hover:underline"
                  >
                    Generar
                  </button>
                </div>
                <input
                  id="vault-create-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  aria-invalid={Boolean(newVaultCodeError)}
                  aria-describedby={newVaultCodeError ? 'vault-create-code-error' : undefined}
                  value={newVaultCode}
                  onChange={(e) => {
                    setNewVaultCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (newVaultCodeError) setNewVaultCodeError(null);
                  }}
                  placeholder="000000"
                  className={`w-full rounded-lg border bg-brand-white px-2.5 py-1.5 font-mono text-xs tracking-[0.2em] focus:outline-none ${
                    newVaultCodeError
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-brand-silver focus:border-brand-emerald'
                  }`}
                />
                {newVaultCodeError && (
                  <p
                    id="vault-create-code-error"
                    role="alert"
                    className="text-[11px] font-medium text-rose-700"
                  >
                    {newVaultCodeError}
                  </p>
                )}
                <div className="flex justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsCreatingVaultOpen(false)}
                    className="rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1 text-[11px] text-neutral-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-brand-white hover:bg-brand-emerald"
                  >
                    <FolderPlus className="h-3 w-3" aria-hidden="true" />
                    Crear
                  </button>
                </div>
              </form>
            )}

            {deleteVaultError && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-800"
              >
                {deleteVaultError}
              </div>
            )}

            <div className="space-y-4">
              {vaultController.vaults.map((vault) => {
                const isSelectedVault = vaultController.selectedVault === vault.name;

                return (
                  <div key={vault.id} className="space-y-1.5">
                    {editingVaultId === vault.id ? (
                      <form
                        onSubmit={(e) => handleRenameVaultSubmit(e, vault.id)}
                        noValidate
                        className="space-y-1.5 rounded-xl border border-brand-emerald/60 bg-neutral-50 p-2.5"
                      >
                        <label
                          htmlFor={`edit-vault-${vault.id}`}
                          className="block text-[11px] font-semibold text-neutral-700"
                        >
                          Renombrar bóveda *
                        </label>
                        <input
                          id={`edit-vault-${vault.id}`}
                          type="text"
                          aria-invalid={Boolean(editVaultError)}
                          value={editVaultDraft}
                          onChange={(e) => {
                            setEditVaultDraft(e.target.value);
                            if (editVaultError) setEditVaultError(null);
                          }}
                          className={`w-full rounded-lg border bg-brand-white px-2 py-1 text-xs focus:outline-none ${
                            editVaultError
                              ? 'border-rose-500 ring-2 ring-rose-500/20'
                              : 'border-brand-silver focus:border-brand-emerald'
                          }`}
                        />
                        {editVaultError && (
                          <p role="alert" className="text-[11px] font-medium text-rose-700">
                            {editVaultError}
                          </p>
                        )}
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVaultId(null);
                              setEditVaultError(null);
                            }}
                            className="rounded-lg border border-brand-silver bg-brand-white px-2 py-1 text-[11px] text-neutral-700"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-brand-white hover:bg-brand-pine-dark"
                          >
                            Guardar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            vaultController.selectVaultAndFolder(vault.name);
                            setVaultUnlockKeyInput('');
                            setVaultUnlockCodeInput('');
                            setVaultUnlockErrors({});
                          }}
                          className={`flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition ${
                            isSelectedVault
                              ? 'bg-brand-pine text-brand-white'
                              : 'text-neutral-800 hover:bg-brand-mint/20 hover:text-brand-pine'
                          }`}
                        >
                          {vaultController.isVaultAccessLocked(vault) ? (
                            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <FolderLock className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">{vault.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareEntireVault(vault.name)}
                          title={`Compartir bóveda completa ${vault.name}`}
                          aria-label={`Compartir bóveda completa ${vault.name}`}
                          className="rounded-lg border border-brand-silver bg-brand-white p-1.5 text-brand-pine hover:border-brand-emerald hover:bg-brand-mint/20"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {activeActor.canManageVault && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingVaultId(vault.id);
                                setEditVaultDraft(vault.name);
                                setEditVaultError(null);
                                setConfirmDeleteVaultId(null);
                              }}
                              title={`Renombrar bóveda ${vault.name}`}
                              aria-label={`Renombrar bóveda ${vault.name}`}
                              className="rounded-lg border border-brand-silver bg-brand-white p-1.5 text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                            >
                              <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteVaultId(vault.id);
                                setDeleteVaultError(null);
                                setEditingVaultId(null);
                              }}
                              title={`Eliminar bóveda ${vault.name}`}
                              aria-label={`Eliminar bóveda ${vault.name}`}
                              className="rounded-lg border border-brand-silver bg-brand-white p-1.5 text-neutral-700 hover:border-rose-400 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    <ul className="mt-1 space-y-1 pl-3">
                      {vault.folders.map((folder) => {
                        const isActive =
                          isSelectedVault && vaultController.selectedFolder === folder;
                        const count = vaultController.documents.filter(
                          (d) => d.vault === vault.name && d.folder === folder
                        ).length;
                        return (
                          <li key={folder}>
                            <button
                              type="button"
                              onClick={() =>
                                vaultController.selectVaultAndFolder(vault.name, folder)
                              }
                              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition ${
                                isActive
                                  ? 'bg-brand-emerald/15 font-semibold text-brand-pine'
                                  : 'text-neutral-700 hover:bg-neutral-50'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <Folder className="h-3.5 w-3.5 shrink-0 text-brand-emerald" aria-hidden="true" />
                                <span className="truncate">{folder}</span>
                              </span>
                              <span className="rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700">
                                {count}
                              </span>
                            </button>
                          </li>
                        );
                      })}

                      {activeActor.canManageVault && (
                        <li>
                          {addingFolderVaultId === vault.id ? (
                            <form
                              onSubmit={(e) => handleAddFolderSubmit(e, vault.id)}
                              noValidate
                              className="mt-1 space-y-1.5 rounded-lg border border-brand-silver bg-neutral-50 p-2"
                            >
                              <input
                                type="text"
                                aria-label="Nombre de nueva carpeta"
                                aria-invalid={Boolean(newFolderError)}
                                value={newFolderDraft}
                                onChange={(e) => {
                                  setNewFolderDraft(e.target.value);
                                  if (newFolderError) setNewFolderError(null);
                                }}
                                placeholder="Nombre de carpeta"
                                className={`w-full rounded-md border bg-brand-white px-2 py-1 text-[11px] focus:outline-none ${
                                  newFolderError
                                    ? 'border-rose-500 ring-2 ring-rose-500/20'
                                    : 'border-brand-silver focus:border-brand-emerald'
                                }`}
                              />
                              {newFolderError && (
                                <p role="alert" className="text-[10px] font-medium text-rose-700">
                                  {newFolderError}
                                </p>
                              )}
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAddingFolderVaultId(null);
                                    setNewFolderError(null);
                                  }}
                                  className="rounded border border-brand-silver bg-white px-2 py-0.5 text-[10px] text-neutral-700"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="submit"
                                  className="rounded bg-brand-pine px-2 py-0.5 text-[10px] font-semibold text-white"
                                >
                                  Agregar
                                </button>
                              </div>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAddingFolderVaultId(vault.id);
                                setNewFolderDraft('');
                                setNewFolderError(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-brand-steel hover:text-brand-pine"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                              Nueva carpeta
                            </button>
                          )}
                        </li>
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="modular-card bg-neutral-50 p-4 text-xs text-brand-steel">
            <p className="font-bold text-neutral-800">Protocolo CobraTEK</p>
            <p className="mt-1 leading-relaxed">
              Los expedientes custodiados requieren el prefijo cronológico{' '}
              <code className="rounded bg-brand-white px-1 py-0.5 font-mono text-neutral-900">
                AAAA-MM_
              </code>{' '}
              para garantizar trazabilidad probatoria.
            </p>
          </div>
        </aside>

        {/* ÁREA PRINCIPAL DE DOCUMENTOS Y ENLACES ACTIVOS */}
        <section aria-label="Documentos custodiados" className="space-y-6 lg:col-span-9">
          <div className="modular-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-silver pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-emerald">
                  {vaultController.selectedVault} / {vaultController.selectedFolder}
                </p>
                <h1 className="font-title text-lg font-bold text-neutral-900">
                  Expedientes Custodiados ({vaultController.filteredDocuments.length})
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeActor.canManageVault &&
                  (() => {
                    const currentVaultObj = vaultController.vaults.find(
                      (v) => v.name === vaultController.selectedVault
                    );
                    if (!currentVaultObj) return null;
                    const isLockedHere = vaultController.isVaultAccessLocked(currentVaultObj);
                    const hasOwnCreds = Boolean(
                      currentVaultObj.access_key || currentVaultObj.access_code
                    );
                    return (
                      <>
                        {hasOwnCreds && !isLockedHere && (
                          <button
                            type="button"
                            onClick={() => {
                              vaultController.lockSpecificVault(currentVaultObj.id);
                              setVaultUnlockKeyInput('');
                              setVaultUnlockCodeInput('');
                              setVaultUnlockErrors({});
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-brand-pine hover:text-brand-pine"
                          >
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            Bloquear bóveda
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingVaultId(currentVaultObj.id);
                            setEditVaultDraft(currentVaultObj.name);
                            setEditVaultError(null);
                            setConfirmDeleteVaultId(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-brand-pine hover:text-brand-pine"
                        >
                          <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Renombrar bóveda
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteVaultId(currentVaultObj.id);
                            setDeleteVaultError(null);
                            setEditingVaultId(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Eliminar bóveda
                        </button>
                      </>
                    );
                  })()}
                <button
                  type="button"
                  onClick={() => handleShareEntireVault(vaultController.selectedVault)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-emerald bg-brand-emerald/10 px-3 py-2 text-xs font-semibold text-brand-pine hover:bg-brand-mint/30"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Compartir Bóveda Completa
                </button>
                <button
                  type="button"
                  onClick={vaultController.loadDocuments}
                  aria-label="Sincronizar documentos"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-brand-emerald"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3.5 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Subir archivo
                </button>
              </div>
            </div>

            {uploadStatus && (
              <div className="mt-3 rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 px-3 py-2 text-xs font-medium text-brand-pine">
                {uploadStatus}
              </div>
            )}

            {renameError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{renameError}</span>
              </div>
            )}

            <div className="mt-4 divide-y divide-brand-silver">
              {(() => {
                const activeVaultObj = vaultController.vaults.find(
                  (v) => v.name === vaultController.selectedVault
                );
                if (activeVaultObj && vaultController.isVaultAccessLocked(activeVaultObj)) {
                  return (
                    <div className="mx-auto max-w-md py-8">
                      <div className="rounded-2xl border border-brand-emerald/50 bg-[#F4FAF6] p-6">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-pine text-brand-white">
                            <Lock className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div>
                            <h2 className="font-title text-sm font-bold text-brand-pine">
                              Bóveda protegida: {activeVaultObj.name}
                            </h2>
                            <p className="text-xs text-neutral-600">
                              Ingresa la Clave de acceso y el Código de 6 dígitos configurados al
                              crear esta bóveda.
                            </p>
                          </div>
                        </div>

                        <form
                          onSubmit={(e) =>
                            handleUnlockSpecificVaultSubmit(e, activeVaultObj.id)
                          }
                          noValidate
                          className="mt-5 space-y-3.5"
                        >
                          <div>
                            <label
                              htmlFor="specific-vault-key"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Clave de acceso de la bóveda *
                            </label>
                            <input
                              id="specific-vault-key"
                              type="password"
                              aria-invalid={Boolean(vaultUnlockErrors.key)}
                              aria-describedby={
                                vaultUnlockErrors.key ? 'specific-vault-key-error' : undefined
                              }
                              value={vaultUnlockKeyInput}
                              onChange={(e) => {
                                setVaultUnlockKeyInput(e.target.value);
                                if (vaultUnlockErrors.key) {
                                  setVaultUnlockErrors((p) => ({ ...p, key: undefined }));
                                }
                              }}
                              placeholder="Clave configurada por el creador"
                              className={`w-full rounded-xl border bg-brand-white px-3.5 py-2 text-sm text-neutral-900 focus:outline-none ${
                                vaultUnlockErrors.key
                                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                                  : 'border-brand-silver focus:border-brand-pine'
                              }`}
                            />
                            {vaultUnlockErrors.key && (
                              <p
                                id="specific-vault-key-error"
                                role="alert"
                                className="mt-1 text-xs font-medium text-rose-700"
                              >
                                {vaultUnlockErrors.key}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="specific-vault-code"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Código de seguridad (6 dígitos) *
                            </label>
                            <input
                              id="specific-vault-code"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              aria-invalid={Boolean(vaultUnlockErrors.code)}
                              aria-describedby={
                                vaultUnlockErrors.code ? 'specific-vault-code-error' : undefined
                              }
                              value={vaultUnlockCodeInput}
                              onChange={(e) => {
                                setVaultUnlockCodeInput(
                                  e.target.value.replace(/\D/g, '').slice(0, 6)
                                );
                                if (vaultUnlockErrors.code) {
                                  setVaultUnlockErrors((p) => ({ ...p, code: undefined }));
                                }
                              }}
                              placeholder="000000"
                              className={`w-full rounded-xl border bg-brand-white px-3.5 py-2 font-mono text-sm tracking-[0.2em] text-neutral-900 focus:outline-none ${
                                vaultUnlockErrors.code
                                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                                  : 'border-brand-silver focus:border-brand-pine'
                              }`}
                            />
                            {vaultUnlockErrors.code && (
                              <p
                                id="specific-vault-code-error"
                                role="alert"
                                className="mt-1 text-xs font-medium text-rose-700"
                              >
                                {vaultUnlockErrors.code}
                              </p>
                            )}
                          </div>

                          <button
                            type="submit"
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-pine px-4 py-2.5 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark"
                          >
                            <Unlock className="h-4 w-4" aria-hidden="true" />
                            Desbloquear esta bóveda
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                }

                if (vaultController.filteredDocuments.length === 0) {
                  return (
                    <div className="py-12 text-center">
                      <p className="text-sm font-semibold text-neutral-800">
                        Esta carpeta está vacía y lista para almacenar expedientes
                      </p>
                      <p className="mt-1 text-xs text-brand-steel">
                        Crea un documento desde el Inicio o sube un archivo cifrado directamente aquí.
                      </p>
                    </div>
                  );
                }

                return vaultController.filteredDocuments.map((doc) => {
                  const isSigned = doc.status === 'Firmado';
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:flex-wrap sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <FileCheck2
                            className="h-4 w-4 shrink-0 text-brand-emerald"
                            aria-hidden="true"
                          />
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
                                className="min-w-[220px] flex-1 rounded-lg border border-brand-emerald px-2 py-1 font-mono text-xs text-neutral-900"
                              />
                              <button
                                type="button"
                                onClick={() => submitRename(doc.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-brand-pine px-2.5 py-1 text-xs font-semibold text-brand-white hover:bg-brand-emerald"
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
                                className="rounded-lg border border-brand-silver px-2 py-1 text-xs text-neutral-700"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <p className="truncate text-sm font-semibold text-neutral-900">
                              {doc.file_name}
                            </p>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-brand-steel">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              isSigned
                                ? 'bg-brand-emerald/15 text-brand-pine'
                                : 'border border-brand-silver bg-neutral-50 text-brand-steel'
                            }`}
                          >
                            {isSigned ? 'Firmado' : 'Borrador'}
                          </span>
                          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-neutral-700">
                            {doc.version}
                          </span>
                          <span>{doc.file_size}</span>
                          {doc.hash_sha256 && (
                            <span className="font-mono text-[10px]">
                              SHA-256: {doc.hash_sha256.slice(0, 14)}...
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {!isSigned && activeActor.canSignDocuments && (
                          <button
                            type="button"
                            onClick={() => handleOpenSignInVault(doc)}
                            className="inline-flex items-center gap-1 rounded-xl bg-brand-pine px-2.5 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-emerald"
                          >
                            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                            Firmar
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setViewingDoc(doc)}
                          className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Ver
                        </button>

                        {activeActor.canEditDocuments && doc.template_type && (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/crear-documento/${doc.template_type}?edit=${doc.id}`)
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Editar
                          </button>
                        )}

                        {activeActor.canManageVault && (
                          <>
                            <button
                              type="button"
                              onClick={() => startRenaming(doc)}
                              className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                            >
                              <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Renombrar
                            </button>
                            <button
                              type="button"
                              onClick={() => startMovingDoc(doc)}
                              className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                            >
                              <FolderInput className="h-3.5 w-3.5" aria-hidden="true" />
                              Mover
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setEmailContext({
                              defaultSubject: `CoParenta: ${doc.file_name}`,
                              defaultBody: [
                                `Hola,`,
                                ``,
                                `Te comparto referencia del documento "${doc.file_name}" (${doc.status}) resguardado en la bóveda ${doc.vault} / ${doc.folder}.`,
                                doc.hash_sha256 ? `SHA-256: ${doc.hash_sha256}` : '',
                                ``,
                                `Enviado por ${activeActor.name} desde CoParenta.`,
                              ]
                                .filter(Boolean)
                                .join('\n'),
                              resourceLabel: doc.file_name,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-brand-emerald hover:text-brand-pine"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          Correo
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareDocument(doc)}
                          className="inline-flex items-center gap-1 rounded-xl border border-brand-emerald bg-brand-emerald/10 px-2.5 py-1.5 text-xs font-semibold text-brand-pine hover:bg-brand-mint/30"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Compartir
                        </button>

                        {activeActor.canManageVault &&
                          (confirmDeleteId === doc.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  await vaultController.deleteDocument(doc);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-xl bg-rose-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-xl border border-brand-silver bg-brand-white px-2 py-1.5 text-xs text-neutral-700 hover:bg-neutral-100"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(doc.id)}
                              aria-label={`Eliminar ${doc.file_name}`}
                              title="Eliminar documento"
                              className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2 py-1.5 text-xs font-medium text-neutral-700 hover:border-rose-400 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ))}
                      </div>

                      {movingDocId === doc.id && (
                        <div className="mt-2 flex w-full flex-wrap items-center gap-2 rounded-xl border border-brand-emerald/50 bg-neutral-50 px-3 py-2 text-xs">
                          <span className="font-semibold text-brand-pine">Mover a:</span>
                          <select
                            aria-label="Seleccionar bóveda destino"
                            value={moveTargetVault}
                            onChange={(e) => {
                              const nextV = e.target.value;
                              setMoveTargetVault(nextV);
                              const found = vaultController.vaults.find((v) => v.name === nextV);
                              setMoveTargetFolder(found?.folders[0] || 'General');
                            }}
                            className="rounded-lg border border-brand-silver bg-brand-white px-2 py-1 text-xs"
                          >
                            {vaultController.vaults.map((v) => (
                              <option key={v.id} value={v.name}>
                                {v.name}
                              </option>
                            ))}
                          </select>
                          <select
                            aria-label="Seleccionar carpeta destino"
                            value={moveTargetFolder}
                            onChange={(e) => setMoveTargetFolder(e.target.value)}
                            className="rounded-lg border border-brand-silver bg-brand-white px-2 py-1 text-xs"
                          >
                            {(
                              vaultController.vaults.find((v) => v.name === moveTargetVault)
                                ?.folders || ['General']
                            ).map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => submitMoveDoc(doc.id)}
                            className="rounded-lg bg-brand-pine px-2.5 py-1 font-semibold text-white hover:bg-brand-pine-dark"
                          >
                            Guardar ubicación
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovingDocId(null)}
                            className="rounded-lg border border-brand-silver bg-white px-2 py-1 text-neutral-700"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Monitoreo y revocación inmediata de enlaces activos */}
          <div className="modular-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-brand-pine" aria-hidden="true" />
                <h2 className="font-title text-sm font-bold text-neutral-900">
                  Enlaces Probatorios Externos Activos ({activeExternalLinks.length})
                </h2>
              </div>
              <span className="text-[11px] text-brand-steel">
                Revocación sincronizada al instante
              </span>
            </div>

            {activeExternalLinks.length === 0 ? (
              <p className="mt-3 text-xs text-brand-steel">
                No existen enlaces externos activos. Usa el botón Compartir en un documento o en una
                bóveda completa para generar uno.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {activeExternalLinks.map((link) => (
                  <div
                    key={link.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-silver bg-neutral-50 px-4 py-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-brand-emerald/15 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-pine">
                          {link.scope === 'vault' ? 'Bóveda completa' : 'Documento'}
                        </span>
                        <p className="font-semibold text-neutral-900">{link.file_name}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-brand-steel">
                        <span className="inline-flex items-center gap-1">
                          <KeyRound className="h-3 w-3 text-brand-pine" aria-hidden="true" />
                          Código:{' '}
                          <strong className="font-mono text-neutral-900">
                            {link.security_code}
                          </strong>
                        </span>
                        <span>Expira: {link.expires_at}</span>
                        <a
                          href={shareController.buildPublicUrl(link.token)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-brand-pine underline"
                        >
                          Abrir enlace público
                        </a>
                      </div>
                    </div>

                    {activeActor.canRevokeLinks && (
                      confirmRevokeLinkId === link.id ? (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5">
                          <span className="text-[11px] font-semibold text-rose-800">
                            ¿Revocar este enlace de forma inmediata?
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeLinkId(null)}
                            className="rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-50"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              shareController.revokeLink(link.id);
                              setConfirmRevokeLinkId(null);
                            }}
                            className="rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-800"
                          >
                            Sí, revocar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRevokeLinkId(link.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          Revocar / Eliminar enlace
                        </button>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <DocumentViewerModal document={viewingDoc} onClose={() => setViewingDoc(null)} />

      {confirmDeleteVaultId &&
        (() => {
          const targetVault = vaultController.vaults.find(
            (v) => v.id === confirmDeleteVaultId
          );
          if (!targetVault) return null;
          const docCount = vaultController.documents.filter(
            (d) => d.vault === targetVault.name
          ).length;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-sm"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-vault-modal-title"
            >
              <div className="w-full max-w-md rounded-2xl border border-brand-silver bg-brand-white p-6 shadow-xl">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                    <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="delete-vault-modal-title"
                      className="font-title text-sm font-bold text-neutral-900"
                    >
                      ¿Eliminar bóveda &ldquo;{targetVault.name}&rdquo;?
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                      {docCount > 0
                        ? `Esta acción eliminará permanentemente la bóveda junto con sus ${docCount} documento(s) y enlaces compartidos asociados.`
                        : 'Esta acción eliminará permanentemente esta bóveda cifrada y no se puede deshacer.'}
                    </p>
                  </div>
                </div>

                {deleteVaultError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                  >
                    {deleteVaultError}
                  </p>
                )}

                <div className="mt-5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteVaultId(null);
                      setDeleteVaultError(null);
                    }}
                    className="rounded-xl border border-brand-silver bg-brand-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmDeleteVault(targetVault.id)}
                    className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    Sí, eliminar bóveda
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      <SignatureModal
        isOpen={signature.isSignatureModalOpen}
        documentTitle={signingDoc?.file_name}
        actors={signature.actors}
        selectedSignerId={signature.selectedSignerId}
        signatureMode={signature.signatureMode}
        typedName={signature.typedName}
        error={signature.signatureError}
        isFinalizing={signature.isFinalizing}
        onSelectSigner={signature.selectSignerById}
        onChangeMode={signature.setSignatureMode}
        onChangeTypedName={signature.setTypedName}
        onClose={() => {
          signature.closeSignatureModal();
          setSigningDoc(null);
        }}
        onConfirm={handleConfirmVaultSignature}
      />

      <ShareDocumentModal
        target={shareTarget}
        activeActor={activeActor}
        collaborators={vaultController.collaborators}
        links={shareController.links}
        copiedId={shareController.copiedId}
        isCreatingLink={shareController.isCreating}
        onClose={() => {
          setShareTarget(null);
          shareController.loadLinks();
        }}
        onInviteCollaborator={vaultController.inviteCollaborator}
        onRemoveCollaborator={vaultController.removeCollaborator}
        onGenerateLink={(params) => {
          const matchingVault =
            params.scope === 'vault'
              ? vaultController.vaults.find((v) => v.name === params.vaultName)
              : null;
          return shareController.generateLink({
            ...params,
            customSecurityCode: matchingVault?.access_code || undefined,
          });
        }}
        onRevokeLink={shareController.revokeLink}
        onCopy={shareController.copyToClipboard}
        buildPublicUrl={shareController.buildPublicUrl}
        onSendLinkByEmail={(link, publicUrl) =>
          setEmailContext({
            defaultSubject: `Enlace verificado CoParenta: ${link.file_name}`,
            defaultBody: [
              `Hola,`,
              ``,
              `${activeActor.name} te ha compartido acceso seguro a "${link.file_name}" desde CoParenta.`,
              ``,
              `Enlace de verificación: ${publicUrl}`,
              `Código de seguridad (6 caracteres): ${link.security_code}`,
              `Vigencia hasta: ${link.expires_at}`,
            ].join('\n'),
            resourceLabel: link.file_name,
          })
        }
      />

      <SendEmailModal
        context={emailContext}
        senderName={activeActor.name}
        onClose={() => setEmailContext(null)}
        onEmailSent={(info) =>
          vaultController.appendLog('EMAIL_SENT', `${info.to} (${info.resourceLabel})`, 'OK')
        }
      />
      </div>
    </main>
  );
};
