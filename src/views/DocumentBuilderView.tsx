/**
 * CoParenta by CobraTEK — Vista: DocumentBuilderView (Ruta `/crear-documento/:tipo`)
 * Constructor interactivo para:
 *  - Manutención Infantil (`/crear-documento/manutencion`)
 *  - Permiso de Viaje (`/crear-documento/permiso-viaje`)
 *  - Distribución de Bienes (`/crear-documento/distribucion-bienes`)
 *
 * Características:
 *  - Campos 100% vacíos al iniciar (con placeholders orientativos)
 *  - Espacios subrayados [____________] en la vista previa que se actualizan en vivo
 *  - Interruptor Toggle para mostrar u ocultar la vista previa lateral
 *  - Botón "Ayúdame a responder" (icono Sparkles, cero emojis)
 *  - Editor avanzado (RF-R05), descarga .pdf real (RNF-06), Firma Electrónica (RF-R09)
 *  - Modal "Guardar en Bóveda" (bóveda existente o crear nueva bóveda en ese momento)
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  CheckCircle2,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderLock,
  Italic,
  List,
  Mail,
  PenTool,
  ShieldCheck,
  Sparkles,
  Underline,
} from 'lucide-react';
import { AiFieldHelperModal } from '../components/AiFieldHelperModal';
import { ConfirmLeaveModal } from '../components/ConfirmLeaveModal';
import { SaveToVaultModal } from '../components/SaveToVaultModal';
import { EmailDraftContext, SendEmailModal } from '../components/SendEmailModal';
import { SignatureModal } from '../components/SignatureModal';
import { useDocumentEditor } from '../controllers/useDocumentEditor';
import { useLegalAssistant } from '../controllers/useLegalAssistant';
import { useSignature } from '../controllers/useSignature';
import { useVaultStorage } from '../controllers/useVaultStorage';
import { ActorProfile, LegalTemplateType } from '../models/types';

interface DocumentBuilderViewProps {
  activeActor: ActorProfile;
  vaultController: ReturnType<typeof useVaultStorage>;
  onDirtyChange?: (isDirty: boolean) => void;
}

function parseTemplateType(raw?: string): LegalTemplateType {
  if (raw === 'permiso-viaje') return 'permiso-viaje';
  if (raw === 'distribucion-bienes') return 'distribucion-bienes';
  return 'manutencion';
}

export const DocumentBuilderView: React.FC<DocumentBuilderViewProps> = ({
  activeActor,
  vaultController,
  onDirtyChange,
}) => {
  const { tipo } = useParams<{ tipo: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const templateType = parseTemplateType(tipo);
  const editDocId = searchParams.get('docId');

  const existingDocument = useMemo(
    () =>
      editDocId
        ? vaultController.documents.find((d) => d.id === editDocId) || null
        : null,
    [editDocId, vaultController.documents]
  );

  const editor = useDocumentEditor(templateType, existingDocument);
  const assistant = useLegalAssistant('crear');
  const signature = useSignature(activeActor.name, activeActor.roleTitle);

  const richEditorRef = useRef<HTMLDivElement | null>(null);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isSavingVault, setIsSavingVault] = useState(false);
  const [saveReceipt, setSaveReceipt] = useState<{
    vault: string;
    folder: string;
    fileName: string;
    requestId: string;
  } | null>(null);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);
  const [pendingLocalPath, setPendingLocalPath] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');
  const [emailContext, setEmailContext] = useState<EmailDraftContext | null>(null);

  // Detectar si el usuario ha escrito avances sin guardar
  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        type: editor.activeTemplateType,
        data: editor.activeFormData,
        signed: Boolean(editor.currentSignature),
      }),
    [editor.activeTemplateType, editor.activeFormData, editor.currentSignature]
  );

  const hasAnyFilledField = useMemo(() => {
    return Object.entries(editor.activeFormData).some(([key, val]) => {
      if (key === 'includeMedicalAuth') return false;
      return typeof val === 'string' && val.trim().length > 0;
    });
  }, [editor.activeFormData]);

  const isDirty = hasAnyFilledField && currentSnapshot !== savedSnapshot;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    return () => onDirtyChange?.(false);
  }, [onDirtyChange]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Validaciones de coherencia en vivo
  const inlineValidationWarning = useMemo(() => {
    if (editor.activeTemplateType === 'permiso-viaje') {
      const { departureDate, returnDate } = editor.travelAuthForm;
      if (departureDate && returnDate && returnDate < departureDate) {
        return 'La fecha de regreso no puede ser anterior a la fecha de salida.';
      }
    }
    if (editor.activeTemplateType === 'distribucion-bienes') {
      const pct = editor.assetDistributionForm.partyASharePercent.trim();
      if (pct !== '') {
        const n = Number(pct);
        if (Number.isNaN(n) || n < 0 || n > 100) {
          return 'El porcentaje de la Parte A debe estar entre 0% y 100%.';
        }
      }
    }
    return null;
  }, [editor.activeTemplateType, editor.travelAuthForm, editor.assetDistributionForm]);

  const validateBeforeAction = (): boolean => {
    if (inlineValidationWarning) {
      setFormValidationError(inlineValidationWarning);
      return false;
    }
    if (!hasAnyFilledField) {
      setFormValidationError(
        'Completa al menos un campo del cuestionario antes de formalizar o guardar el documento.'
      );
      return false;
    }
    setFormValidationError(null);
    return true;
  };

  const requestLocalNavigation = (targetPath: string) => {
    if (isDirty) {
      setPendingLocalPath(targetPath);
    } else {
      navigate(targetPath);
    }
  };

  useEffect(() => {
    if (editor.isAdvancedEditorOpen && richEditorRef.current) {
      richEditorRef.current.innerHTML = editor.baseDocumentHtml;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.isAdvancedEditorOpen, editor.activeTemplateType]);

  useEffect(() => {
    setSaveReceipt(null);
    setFormValidationError(null);
    setSavedSnapshot('');
  }, [templateType, editDocId]);

  const handleFormatCommand = (command: string) => {
    document.execCommand(command, false);
    if (richEditorRef.current) {
      editor.setCustomHtml(richEditorRef.current.innerHTML);
    }
  };

  const handleConfirmSignature = async (
    drawnDataUrl: string | null,
    isCanvasEmpty: boolean
  ) => {
    const payload = await signature.finalizeSignature({
      documentHtml: editor.baseDocumentHtml,
      drawnDataUrl,
      isCanvasEmpty,
    });
    if (payload) {
      editor.attachSignatureToCurrent(payload);
    }
  };

  const handleSaveToExistingVault = async (params: {
    vault: string;
    folder: string;
    fileName: string;
  }) => {
    setIsSavingVault(true);
    try {
      const res = await vaultController.saveDocumentToVault({
        existingId: editor.editingDocumentId,
        vault: params.vault,
        folder: params.folder,
        fileName: params.fileName,
        status: editor.currentSignature ? 'Firmado' : 'Borrador',
        templateType: editor.activeTemplateType,
        formData: editor.activeFormData,
        htmlContent: editor.finalDocumentHtml,
        signatureData: editor.currentSignature
          ? `${editor.currentSignature.signerName} (${editor.currentSignature.signedAtUtc})`
          : null,
        hashSha256: editor.currentSignature?.hashSha256 || null,
      });

      if (res.ok && res.data) {
        editor.setEditingDocumentId(res.data.id);
        setSavedSnapshot(currentSnapshot);
        setSaveReceipt({
          vault: params.vault,
          folder: params.folder,
          fileName: params.fileName,
          requestId: res.securityMeta.requestId,
        });
        setIsSaveModalOpen(false);
      }
    } finally {
      setIsSavingVault(false);
    }
  };

  const handleCreateVaultAndSave = async (params: {
    newVaultName: string;
    newFolderName: string;
    fileName: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    setIsSavingVault(true);
    try {
      const vaultRes = await vaultController.createNewVault({
        name: params.newVaultName,
        folders: [params.newFolderName],
      });
      if (!vaultRes.ok || !vaultRes.data) {
        return { ok: false, error: vaultRes.error || 'No se pudo crear la bóveda.' };
      }

      const saveRes = await vaultController.saveDocumentToVault({
        existingId: editor.editingDocumentId,
        vault: vaultRes.data.name,
        folder: params.newFolderName,
        fileName: params.fileName,
        status: editor.currentSignature ? 'Firmado' : 'Borrador',
        templateType: editor.activeTemplateType,
        formData: editor.activeFormData,
        htmlContent: editor.finalDocumentHtml,
        signatureData: editor.currentSignature
          ? `${editor.currentSignature.signerName} (${editor.currentSignature.signedAtUtc})`
          : null,
        hashSha256: editor.currentSignature?.hashSha256 || null,
      });

      if (saveRes.ok && saveRes.data) {
        editor.setEditingDocumentId(saveRes.data.id);
        setSavedSnapshot(currentSnapshot);
        setSaveReceipt({
          vault: vaultRes.data.name,
          folder: params.newFolderName,
          fileName: params.fileName,
          requestId: saveRes.securityMeta.requestId,
        });
        setIsSaveModalOpen(false);
        return { ok: true };
      }
      return { ok: false, error: saveRes.error || 'No se pudo guardar el documento.' };
    } finally {
      setIsSavingVault(false);
    }
  };

  const handleApplyHelperClause = () => {
    const clause = assistant.composeHelperClause();
    if (editor.activeTemplateType === 'manutencion') {
      editor.setChildSupportForm((prev) => ({
        ...prev,
        additionalAgreements: clause,
      }));
    } else if (editor.activeTemplateType === 'permiso-viaje') {
      editor.setTravelAuthForm((prev) => ({
        ...prev,
        medicalNotes: clause,
      }));
    } else {
      editor.setAssetDistributionForm((prev) => ({
        ...prev,
        adjudicationDescription: clause,
      }));
    }
    assistant.closeFieldHelper();
  };

  return (
    <main className="pb-12" aria-label="Constructor de documentos legales">
      {/* Banner superior con degradado y destello consistente */}
      <section className="brand-banner-gradient px-5 pb-12 pt-7 text-brand-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <button
              type="button"
              onClick={() => requestLocalNavigation('/')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-brand-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Volver al Inicio
            </button>
            <h1 className="hero-title-shadow mt-1.5 font-title text-2xl font-bold text-brand-white sm:text-3xl">
              {editor.activeTemplate.title}
            </h1>
            <p className="mt-1 text-sm text-white/90">
              {editor.activeTemplate.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Selector rápido entre los 3 documentos */}
            <div className="flex flex-wrap gap-1 rounded-xl border border-white/25 bg-white/10 p-1 backdrop-blur-sm">
              {editor.templates.map((tpl) => {
                const isActive = tpl.type === editor.activeTemplateType;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      if (!isActive) requestLocalNavigation(`/crear-documento/${tpl.type}`);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-brand-white text-brand-pine shadow-sm'
                        : 'text-white/90 hover:bg-white/15 hover:text-brand-white'
                    }`}
                  >
                    {tpl.shortTitle}
                  </button>
                );
              })}
            </div>

            {/* TOGGLE COMPACTO CON PEQUEÑAS FLECHAS */}
            <button
              type="button"
              role="switch"
              aria-checked={editor.showPreview}
              aria-label={
                editor.showPreview
                  ? 'Ocultar vista previa del documento'
                  : 'Mostrar vista previa del documento'
              }
              title={
                editor.showPreview ? 'Ocultar vista previa' : 'Mostrar vista previa'
              }
              onClick={editor.togglePreview}
              className="inline-flex items-center gap-1 rounded-xl border border-white/30 bg-brand-white px-3 py-2 text-xs font-semibold text-brand-pine shadow-sm transition hover:bg-brand-tint"
            >
              {editor.showPreview ? (
                <ChevronsRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Vista previa</span>
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-6 max-w-7xl px-5 sm:px-8">

      {(formValidationError || inlineValidationWarning) && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formValidationError || inlineValidationWarning}</span>
        </div>
      )}

      {!activeActor.canEditDocuments && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-xl border border-brand-silver bg-neutral-50 px-4 py-3 text-xs text-neutral-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-brand-pine" aria-hidden="true" />
          <span>
            Navegas en modo lectura como <strong>{activeActor.name}</strong>. Cambia a Propietario
            o Editora para guardar o firmar.
          </span>
        </div>
      )}

      {/* Recibo de guardado en bóveda */}
      {saveReceipt && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-emerald bg-brand-emerald/10 px-4 py-3 text-xs"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-pine" aria-hidden="true" />
            <div>
              <p className="font-bold text-brand-pine">
                Documento guardado en {saveReceipt.vault} / {saveReceipt.folder}
              </p>
              <p className="font-mono text-[11px] text-neutral-700">
                {saveReceipt.fileName} · Ref API: {saveReceipt.requestId}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 font-semibold text-neutral-800 hover:border-brand-emerald"
            >
              Ver en Mis Documentos
            </Link>
            <Link
              to="/boveda"
              className="rounded-xl bg-brand-pine px-3 py-1.5 font-semibold text-brand-white hover:bg-brand-emerald"
            >
              Abrir Bóveda
            </Link>
          </div>
        </div>
      )}

      {/* Barra transversal de acciones del documento */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-silver bg-brand-white p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!activeActor.canEditDocuments}
            onClick={editor.toggleAdvancedEditor}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              editor.isAdvancedEditorOpen
                ? 'border-brand-pine bg-brand-pine text-brand-white'
                : 'border-brand-silver bg-brand-white text-neutral-800 hover:border-brand-emerald hover:text-brand-pine'
            }`}
          >
            {editor.isAdvancedEditorOpen ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Volver a vista previa
              </>
            ) : (
              <>
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Abrir editor avanzado
              </>
            )}
          </button>

          <button
            type="button"
            disabled={editor.isExportingPdf}
            onClick={editor.exportPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-800 hover:border-brand-emerald hover:text-brand-pine disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {editor.isExportingPdf ? 'Generando PDF...' : 'Descargar .PDF'}
          </button>

          <button
            type="button"
            onClick={editor.exportDocx}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-800 hover:border-brand-emerald hover:text-brand-pine"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            .DOCX
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!validateBeforeAction()) return;
              setEmailContext({
                defaultSubject: `CoParenta: ${editor.activeTemplate.title}`,
                defaultBody: [
                  `Hola,`,
                  ``,
                  `Te comparto el avance del documento "${editor.activeTemplate.title}" (${editor.suggestedFileName}) preparado en CoParenta.`,
                  editor.currentSignature
                    ? `Estado: Firmado electrónicamente por ${editor.currentSignature.signerName} (SHA-256: ${editor.currentSignature.hashSha256}).`
                    : `Estado: Borrador en revisión.`,
                  ``,
                  `Enviado por ${activeActor.name}.`,
                ].join('\n'),
                resourceLabel: editor.suggestedFileName,
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs font-semibold text-neutral-800 hover:border-brand-emerald hover:text-brand-pine"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Enviar correo
          </button>

          <button
            type="button"
            disabled={!activeActor.canSignDocuments}
            onClick={() => {
              if (!validateBeforeAction()) return;
              signature.openSignatureModal(activeActor.name);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-pine bg-brand-white px-3.5 py-2 text-xs font-semibold text-brand-pine transition hover:bg-brand-mint/20 disabled:opacity-50"
          >
            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
            {editor.currentSignature ? 'Firmado (Actualizar firma)' : 'Formalizar y Firmar'}
          </button>

          <button
            type="button"
            disabled={!activeActor.canManageVault}
            onClick={() => {
              if (!validateBeforeAction()) return;
              setIsSaveModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-50"
          >
            <FolderLock className="h-3.5 w-3.5" aria-hidden="true" />
            Guardar en Bóveda
          </button>
        </div>
      </div>

      {/* DISTRIBUCIÓN ADAPTATIVA SEGÚN EL TOGGLE DE VISTA PREVIA */}
      <div
        className={
          editor.showPreview
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-12'
            : 'mx-auto max-w-3xl'
        }
      >
        {/* FORMULARIO DEL DOCUMENTO */}
        <section
          aria-label="Cuestionario del documento"
          className={editor.showPreview ? 'space-y-5 lg:col-span-5' : 'space-y-5'}
        >
          {/* ========================================================== */}
          {/* 1. MANUTENCIÓN INFANTIL                                    */}
          {/* ========================================================== */}
          {editor.activeTemplateType === 'manutencion' && (
            <div className="modular-card space-y-4 p-5">
              <div className="border-b border-brand-silver pb-3">
                <h2 className="font-title text-sm font-bold text-brand-pine">
                  Datos Económicos y Familiares
                </h2>
                <p className="text-xs text-brand-steel">
                  Completa los campos para recalcular la proporción mensual en vivo.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cs-custodial-name" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Progenitor Custodio
                  </label>
                  <input
                    id="cs-custodial-name"
                    type="text"
                    value={editor.childSupportForm.custodialParentName}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({
                        ...p,
                        custodialParentName: e.target.value,
                      }))
                    }
                    placeholder="Ej. Carlos Mendoza"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-custodial-income" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Ingreso Custodio (USD/mes)
                  </label>
                  <input
                    id="cs-custodial-income"
                    type="number"
                    min={0}
                    value={editor.childSupportForm.custodialParentIncome}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({
                        ...p,
                        custodialParentIncome: e.target.value,
                      }))
                    }
                    placeholder="Ej. 3200"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-obligated-name" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Progenitor Obligado
                  </label>
                  <input
                    id="cs-obligated-name"
                    type="text"
                    value={editor.childSupportForm.obligatedParentName}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({
                        ...p,
                        obligatedParentName: e.target.value,
                      }))
                    }
                    placeholder="Ej. Valeria Rivas"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-obligated-income" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Ingreso Obligado (USD/mes)
                  </label>
                  <input
                    id="cs-obligated-income"
                    type="number"
                    min={0}
                    value={editor.childSupportForm.obligatedParentIncome}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({
                        ...p,
                        obligatedParentIncome: e.target.value,
                      }))
                    }
                    placeholder="Ej. 2100"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-minor-name" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Nombre completo del menor
                  </label>
                  <input
                    id="cs-minor-name"
                    type="text"
                    value={editor.childSupportForm.minorName}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({ ...p, minorName: e.target.value }))
                    }
                    placeholder="Ej. Luis Mateo Mendoza Rivas"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-minor-age" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Edad del menor
                  </label>
                  <input
                    id="cs-minor-age"
                    type="number"
                    min={0}
                    max={25}
                    value={editor.childSupportForm.minorAge}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({ ...p, minorAge: e.target.value }))
                    }
                    placeholder="Ej. 8"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-school" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Colegio / Escolaridad (USD)
                  </label>
                  <input
                    id="cs-school"
                    type="number"
                    min={0}
                    value={editor.childSupportForm.schoolExpense}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({ ...p, schoolExpense: e.target.value }))
                    }
                    placeholder="Ej. 450"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-health" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Seguro médico infantil (USD)
                  </label>
                  <input
                    id="cs-health"
                    type="number"
                    min={0}
                    value={editor.childSupportForm.healthInsuranceExpense}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({
                        ...p,
                        healthInsuranceExpense: e.target.value,
                      }))
                    }
                    placeholder="Ej. 120"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-jurisdiction" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Jurisdicción / Ciudad
                  </label>
                  <input
                    id="cs-jurisdiction"
                    type="text"
                    value={editor.childSupportForm.jurisdiction}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({ ...p, jurisdiction: e.target.value }))
                    }
                    placeholder="Ej. Jurisdicción Familiar Metropolitana"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="cs-day" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Día límite de pago mensual
                  </label>
                  <input
                    id="cs-day"
                    type="number"
                    min={1}
                    max={28}
                    value={editor.childSupportForm.paymentDayOfMonth}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({
                        ...p,
                        paymentDayOfMonth: e.target.value,
                      }))
                    }
                    placeholder="Ej. 5"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="cs-method" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Método de pago acordado
                  </label>
                  <input
                    id="cs-method"
                    type="text"
                    value={editor.childSupportForm.paymentMethod}
                    onChange={(e) =>
                      editor.setChildSupportForm((p) => ({ ...p, paymentMethod: e.target.value }))
                    }
                    placeholder="Ej. Transferencia bancaria verificable a cuenta designada"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
              </div>

              {/* Resumen de cálculo en vivo */}
              <div className="rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 p-3.5 text-xs">
                <p className="font-bold text-brand-pine">Cálculo Proporcional en Tiempo Real</p>
                {editor.childSupportCalc.hasIncomeData ? (
                  <div className="mt-2 grid grid-cols-2 gap-2 text-neutral-800">
                    <div>
                      <span className="text-brand-steel">Presupuesto total:</span>{' '}
                      <strong>${editor.childSupportCalc.totalMonthlyNeed.toFixed(2)} USD</strong>
                    </div>
                    <div>
                      <span className="text-brand-steel">Cuota Obligado:</span>{' '}
                      <strong className="text-brand-pine">
                        ${editor.childSupportCalc.obligatedMonthlyQuota.toFixed(2)} USD/mes (
                        {editor.childSupportCalc.obligatedSharePercent.toFixed(2)}%)
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-brand-steel">
                    Ingresa los ingresos mensuales para visualizar la cuota proporcional.
                  </p>
                )}
              </div>

              {/* Campo descriptivo con botón Ayúdame a responder */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="cs-additional"
                    className="text-xs font-semibold text-neutral-700"
                  >
                    Acuerdos complementarios y revisión anual
                  </label>
                  <button
                    type="button"
                    onClick={() => assistant.openFieldHelper('manutencion')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-brand-white transition hover:bg-brand-emerald"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Ayúdame a responder
                  </button>
                </div>
                <textarea
                  id="cs-additional"
                  rows={4}
                  value={editor.childSupportForm.additionalAgreements}
                  onChange={(e) =>
                    editor.setChildSupportForm((p) => ({
                      ...p,
                      additionalAgreements: e.target.value,
                    }))
                  }
                  placeholder="Describe reglas de gastos extraordinarios, comprobantes de pago y revisión anual..."
                  className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs placeholder:text-brand-steel focus:border-brand-emerald"
                />
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 2. PERMISO DE VIAJE                                        */}
          {/* ========================================================== */}
          {editor.activeTemplateType === 'permiso-viaje' && (
            <div className="modular-card space-y-4 p-5">
              <div className="border-b border-brand-silver pb-3">
                <h2 className="font-title text-sm font-bold text-brand-pine">
                  Itinerario y Responsable de Viaje
                </h2>
                <p className="text-xs text-brand-steel">
                  Todos los campos inician vacíos y actualizan la autorización en tiempo real.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ta-minor" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Nombre completo del menor
                  </label>
                  <input
                    id="ta-minor"
                    type="text"
                    value={editor.travelAuthForm.minorName}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, minorName: e.target.value }))
                    }
                    placeholder="Ej. Luis Mateo Mendoza Rivas"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-minor-doc" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Pasaporte / ID del menor
                  </label>
                  <input
                    id="ta-minor-doc"
                    type="text"
                    value={editor.travelAuthForm.minorDocumentId}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, minorDocumentId: e.target.value }))
                    }
                    placeholder="Ej. PAS-904821"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-auth-parent" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Progenitor autorizante
                  </label>
                  <input
                    id="ta-auth-parent"
                    type="text"
                    value={editor.travelAuthForm.authorizingParentName}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({
                        ...p,
                        authorizingParentName: e.target.value,
                      }))
                    }
                    placeholder="Ej. Valeria Rivas"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-companion" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Acompañante responsable
                  </label>
                  <input
                    id="ta-companion"
                    type="text"
                    value={editor.travelAuthForm.travelingCompanionName}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({
                        ...p,
                        travelingCompanionName: e.target.value,
                      }))
                    }
                    placeholder="Ej. Carlos Mendoza"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-relation" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Vínculo con el menor
                  </label>
                  <input
                    id="ta-relation"
                    type="text"
                    value={editor.travelAuthForm.companionRelation}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({
                        ...p,
                        companionRelation: e.target.value,
                      }))
                    }
                    placeholder="Ej. Padre / Progenitor Custodio"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-companion-doc" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Documento del acompañante
                  </label>
                  <input
                    id="ta-companion-doc"
                    type="text"
                    value={editor.travelAuthForm.companionDocumentId}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({
                        ...p,
                        companionDocumentId: e.target.value,
                      }))
                    }
                    placeholder="Ej. ID-441092"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-dest" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Destino (Ciudad y País)
                  </label>
                  <input
                    id="ta-dest"
                    type="text"
                    value={editor.travelAuthForm.destinationCountryCity}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({
                        ...p,
                        destinationCountryCity: e.target.value,
                      }))
                    }
                    placeholder="Ej. San José, Costa Rica"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-dep" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Fecha de salida
                  </label>
                  <input
                    id="ta-dep"
                    type="date"
                    value={editor.travelAuthForm.departureDate}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, departureDate: e.target.value }))
                    }
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-ret" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Fecha de regreso
                  </label>
                  <input
                    id="ta-ret"
                    type="date"
                    value={editor.travelAuthForm.returnDate}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, returnDate: e.target.value }))
                    }
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-transport" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Aerolínea o transporte
                  </label>
                  <input
                    id="ta-transport"
                    type="text"
                    value={editor.travelAuthForm.airlineOrTransport}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({
                        ...p,
                        airlineOrTransport: e.target.value,
                      }))
                    }
                    placeholder="Ej. Vuelo comercial #412"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ta-phone" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Teléfono de emergencia 24/7
                  </label>
                  <input
                    id="ta-phone"
                    type="text"
                    value={editor.travelAuthForm.emergencyPhone}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, emergencyPhone: e.target.value }))
                    }
                    placeholder="Ej. +1 (555) 234-8910"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ta-lodging" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Dirección de hospedaje
                  </label>
                  <input
                    id="ta-lodging"
                    type="text"
                    value={editor.travelAuthForm.lodgingAddress}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, lodgingAddress: e.target.value }))
                    }
                    placeholder="Ej. Hotel Parque Sabana, Suite 402"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-brand-silver bg-neutral-50 p-3.5">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-neutral-800">
                  <input
                    type="checkbox"
                    checked={editor.travelAuthForm.includeMedicalAuth}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({
                        ...p,
                        includeMedicalAuth: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-brand-silver text-brand-pine"
                  />
                  Incluir cláusula de Autorización Médica Temporal de Urgencia
                </label>

                {editor.travelAuthForm.includeMedicalAuth && (
                  <div className="mt-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label htmlFor="ta-med-notes" className="text-xs font-medium text-neutral-700">
                        Condiciones médicas y comunicación durante el viaje
                      </label>
                      <button
                        type="button"
                        onClick={() => assistant.openFieldHelper('permiso-viaje')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-brand-white transition hover:bg-brand-emerald"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Ayúdame a responder
                      </button>
                    </div>
                    <textarea
                      id="ta-med-notes"
                      rows={3}
                      value={editor.travelAuthForm.medicalNotes}
                      onChange={(e) =>
                        editor.setTravelAuthForm((p) => ({ ...p, medicalNotes: e.target.value }))
                      }
                      placeholder="Indica póliza médica, alergias y pautas de contacto diario..."
                      className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs placeholder:text-brand-steel focus:border-brand-emerald"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 3. DISTRIBUCIÓN DE BIENES (ACTIVOS, PASIVOS, NETO)         */}
          {/* ========================================================== */}
          {editor.activeTemplateType === 'distribucion-bienes' && (
            <div className="modular-card space-y-4 p-5">
              <div className="border-b border-brand-silver pb-3">
                <h2 className="font-title text-sm font-bold text-brand-pine">
                  Balance Patrimonial y Adjudicación
                </h2>
                <p className="text-xs text-brand-steel">
                  Calcula activos, pasivos, patrimonio neto común y cuotas en tiempo real.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ad-party-a" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Parte A (Otorgante 1)
                  </label>
                  <input
                    id="ad-party-a"
                    type="text"
                    value={editor.assetDistributionForm.partyAName}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        partyAName: e.target.value,
                      }))
                    }
                    placeholder="Ej. Carlos Mendoza"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-party-b" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Parte B (Otorgante 2)
                  </label>
                  <input
                    id="ad-party-b"
                    type="text"
                    value={editor.assetDistributionForm.partyBName}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        partyBName: e.target.value,
                      }))
                    }
                    placeholder="Ej. Valeria Rivas"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-jurisdiction" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Jurisdicción
                  </label>
                  <input
                    id="ad-jurisdiction"
                    type="text"
                    value={editor.assetDistributionForm.jurisdiction}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        jurisdiction: e.target.value,
                      }))
                    }
                    placeholder="Ej. Jurisdicción Civil y Familiar"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-date" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Fecha de vigencia
                  </label>
                  <input
                    id="ad-date"
                    type="date"
                    value={editor.assetDistributionForm.effectiveDate}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        effectiveDate: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-real-estate" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Inmuebles / Vivienda (USD)
                  </label>
                  <input
                    id="ad-real-estate"
                    type="number"
                    min={0}
                    value={editor.assetDistributionForm.realEstateValue}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        realEstateValue: e.target.value,
                      }))
                    }
                    placeholder="Ej. 180000"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-financial" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Cuentas y ahorros (USD)
                  </label>
                  <input
                    id="ad-financial"
                    type="number"
                    min={0}
                    value={editor.assetDistributionForm.financialAssetsValue}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        financialAssetsValue: e.target.value,
                      }))
                    }
                    placeholder="Ej. 24000"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-vehicles" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Vehículos y muebles (USD)
                  </label>
                  <input
                    id="ad-vehicles"
                    type="number"
                    min={0}
                    value={editor.assetDistributionForm.vehiclesAndMovablesValue}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        vehiclesAndMovablesValue: e.target.value,
                      }))
                    }
                    placeholder="Ej. 18500"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-mortgage" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Hipoteca vigente (USD)
                  </label>
                  <input
                    id="ad-mortgage"
                    type="number"
                    min={0}
                    value={editor.assetDistributionForm.mortgageDebtValue}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        mortgageDebtValue: e.target.value,
                      }))
                    }
                    placeholder="Ej. 62000"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-debts" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Otros pasivos comunes (USD)
                  </label>
                  <input
                    id="ad-debts"
                    type="number"
                    min={0}
                    value={editor.assetDistributionForm.otherDebtsValue}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        otherDebtsValue: e.target.value,
                      }))
                    }
                    placeholder="Ej. 4500"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div>
                  <label htmlFor="ad-share-a" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Porcentaje Parte A (%)
                  </label>
                  <input
                    id="ad-share-a"
                    type="number"
                    min={0}
                    max={100}
                    value={editor.assetDistributionForm.partyASharePercent}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        partyASharePercent: e.target.value,
                      }))
                    }
                    placeholder="Ej. 50"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ad-other-desc" className="mb-1 block text-xs font-semibold text-neutral-700">
                    Detalle de bienes adicionales
                  </label>
                  <input
                    id="ad-other-desc"
                    type="text"
                    value={editor.assetDistributionForm.otherAssetsDescription}
                    onChange={(e) =>
                      editor.setAssetDistributionForm((p) => ({
                        ...p,
                        otherAssetsDescription: e.target.value,
                      }))
                    }
                    placeholder="Ej. Menaje del hogar, pólizas de ahorro educativo"
                    className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm placeholder:text-brand-steel focus:border-brand-emerald"
                  />
                </div>
              </div>

              {/* Resumen de patrimonio neto común */}
              <div className="rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 p-3.5 text-xs">
                <p className="font-bold text-brand-pine">Balance Patrimonial en Tiempo Real</p>
                {editor.assetDistributionCalc.hasValues ? (
                  <div className="mt-2 grid grid-cols-2 gap-2 text-neutral-800">
                    <div>
                      <span className="text-brand-steel">Total Activos:</span>{' '}
                      <strong>
                        ${editor.assetDistributionCalc.totalAssets.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div>
                      <span className="text-brand-steel">Total Pasivos:</span>{' '}
                      <strong>
                        ${editor.assetDistributionCalc.totalLiabilities.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div className="col-span-2 border-t border-brand-emerald/30 pt-1.5">
                      <span className="text-brand-steel">Patrimonio Neto Común:</span>{' '}
                      <strong className="text-brand-pine">
                        ${editor.assetDistributionCalc.netCommonEquity.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-brand-steel">
                    Ingresa valores de activos y pasivos para calcular el patrimonio neto común.
                  </p>
                )}
              </div>

              {/* Campo descriptivo con botón Ayúdame a responder */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="ad-adjudication"
                    className="text-xs font-semibold text-neutral-700"
                  >
                    Condiciones de adjudicación y liquidación
                  </label>
                  <button
                    type="button"
                    onClick={() => assistant.openFieldHelper('distribucion-bienes')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-2.5 py-1 text-[11px] font-semibold text-brand-white transition hover:bg-brand-emerald"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Ayúdame a responder
                  </button>
                </div>
                <textarea
                  id="ad-adjudication"
                  rows={4}
                  value={editor.assetDistributionForm.adjudicationDescription}
                  onChange={(e) =>
                    editor.setAssetDistributionForm((p) => ({
                      ...p,
                      adjudicationDescription: e.target.value,
                    }))
                  }
                  placeholder="Especifica el destino de inmuebles, cancelación de deudas y plazos de escrituración..."
                  className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-xs placeholder:text-brand-steel focus:border-brand-emerald"
                />
              </div>
            </div>
          )}
        </section>

        {/* PANEL DERECHO: VISTA PREVIA EN VIVO Y EDITOR AVANZADO (CONTROLADO POR TOGGLE) */}
        {editor.showPreview && (
          <section
            aria-label="Vista previa en vivo del documento"
            className="space-y-4 lg:col-span-7"
          >
            {editor.currentSignature && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-emerald bg-brand-emerald/10 px-4 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-brand-pine" aria-hidden="true" />
                  <span className="font-semibold text-brand-pine">
                    Firmado por {editor.currentSignature.signerName} · SHA-256 verificado
                  </span>
                </div>
                <span className="font-mono text-[11px] text-neutral-700">
                  {editor.suggestedFileName}
                </span>
              </div>
            )}

            {editor.isAdvancedEditorOpen && (
              <div
                role="toolbar"
                aria-label="Herramientas de formato de texto enriquecido"
                className="flex flex-wrap items-center gap-1.5 rounded-xl border border-brand-silver bg-neutral-50 px-3 py-2"
              >
                <span className="mr-2 text-[11px] font-semibold uppercase tracking-wider text-brand-steel">
                  Editor enriquecido:
                </span>
                <button
                  type="button"
                  onClick={() => handleFormatCommand('bold')}
                  aria-label="Negrita"
                  className="rounded-lg border border-brand-silver bg-brand-white p-1.5 text-neutral-700 hover:border-brand-emerald"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleFormatCommand('italic')}
                  aria-label="Cursiva"
                  className="rounded-lg border border-brand-silver bg-brand-white p-1.5 text-neutral-700 hover:border-brand-emerald"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleFormatCommand('underline')}
                  aria-label="Subrayado"
                  className="rounded-lg border border-brand-silver bg-brand-white p-1.5 text-neutral-700 hover:border-brand-emerald"
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleFormatCommand('insertUnorderedList')}
                  aria-label="Lista con viñetas"
                  className="rounded-lg border border-brand-silver bg-brand-white p-1.5 text-neutral-700 hover:border-brand-emerald"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <span className="ml-auto text-[11px] text-brand-steel">
                  Edición directa sobre el documento
                </span>
              </div>
            )}

            <article
              aria-label="Hoja de vista previa en tiempo real"
              className="document-paper min-h-[560px]"
            >
              {editor.isAdvancedEditorOpen ? (
                <div
                  ref={richEditorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) => editor.setCustomHtml(e.currentTarget.innerHTML)}
                  aria-label="Editor avanzado del documento"
                  className="min-h-[500px] rounded-xl border border-dashed border-brand-emerald p-2 focus:outline-none"
                />
              ) : (
                <div dangerouslySetInnerHTML={{ __html: editor.finalDocumentHtml }} />
              )}
            </article>
          </section>
        )}
      </div>

      {/* Modal de Firma Electrónica */}
      <SignatureModal
        isOpen={signature.isSignatureModalOpen}
        documentTitle={editor.activeTemplate.title}
        actors={signature.actors}
        selectedSignerId={signature.selectedSignerId}
        signatureMode={signature.signatureMode}
        typedName={signature.typedName}
        error={signature.signatureError}
        isFinalizing={signature.isFinalizing}
        onSelectSigner={signature.selectSignerById}
        onChangeMode={signature.setSignatureMode}
        onChangeTypedName={signature.setTypedName}
        onClose={signature.closeSignatureModal}
        onConfirm={handleConfirmSignature}
      />

      {/* Modal Asistente "Ayúdame a responder" */}
      <AiFieldHelperModal
        isOpen={assistant.isHelperOpen}
        isThinking={assistant.isHelperThinking}
        title={`Asistente de Redacción — ${editor.activeTemplate.shortTitle}`}
        questions={assistant.helperQuestions}
        answers={assistant.helperAnswers}
        onSelectAnswer={assistant.setHelperAnswer}
        onClose={assistant.closeFieldHelper}
        onConfirmClause={handleApplyHelperClause}
      />

      {/* Modal Guardar en Bóveda (Existente o Crear Nueva) */}
      <SaveToVaultModal
        isOpen={isSaveModalOpen}
        vaults={vaultController.vaults}
        defaultVault={editor.activeTemplate.defaultVault}
        defaultFolder={editor.activeTemplate.defaultFolder}
        suggestedFileName={editor.suggestedFileName}
        isSaving={isSavingVault}
        onClose={() => setIsSaveModalOpen(false)}
        onSaveExisting={handleSaveToExistingVault}
        onCreateAndSave={handleCreateVaultAndSave}
      />

      {/* Modal de confirmación al salir con cambios sin guardar */}
      <ConfirmLeaveModal
        isOpen={Boolean(pendingLocalPath)}
        onCancel={() => setPendingLocalPath(null)}
        onConfirmLeave={() => {
          const target = pendingLocalPath;
          setPendingLocalPath(null);
          onDirtyChange?.(false);
          if (target) navigate(target);
        }}
      />

      {/* Modal de envío por correo electrónico */}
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
