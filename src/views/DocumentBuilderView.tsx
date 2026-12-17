/**
 * CoParenta by CobraTEK — Vista: DocumentBuilderView (Ruta `/crear-documento/:tipo`)
 * Cuestionarios por secciones separadas con panel redimensionable, barra de progreso
 * minimalista, validaciones en línea con borde rojo y bloqueo automático de Continuar.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bold,
  CheckCircle2,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FileText,
  FolderLock,
  GripVertical,
  Italic,
  List,
  Mail,
  Paperclip,
  PenTool,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Underline,
  Upload,
} from 'lucide-react';
import { AiFieldHelperModal } from '../components/AiFieldHelperModal';
import { CurrencyInput } from '../components/CurrencyInput';
import { SaveToVaultModal } from '../components/SaveToVaultModal';
import { EmailDraftContext, SendEmailModal } from '../components/SendEmailModal';
import { SignatureModal } from '../components/SignatureModal';
import { useDocumentEditor } from '../controllers/useDocumentEditor';
import { useLegalAssistant } from '../controllers/useLegalAssistant';
import { useSignature } from '../controllers/useSignature';
import { useVaultStorage } from '../controllers/useVaultStorage';
import { ActorProfile, LegalTemplateType } from '../models/types';
import { formatMonetaryAmount } from '../utils/documentExport';
import {
  validateDecimalRange,
  validateIntegerRange,
  validatePhoneValue,
} from '../utils/fieldValidation';

interface DocumentBuilderViewProps {
  activeActor: ActorProfile;
  vaultController: ReturnType<typeof useVaultStorage>;
  onDirtyChange?: (isDirty: boolean) => void;
}

const CURRENCY_OPTIONS = [
  { value: '', label: 'Sin especificar (monto numérico)' },
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'VES', label: 'VES' },
  { value: 'COP', label: 'COP' },
  { value: 'MXN', label: 'MXN' },
  { value: 'PEN', label: 'PEN' },
  { value: 'ARS', label: 'ARS' },
  { value: 'CLP', label: 'CLP' },
];

function parseTemplateType(raw?: string): LegalTemplateType {
  if (raw === 'permiso-viaje') return 'permiso-viaje';
  if (raw === 'distribucion-bienes') return 'distribucion-bienes';
  return 'manutencion';
}

function inputClasses(hasError: boolean): string {
  return `w-full rounded-xl border bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:outline-none ${
    hasError
      ? 'border-rose-500 ring-1 ring-rose-200 focus:border-rose-600'
      : 'border-brand-silver focus:border-brand-pine'
  }`;
}

export const DocumentBuilderView: React.FC<DocumentBuilderViewProps> = ({
  activeActor,
  vaultController,
  onDirtyChange,
}) => {
  const { tipo } = useParams<{ tipo: string }>();
  const [searchParams] = useSearchParams();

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
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  const [leftPanePercent, setLeftPanePercent] = useState<number>(46);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isSavingVault, setIsSavingVault] = useState(false);
  const [saveReceipt, setSaveReceipt] = useState<{
    vault: string;
    folder: string;
    fileName: string;
    requestId: string;
  } | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');
  const [emailContext, setEmailContext] = useState<EmailDraftContext | null>(null);

  // Validaciones en línea para campos numéricos, fechas y teléfonos
  const minorAgeError = validateIntegerRange(editor.childSupportForm.minorAge, 0, 25, 'La edad');
  const paymentDayError = validateIntegerRange(
    editor.childSupportForm.paymentDayOfMonth,
    1,
    28,
    'El día de pago'
  );
  const travelDateError =
    editor.travelAuthForm.departureDate &&
    editor.travelAuthForm.returnDate &&
    editor.travelAuthForm.returnDate < editor.travelAuthForm.departureDate
      ? 'La fecha de regreso no puede ser anterior a la fecha de salida.'
      : null;
  const emergencyPhoneError = validatePhoneValue(editor.travelAuthForm.emergencyPhone);
  const partyAShareError = validateDecimalRange(
    editor.assetDistributionForm.partyASharePercent,
    0,
    100,
    'El porcentaje'
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (clientX: number) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(72, Math.max(28, rawPct));
      setLeftPanePercent(Number(clamped.toFixed(1)));
    };
    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) handleMove(e.touches[0].clientX);
    };
    const onUp = () => setIsResizing(false);

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchend', onUp);
    };
  }, [isResizing]);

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
      if (key === 'includeMedicalAuth' || key === 'currency') return false;
      if (Array.isArray(val)) return val.length > 0;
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

  useEffect(() => {
    if (editor.isAdvancedEditorOpen && richEditorRef.current) {
      richEditorRef.current.innerHTML = editor.baseDocumentHtml;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.isAdvancedEditorOpen, editor.activeTemplateType]);

  useEffect(() => {
    setSaveReceipt(null);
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
    accessKey: string;
    accessCode: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    setIsSavingVault(true);
    try {
      const vaultRes = await vaultController.createNewVault({
        name: params.newVaultName,
        folders: [params.newFolderName],
        accessKey: params.accessKey,
        accessCode: params.accessCode,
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

  const progressPercent = editor.completionProgress;

  return (
    <main className="pb-12" aria-label="Constructor de documentos">
      {/* Banner superior */}
      <section className="brand-banner-gradient px-5 pb-14 pt-8 text-brand-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h1 className="hero-title-shadow font-title text-3xl font-extrabold text-brand-white sm:text-4xl">
              {editor.activeTemplate.title}
            </h1>
            <p className="mt-1.5 text-base text-white/95 sm:text-lg">
              {editor.activeTemplate.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={editor.showPreview}
              aria-label={
                editor.showPreview
                  ? 'Ocultar vista previa del documento'
                  : 'Mostrar vista previa del documento'
              }
              title={editor.showPreview ? 'Ocultar vista previa' : 'Mostrar vista previa'}
              onClick={editor.togglePreview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-brand-white px-3.5 py-2 text-xs font-semibold text-brand-pine shadow-sm transition hover:bg-brand-tint"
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
        {!activeActor.canEditDocuments && (
          <div
            role="status"
            className="mb-5 flex items-center gap-2 rounded-xl border border-brand-silver bg-brand-white px-4 py-3 text-xs text-neutral-700 shadow-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-brand-pine" aria-hidden="true" />
            <span>
              Navegas en modo lectura como <strong>{activeActor.name}</strong>. Cambia de perfil en
              la cabecera para editar, firmar o guardar en bóveda.
            </span>
          </div>
        )}

        {saveReceipt && (
          <div
            role="status"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-emerald bg-brand-tint px-4 py-3 text-xs shadow-sm"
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
                className="rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 font-semibold text-neutral-800 hover:border-brand-pine"
              >
                Ver en Mis Documentos
              </Link>
              <Link
                to="/boveda"
                className="rounded-xl bg-brand-pine px-3 py-1.5 font-semibold text-brand-white hover:bg-brand-pine-dark"
              >
                Abrir Bóveda
              </Link>
            </div>
          </div>
        )}

        {/* DISTRIBUCIÓN REDIMENSIONABLE */}
        <div
          ref={splitContainerRef}
          className={
            editor.showPreview
              ? 'flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0'
              : 'mx-auto max-w-3xl'
          }
        >
          {/* PANEL IZQUIERDO: CUESTIONARIO */}
          <section
            aria-label="Cuestionario del documento"
            style={
              editor.showPreview && isDesktop
                ? { width: `calc(${leftPanePercent}% - 8px)` }
                : undefined
            }
            className="min-w-0 w-full shrink-0 space-y-5"
          >
            {editor.isCompleted ? (
              <div className="modular-card space-y-4 p-6">
                <div className="space-y-2.5 border-b border-brand-silver pb-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-pine text-brand-white shadow-sm">
                        <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h2 className="font-title text-base font-bold text-neutral-900">
                        Cuestionario completado
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-brand-pine px-3 py-1 font-mono text-sm font-extrabold text-brand-white shadow-sm">
                      100%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Progreso del cuestionario"
                    aria-valuenow={100}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-brand-surface"
                  >
                    <div className="h-full w-full rounded-full bg-brand-pine" />
                  </div>
                </div>

                {editor.activeTemplateType === 'manutencion' &&
                  editor.childSupportCalc.hasIncomeData && (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-[#92D7B1] bg-[#E8F6EE] px-4 py-3">
                        <p className="font-body text-xs font-semibold text-brand-pine">
                          Cuota proporcional mensual · Obligado (
                          {editor.childSupportCalc.obligatedSharePercent.toFixed(2)}%)
                        </p>
                        <p className="mt-1 font-body text-xl font-bold tracking-tight text-brand-pine">
                          {formatMonetaryAmount(
                            editor.childSupportCalc.obligatedMonthlyQuota,
                            editor.childSupportForm.currency
                          )}{' '}
                          <span className="text-sm font-medium text-brand-pine/80">/ mes</span>
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-brand-silver bg-brand-soft p-3 text-xs text-neutral-800">
                        <div>
                          <span className="block text-[11px] text-brand-steel">
                            Presupuesto consolidado
                          </span>
                          <strong className="text-sm">
                            {formatMonetaryAmount(
                              editor.childSupportCalc.totalMonthlyNeed,
                              editor.childSupportForm.currency
                            )}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[11px] text-brand-steel">
                            Comprobantes adjuntos
                          </span>
                          <strong className="text-sm">
                            {editor.childSupportForm.proofAttachments.length}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                {editor.activeTemplateType === 'distribucion-bienes' &&
                  editor.assetDistributionCalc.hasValues && (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-[#92D7B1] bg-[#E8F6EE] px-4 py-3">
                        <p className="font-body text-xs font-semibold text-brand-pine">
                          Patrimonio neto común repartible
                        </p>
                        <p className="mt-1 font-body text-xl font-bold tracking-tight text-brand-pine">
                          {formatMonetaryAmount(
                            editor.assetDistributionCalc.netCommonEquity,
                            editor.assetDistributionForm.currency
                          )}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-brand-silver bg-brand-soft p-3 text-xs text-neutral-800">
                        <div>
                          <span className="block text-[11px] text-brand-steel">
                            Parte A ({editor.assetDistributionCalc.partyASharePercent.toFixed(2)}%)
                          </span>
                          <strong className="text-sm">
                            {formatMonetaryAmount(
                              editor.assetDistributionCalc.partyAAmount,
                              editor.assetDistributionForm.currency
                            )}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[11px] text-brand-steel">
                            Parte B ({editor.assetDistributionCalc.partyBSharePercent.toFixed(2)}%)
                          </span>
                          <strong className="text-sm">
                            {formatMonetaryAmount(
                              editor.assetDistributionCalc.partyBAmount,
                              editor.assetDistributionForm.currency
                            )}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap gap-2 border-t border-brand-silver pt-4">
                  <button
                    type="button"
                    onClick={editor.reopenQuestionnaire}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-3.5 py-2 text-xs font-semibold text-neutral-800 transition hover:border-brand-pine hover:text-brand-pine"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Modificar respuestas
                  </button>
                  {!editor.showPreview && (
                    <button
                      type="button"
                      onClick={() => editor.setShowPreview(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3.5 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Ver documento y acciones
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="modular-card space-y-5 p-5">
                <div className="space-y-3 border-b border-brand-silver pb-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-title text-base font-bold text-neutral-900">
                      {editor.stepTitles[editor.currentStep - 1]}
                    </h2>
                    <span className="shrink-0 rounded-full border border-brand-pine/30 bg-brand-tint px-3 py-1 font-mono text-sm font-extrabold text-brand-pine">
                      {progressPercent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Progreso del cuestionario"
                    aria-valuenow={progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-brand-surface"
                  >
                    <div
                      className="h-full rounded-full bg-brand-pine transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* ========================================================== */}
                {/* 1. MANUTENCIÓN INFANTIL (5 SECCIONES SEPARADAS)            */}
                {/* ========================================================== */}
                {editor.activeTemplateType === 'manutencion' && (
                  <>
                    {editor.currentStep === 1 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="cs-custodial-name"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo del Progenitor Custodio *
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
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cs-custodial-id"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Documento de identidad *
                          </label>
                          <input
                            id="cs-custodial-id"
                            type="text"
                            value={editor.childSupportForm.custodialParentId}
                            onChange={(e) =>
                              editor.setChildSupportForm((p) => ({
                                ...p,
                                custodialParentId: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cs-jurisdiction"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Jurisdicción / Ciudad *
                          </label>
                          <input
                            id="cs-jurisdiction"
                            type="text"
                            value={editor.childSupportForm.jurisdiction}
                            onChange={(e) =>
                              editor.setChildSupportForm((p) => ({
                                ...p,
                                jurisdiction: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 2 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="cs-obligated-name"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo del Progenitor Obligado *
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
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cs-obligated-id"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Documento de identidad *
                          </label>
                          <input
                            id="cs-obligated-id"
                            type="text"
                            value={editor.childSupportForm.obligatedParentId}
                            onChange={(e) =>
                              editor.setChildSupportForm((p) => ({
                                ...p,
                                obligatedParentId: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 3 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="cs-minor-name"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo del menor *
                          </label>
                          <input
                            id="cs-minor-name"
                            type="text"
                            value={editor.childSupportForm.minorName}
                            onChange={(e) =>
                              editor.setChildSupportForm((p) => ({
                                ...p,
                                minorName: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="cs-minor-age"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Edad del menor (años) *
                            </label>
                            <input
                              id="cs-minor-age"
                              type="text"
                              inputMode="numeric"
                              aria-invalid={Boolean(minorAgeError)}
                              aria-describedby={minorAgeError ? 'cs-minor-age-error' : undefined}
                              value={editor.childSupportForm.minorAge}
                              onChange={(e) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  minorAge: e.target.value,
                                }))
                              }
                              className={inputClasses(Boolean(minorAgeError))}
                            />
                            {minorAgeError && (
                              <p
                                id="cs-minor-age-error"
                                role="alert"
                                className="mt-1 text-[11px] font-medium text-rose-700"
                              >
                                {minorAgeError}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="cs-minor-doc"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Documento / Registro de identidad
                            </label>
                            <input
                              id="cs-minor-doc"
                              type="text"
                              value={editor.childSupportForm.minorDocumentId}
                              onChange={(e) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  minorDocumentId: e.target.value,
                                }))
                              }
                              className={inputClasses(false)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 4 && (
                      <div className="space-y-4">
                        <div>
                          <label
                            htmlFor="cs-currency"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Moneda de referencia (opcional)
                          </label>
                          <select
                            id="cs-currency"
                            value={editor.childSupportForm.currency}
                            onChange={(e) =>
                              editor.setChildSupportForm((p) => ({
                                ...p,
                                currency: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          >
                            {CURRENCY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="cs-custodial-income"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Ingreso mensual Custodio *
                            </label>
                            <CurrencyInput
                              id="cs-custodial-income"
                              value={editor.childSupportForm.custodialParentIncome}
                              currency={editor.childSupportForm.currency}
                              onChange={(val) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  custodialParentIncome: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="cs-obligated-income"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Ingreso mensual Obligado *
                            </label>
                            <CurrencyInput
                              id="cs-obligated-income"
                              value={editor.childSupportForm.obligatedParentIncome}
                              currency={editor.childSupportForm.currency}
                              onChange={(val) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  obligatedParentIncome: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="cs-school"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Escolaridad / colegiatura mensual
                            </label>
                            <CurrencyInput
                              id="cs-school"
                              value={editor.childSupportForm.schoolExpense}
                              currency={editor.childSupportForm.currency}
                              onChange={(val) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  schoolExpense: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="cs-health"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Seguro médico infantil mensual
                            </label>
                            <CurrencyInput
                              id="cs-health"
                              value={editor.childSupportForm.healthInsuranceExpense}
                              currency={editor.childSupportForm.currency}
                              onChange={(val) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  healthInsuranceExpense: val,
                                }))
                              }
                            />
                          </div>
                        </div>

                        {/* Otros gastos mensuales del menor */}
                        <div className="rounded-xl border border-brand-silver bg-brand-soft p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-neutral-900">
                                Otros gastos del menor (opcional)
                              </p>
                              <p className="text-[11px] text-brand-steel">
                                Agrega transporte escolar, actividades, terapias u otros rubros
                                mensuales.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={editor.addExtraExpense}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-pine bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-pine transition hover:bg-brand-tint"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              Agregar gasto
                            </button>
                          </div>

                          {editor.childSupportForm.extraExpenses.length > 0 && (
                            <div className="mt-3 space-y-2.5">
                              {editor.childSupportForm.extraExpenses.map((expense, idx) => {
                                const missingLabel =
                                  Boolean(expense.amount.trim()) && !expense.label.trim();
                                const missingAmount =
                                  Boolean(expense.label.trim()) && !expense.amount.trim();
                                return (
                                  <div
                                    key={expense.id}
                                    className="grid grid-cols-1 items-start gap-2.5 rounded-xl border border-brand-silver bg-brand-white p-2.5 sm:grid-cols-[1fr_1fr_auto]"
                                  >
                                    <div>
                                      <label
                                        htmlFor={`cs-extra-label-${idx}`}
                                        className="mb-1 block text-[11px] font-semibold text-neutral-800"
                                      >
                                        Concepto del gasto *
                                      </label>
                                      <input
                                        id={`cs-extra-label-${idx}`}
                                        type="text"
                                        aria-invalid={missingLabel}
                                        aria-describedby={
                                          missingLabel ? `cs-extra-label-err-${idx}` : undefined
                                        }
                                        value={expense.label}
                                        onChange={(e) =>
                                          editor.updateExtraExpense(expense.id, {
                                            label: e.target.value,
                                          })
                                        }
                                        className={inputClasses(missingLabel)}
                                      />
                                      {missingLabel && (
                                        <p
                                          id={`cs-extra-label-err-${idx}`}
                                          role="alert"
                                          className="mt-1 text-[11px] font-medium text-rose-700"
                                        >
                                          Indica el nombre del gasto.
                                        </p>
                                      )}
                                    </div>

                                    <div>
                                      <label
                                        htmlFor={`cs-extra-amount-${idx}`}
                                        className="mb-1 block text-[11px] font-semibold text-neutral-800"
                                      >
                                        Monto mensual *
                                      </label>
                                      <CurrencyInput
                                        id={`cs-extra-amount-${idx}`}
                                        value={expense.amount}
                                        currency={editor.childSupportForm.currency}
                                        onChange={(val) =>
                                          editor.updateExtraExpense(expense.id, { amount: val })
                                        }
                                      />
                                      {missingAmount && (
                                        <p
                                          role="alert"
                                          className="mt-1 text-[11px] font-medium text-rose-700"
                                        >
                                          Ingresa el monto mensual de este gasto.
                                        </p>
                                      )}
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => editor.removeExtraExpense(expense.id)}
                                      aria-label={`Eliminar gasto ${expense.label || idx + 1}`}
                                      className="mt-5 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-brand-silver text-brand-steel transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                                    >
                                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl border border-brand-silver bg-brand-soft p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-neutral-900">
                                Comprobantes de ingresos y pagos *
                              </p>
                              <p className="text-[11px] text-brand-steel">
                                Adjunta al menos 1 soporte (máx. {editor.maxProofAttachments}{' '}
                                archivos).
                              </p>
                            </div>
                            <div>
                              <input
                                ref={proofInputRef}
                                type="file"
                                multiple
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) => {
                                  editor.addProofAttachments(e.target.files);
                                  e.target.value = '';
                                }}
                                className="hidden"
                                aria-label="Subir comprobantes de ingresos y gastos"
                              />
                              <button
                                type="button"
                                onClick={() => proofInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-pine bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-pine transition hover:bg-brand-tint"
                              >
                                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                                Subir comprobantes (
                                {editor.childSupportForm.proofAttachments.length}/
                                {editor.maxProofAttachments})
                              </button>
                            </div>
                          </div>

                          {editor.proofError && (
                            <p
                              role="alert"
                              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-700"
                            >
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {editor.proofError}
                            </p>
                          )}

                          {editor.childSupportForm.proofAttachments.length > 0 && (
                            <ul className="mt-3 space-y-1.5">
                              {editor.childSupportForm.proofAttachments.map((att) => (
                                <li
                                  key={att.id}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs"
                                >
                                  <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-neutral-800">
                                    <Paperclip
                                      className="h-3.5 w-3.5 shrink-0 text-brand-pine"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate">{att.name}</span>
                                    <span className="shrink-0 text-[11px] text-brand-steel">
                                      ({att.sizeLabel})
                                    </span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => editor.removeProofAttachment(att.id)}
                                    aria-label={`Quitar ${att.name}`}
                                    className="rounded p-1 text-brand-steel hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="space-y-3 rounded-2xl border border-brand-emerald/50 bg-brand-tint p-4">
                          <p className="text-xs font-bold uppercase tracking-wider text-brand-pine">
                            Cálculo Proporcional en Tiempo Real
                          </p>
                          {editor.childSupportCalc.hasIncomeData ? (
                            <>
                              <div className="grid grid-cols-2 gap-2.5 text-xs text-neutral-800">
                                <div className="rounded-xl border border-brand-silver bg-brand-white px-3 py-2.5">
                                  <span className="block text-[11px] text-brand-steel">
                                    Ingreso combinado
                                  </span>
                                  <strong className="mt-0.5 block text-sm font-bold text-neutral-900">
                                    {formatMonetaryAmount(
                                      editor.childSupportCalc.totalIncome,
                                      editor.childSupportForm.currency
                                    )}
                                  </strong>
                                </div>
                                <div className="rounded-xl border border-brand-silver bg-brand-white px-3 py-2.5">
                                  <span className="block text-[11px] text-brand-steel">
                                    Presupuesto mensual
                                  </span>
                                  <strong className="mt-0.5 block text-sm font-bold text-neutral-900">
                                    {formatMonetaryAmount(
                                      editor.childSupportCalc.totalMonthlyNeed,
                                      editor.childSupportForm.currency
                                    )}
                                  </strong>
                                </div>
                              </div>

                              <div className="rounded-xl border border-[#92D7B1] bg-[#E8F6EE] px-4 py-3">
                                <p className="font-body text-xs font-semibold text-brand-pine">
                                  Cuota proporcional mensual · Obligado (
                                  {editor.childSupportCalc.obligatedSharePercent.toFixed(2)}%)
                                </p>
                                <p className="mt-1 font-body text-xl font-bold tracking-tight text-brand-pine">
                                  {formatMonetaryAmount(
                                    editor.childSupportCalc.obligatedMonthlyQuota,
                                    editor.childSupportForm.currency
                                  )}{' '}
                                  <span className="text-sm font-medium text-brand-pine/80">
                                    / mes
                                  </span>
                                </p>
                                <p className="mt-1 text-xs text-neutral-700">
                                  Aporte proporcional Custodio (
                                  {editor.childSupportCalc.custodialSharePercent.toFixed(2)}%):{' '}
                                  <strong className="font-semibold text-neutral-900">
                                    {formatMonetaryAmount(
                                      editor.childSupportCalc.custodialMonthlyQuota,
                                      editor.childSupportForm.currency
                                    )}
                                    /mes
                                  </strong>
                                </p>
                              </div>
                            </>
                          ) : (
                            <p className="text-xs text-brand-steel">
                              Ingresa los ingresos mensuales para visualizar la cuota proporcional.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 5 && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="cs-day"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Día límite de pago mensual (1–28) *
                            </label>
                            <input
                              id="cs-day"
                              type="text"
                              inputMode="numeric"
                              aria-invalid={Boolean(paymentDayError)}
                              aria-describedby={paymentDayError ? 'cs-day-error' : undefined}
                              value={editor.childSupportForm.paymentDayOfMonth}
                              onChange={(e) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  paymentDayOfMonth: e.target.value,
                                }))
                              }
                              className={inputClasses(Boolean(paymentDayError))}
                            />
                            {paymentDayError && (
                              <p
                                id="cs-day-error"
                                role="alert"
                                className="mt-1 text-[11px] font-medium text-rose-700"
                              >
                                {paymentDayError}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="cs-method"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Método de pago acordado *
                            </label>
                            <input
                              id="cs-method"
                              type="text"
                              value={editor.childSupportForm.paymentMethod}
                              onChange={(e) =>
                                editor.setChildSupportForm((p) => ({
                                  ...p,
                                  paymentMethod: e.target.value,
                                }))
                              }
                              className={inputClasses(false)}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <label
                              htmlFor="cs-additional"
                              className="text-xs font-semibold text-neutral-800"
                            >
                              Acuerdos complementarios y revisión
                            </label>
                            <button
                              type="button"
                              onClick={() => assistant.openFieldHelper('manutencion')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark"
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
                            className="w-full rounded-xl border border-brand-silver bg-brand-white p-3 text-sm text-neutral-900 focus:border-brand-pine focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* ========================================================== */}
                {/* 2. PERMISO DE VIAJE (5 SECCIONES SEPARADAS)                */}
                {/* ========================================================== */}
                {editor.activeTemplateType === 'permiso-viaje' && (
                  <>
                    {editor.currentStep === 1 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="tr-authorizing"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo del progenitor autorizante *
                          </label>
                          <input
                            id="tr-authorizing"
                            type="text"
                            value={editor.travelAuthForm.authorizingParentName}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                authorizingParentName: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="tr-authorizing-id"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Documento de identidad del autorizante *
                          </label>
                          <input
                            id="tr-authorizing-id"
                            type="text"
                            value={editor.travelAuthForm.authorizingParentId}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                authorizingParentId: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 2 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="tr-minor"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo del menor *
                          </label>
                          <input
                            id="tr-minor"
                            type="text"
                            value={editor.travelAuthForm.minorName}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({ ...p, minorName: e.target.value }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="tr-minor-doc"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Pasaporte o documento de identidad del menor *
                          </label>
                          <input
                            id="tr-minor-doc"
                            type="text"
                            value={editor.travelAuthForm.minorDocumentId}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                minorDocumentId: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 3 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="tr-companion"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo del acompañante responsable *
                          </label>
                          <input
                            id="tr-companion"
                            type="text"
                            value={editor.travelAuthForm.travelingCompanionName}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                travelingCompanionName: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="tr-relation"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Vínculo con el menor *
                            </label>
                            <input
                              id="tr-relation"
                              type="text"
                              value={editor.travelAuthForm.companionRelation}
                              onChange={(e) =>
                                editor.setTravelAuthForm((p) => ({
                                  ...p,
                                  companionRelation: e.target.value,
                                }))
                              }
                              className={inputClasses(false)}
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="tr-companion-doc"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Documento / Pasaporte *
                            </label>
                            <input
                              id="tr-companion-doc"
                              type="text"
                              value={editor.travelAuthForm.companionDocumentId}
                              onChange={(e) =>
                                editor.setTravelAuthForm((p) => ({
                                  ...p,
                                  companionDocumentId: e.target.value,
                                }))
                              }
                              className={inputClasses(false)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 4 && (
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="tr-dest"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Ciudad y país de destino *
                          </label>
                          <input
                            id="tr-dest"
                            type="text"
                            value={editor.travelAuthForm.destinationCountryCity}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                destinationCountryCity: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="tr-depart"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Fecha de salida *
                          </label>
                          <input
                            id="tr-depart"
                            type="date"
                            value={editor.travelAuthForm.departureDate}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                departureDate: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="tr-return"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Fecha de regreso *
                          </label>
                          <input
                            id="tr-return"
                            type="date"
                            aria-invalid={Boolean(travelDateError)}
                            aria-describedby={travelDateError ? 'tr-return-error' : undefined}
                            value={editor.travelAuthForm.returnDate}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                returnDate: e.target.value,
                              }))
                            }
                            className={inputClasses(Boolean(travelDateError))}
                          />
                          {travelDateError && (
                            <p
                              id="tr-return-error"
                              role="alert"
                              className="mt-1 text-[11px] font-medium text-rose-700"
                            >
                              {travelDateError}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="tr-airline"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Aerolínea o transporte
                          </label>
                          <input
                            id="tr-airline"
                            type="text"
                            value={editor.travelAuthForm.airlineOrTransport}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                airlineOrTransport: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="tr-phone"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Teléfono de emergencia 24/7 *
                          </label>
                          <input
                            id="tr-phone"
                            type="text"
                            inputMode="tel"
                            aria-invalid={Boolean(emergencyPhoneError)}
                            aria-describedby={emergencyPhoneError ? 'tr-phone-error' : undefined}
                            value={editor.travelAuthForm.emergencyPhone}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                emergencyPhone: e.target.value,
                              }))
                            }
                            className={inputClasses(Boolean(emergencyPhoneError))}
                          />
                          {emergencyPhoneError && (
                            <p
                              id="tr-phone-error"
                              role="alert"
                              className="mt-1 text-[11px] font-medium text-rose-700"
                            >
                              {emergencyPhoneError}
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="tr-lodging"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Dirección de hospedaje
                          </label>
                          <input
                            id="tr-lodging"
                            type="text"
                            value={editor.travelAuthForm.lodgingAddress}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                lodgingAddress: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 5 && (
                      <div className="space-y-4">
                        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-brand-silver bg-brand-soft px-3.5 py-3 text-xs font-semibold text-neutral-800">
                          <input
                            type="checkbox"
                            checked={editor.travelAuthForm.includeMedicalAuth}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                includeMedicalAuth: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-brand-pine"
                          />
                          Incluir autorización médica temporal de urgencia durante el viaje
                        </label>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <label
                              htmlFor="tr-medical-notes"
                              className="text-xs font-semibold text-neutral-800"
                            >
                              Indicaciones médicas y comunicación
                              {editor.travelAuthForm.includeMedicalAuth ? ' *' : ''}
                            </label>
                            <button
                              type="button"
                              onClick={() => assistant.openFieldHelper('permiso-viaje')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark"
                            >
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              Ayúdame a responder
                            </button>
                          </div>
                          <textarea
                            id="tr-medical-notes"
                            rows={4}
                            value={editor.travelAuthForm.medicalNotes}
                            onChange={(e) =>
                              editor.setTravelAuthForm((p) => ({
                                ...p,
                                medicalNotes: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-brand-silver bg-brand-white p-3 text-sm text-neutral-900 focus:border-brand-pine focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* ========================================================== */}
                {/* 3. DISTRIBUCIÓN DE BIENES (5 SECCIONES SEPARADAS)          */}
                {/* ========================================================== */}
                {editor.activeTemplateType === 'distribucion-bienes' && (
                  <>
                    {editor.currentStep === 1 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="ad-party-a"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo — Primera parte (Parte A) *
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
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="ad-party-a-id"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Documento de identidad — Parte A *
                          </label>
                          <input
                            id="ad-party-a-id"
                            type="text"
                            value={editor.assetDistributionForm.partyAId}
                            onChange={(e) =>
                              editor.setAssetDistributionForm((p) => ({
                                ...p,
                                partyAId: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 2 && (
                      <div className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="ad-party-b"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Nombre completo — Segunda parte (Parte B) *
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
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="ad-party-b-id"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Documento de identidad — Parte B *
                          </label>
                          <input
                            id="ad-party-b-id"
                            type="text"
                            value={editor.assetDistributionForm.partyBId}
                            onChange={(e) =>
                              editor.setAssetDistributionForm((p) => ({
                                ...p,
                                partyBId: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 3 && (
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="ad-jurisdiction"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Jurisdicción / Ciudad *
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
                            className={inputClasses(false)}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="ad-effective-date"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Fecha de vigencia *
                          </label>
                          <input
                            id="ad-effective-date"
                            type="date"
                            value={editor.assetDistributionForm.effectiveDate}
                            onChange={(e) =>
                              editor.setAssetDistributionForm((p) => ({
                                ...p,
                                effectiveDate: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="ad-currency"
                            className="mb-1 block text-xs font-semibold text-neutral-800"
                          >
                            Moneda de referencia (opcional)
                          </label>
                          <select
                            id="ad-currency"
                            value={editor.assetDistributionForm.currency}
                            onChange={(e) =>
                              editor.setAssetDistributionForm((p) => ({
                                ...p,
                                currency: e.target.value,
                              }))
                            }
                            className={inputClasses(false)}
                          >
                            {CURRENCY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 4 && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="ad-real-estate"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Bienes inmuebles / vivienda
                            </label>
                            <CurrencyInput
                              id="ad-real-estate"
                              value={editor.assetDistributionForm.realEstateValue}
                              currency={editor.assetDistributionForm.currency}
                              onChange={(val) =>
                                editor.setAssetDistributionForm((p) => ({
                                  ...p,
                                  realEstateValue: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="ad-financial"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Cuentas y ahorros
                            </label>
                            <CurrencyInput
                              id="ad-financial"
                              value={editor.assetDistributionForm.financialAssetsValue}
                              currency={editor.assetDistributionForm.currency}
                              onChange={(val) =>
                                editor.setAssetDistributionForm((p) => ({
                                  ...p,
                                  financialAssetsValue: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="ad-vehicles"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Vehículos y bienes muebles
                            </label>
                            <CurrencyInput
                              id="ad-vehicles"
                              value={editor.assetDistributionForm.vehiclesAndMovablesValue}
                              currency={editor.assetDistributionForm.currency}
                              onChange={(val) =>
                                editor.setAssetDistributionForm((p) => ({
                                  ...p,
                                  vehiclesAndMovablesValue: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="ad-mortgage"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Saldo hipotecario / gravámenes
                            </label>
                            <CurrencyInput
                              id="ad-mortgage"
                              value={editor.assetDistributionForm.mortgageDebtValue}
                              currency={editor.assetDistributionForm.currency}
                              onChange={(val) =>
                                editor.setAssetDistributionForm((p) => ({
                                  ...p,
                                  mortgageDebtValue: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="ad-other-debts"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Otras deudas comunes
                            </label>
                            <CurrencyInput
                              id="ad-other-debts"
                              value={editor.assetDistributionForm.otherDebtsValue}
                              currency={editor.assetDistributionForm.currency}
                              onChange={(val) =>
                                editor.setAssetDistributionForm((p) => ({
                                  ...p,
                                  otherDebtsValue: val,
                                }))
                              }
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="ad-share-a"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Porcentaje adjudicación Parte A (%)
                            </label>
                            <input
                              id="ad-share-a"
                              type="text"
                              inputMode="decimal"
                              aria-invalid={Boolean(partyAShareError)}
                              aria-describedby={partyAShareError ? 'ad-share-a-error' : undefined}
                              value={editor.assetDistributionForm.partyASharePercent}
                              onChange={(e) =>
                                editor.setAssetDistributionForm((p) => ({
                                  ...p,
                                  partyASharePercent: e.target.value,
                                }))
                              }
                              className={inputClasses(Boolean(partyAShareError))}
                            />
                            {partyAShareError && (
                              <p
                                id="ad-share-a-error"
                                role="alert"
                                className="mt-1 text-[11px] font-medium text-rose-700"
                              >
                                {partyAShareError}
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-2">
                            <label
                              htmlFor="ad-other-assets"
                              className="mb-1 block text-xs font-semibold text-neutral-800"
                            >
                              Detalle de otros activos
                            </label>
                            <input
                              id="ad-other-assets"
                              type="text"
                              value={editor.assetDistributionForm.otherAssetsDescription}
                              onChange={(e) =>
                                editor.setAssetDistributionForm((p) => ({
                                  ...p,
                                  otherAssetsDescription: e.target.value,
                                }))
                              }
                              className={inputClasses(false)}
                            />
                          </div>
                        </div>

                        <div className="space-y-3 rounded-2xl border border-brand-emerald/50 bg-brand-tint p-4">
                          <p className="text-xs font-bold uppercase tracking-wider text-brand-pine">
                            Balance de Patrimonio Neto Común
                          </p>
                          {editor.assetDistributionCalc.hasValues ? (
                            <>
                              <div className="grid grid-cols-2 gap-2.5 text-xs text-neutral-800">
                                <div className="rounded-xl border border-brand-silver bg-brand-white px-3 py-2.5">
                                  <span className="block text-[11px] text-brand-steel">
                                    Total activos
                                  </span>
                                  <strong className="mt-0.5 block text-sm font-bold text-neutral-900">
                                    {formatMonetaryAmount(
                                      editor.assetDistributionCalc.totalAssets,
                                      editor.assetDistributionForm.currency
                                    )}
                                  </strong>
                                </div>
                                <div className="rounded-xl border border-brand-silver bg-brand-white px-3 py-2.5">
                                  <span className="block text-[11px] text-brand-steel">
                                    Total pasivos
                                  </span>
                                  <strong className="mt-0.5 block text-sm font-bold text-neutral-900">
                                    {formatMonetaryAmount(
                                      editor.assetDistributionCalc.totalLiabilities,
                                      editor.assetDistributionForm.currency
                                    )}
                                  </strong>
                                </div>
                              </div>

                              <div className="rounded-xl border border-[#92D7B1] bg-[#E8F6EE] px-4 py-3">
                                <p className="font-body text-xs font-semibold text-brand-pine">
                                  Patrimonio neto común repartible
                                </p>
                                <p className="mt-1 font-body text-xl font-bold tracking-tight text-brand-pine">
                                  {formatMonetaryAmount(
                                    editor.assetDistributionCalc.netCommonEquity,
                                    editor.assetDistributionForm.currency
                                  )}
                                </p>
                                <p className="mt-1 text-xs text-neutral-700">
                                  Parte A (
                                  {editor.assetDistributionCalc.partyASharePercent.toFixed(2)}%):{' '}
                                  <strong className="font-semibold text-neutral-900">
                                    {formatMonetaryAmount(
                                      editor.assetDistributionCalc.partyAAmount,
                                      editor.assetDistributionForm.currency
                                    )}
                                  </strong>{' '}
                                  · Parte B (
                                  {editor.assetDistributionCalc.partyBSharePercent.toFixed(2)}%):{' '}
                                  <strong className="font-semibold text-neutral-900">
                                    {formatMonetaryAmount(
                                      editor.assetDistributionCalc.partyBAmount,
                                      editor.assetDistributionForm.currency
                                    )}
                                  </strong>
                                </p>
                              </div>
                            </>
                          ) : (
                            <p className="text-xs text-brand-steel">
                              Ingresa los montos de activos y pasivos para calcular el balance neto.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {editor.currentStep === 5 && (
                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor="ad-adjudication"
                            className="text-xs font-semibold text-neutral-800"
                          >
                            Condiciones de adjudicación, entrega y liquidación *
                          </label>
                          <button
                            type="button"
                            onClick={() => assistant.openFieldHelper('distribucion-bienes')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark"
                          >
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            Ayúdame a responder
                          </button>
                        </div>
                        <textarea
                          id="ad-adjudication"
                          rows={5}
                          value={editor.assetDistributionForm.adjudicationDescription}
                          onChange={(e) =>
                            editor.setAssetDistributionForm((p) => ({
                              ...p,
                              adjudicationDescription: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-brand-silver bg-brand-white p-3 text-sm text-neutral-900 focus:border-brand-pine focus:outline-none"
                        />
                      </div>
                    )}
                  </>
                )}

                {/* Navegación con bloqueo automático cuando faltan campos o hay errores */}
                <div className="flex items-center justify-between gap-3 border-t border-brand-silver pt-4">
                  <button
                    type="button"
                    disabled={editor.currentStep === 1}
                    onClick={editor.goToPrevStep}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:border-brand-pine hover:text-brand-pine disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Anterior
                  </button>

                  {editor.currentStep < editor.totalSteps ? (
                    <button
                      type="button"
                      disabled={!editor.isCurrentStepValid}
                      onClick={editor.goToNextStep}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-5 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Continuar
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!editor.isCurrentStepValid}
                      onClick={() => {
                        editor.completeQuestionnaire();
                        editor.setShowPreview(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-5 py-2 text-xs font-semibold text-brand-white shadow-sm transition hover:bg-brand-pine-dark disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Finalizar documento
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* DIVISOR REDIMENSIONABLE EN ESCRITORIO */}
          {editor.showPreview && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Ajustar tamaño entre cuestionario y documento"
              aria-valuenow={Math.round(leftPanePercent)}
              aria-valuemin={28}
              aria-valuemax={72}
              tabIndex={0}
              title="Arrastra para redimensionar (doble clic para restablecer)"
              onMouseDown={() => setIsResizing(true)}
              onTouchStart={() => setIsResizing(true)}
              onDoubleClick={() => setLeftPanePercent(46)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setLeftPanePercent((p) => Math.max(28, p - 4));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setLeftPanePercent((p) => Math.min(72, p + 4));
                }
              }}
              className={`hidden w-4 shrink-0 cursor-col-resize select-none items-center justify-center self-stretch rounded-lg transition lg:flex ${
                isResizing
                  ? 'bg-brand-pine/15 text-brand-pine'
                  : 'text-brand-steel hover:bg-brand-tint hover:text-brand-pine'
              }`}
            >
              <div className="flex h-16 w-2.5 items-center justify-center rounded-full border border-brand-silver bg-brand-white shadow-sm">
                <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </div>
          )}

          {/* PANEL DERECHO: VISTA PREVIA EN VIVO O EDITOR AVANZADO */}
          {editor.showPreview && (
            <section
              aria-label="Vista previa del documento en vivo"
              style={
                isDesktop
                  ? { width: `calc(${100 - leftPanePercent}% - 8px)` }
                  : undefined
              }
              className="min-w-0 w-full flex-1 space-y-4"
            >
              <div className="modular-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-silver bg-brand-soft px-5 py-3">
                  <div>
                    <p className="text-xs font-bold text-brand-pine">
                      {editor.isAdvancedEditorOpen
                        ? 'Editor Avanzado Activo'
                        : 'Vista Previa en Vivo del Documento'}
                    </p>
                    <p className="font-mono text-[11px] text-brand-steel">
                      {editor.suggestedFileName}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      editor.currentSignature
                        ? 'bg-brand-pine text-brand-white'
                        : editor.isCompleted
                          ? 'bg-brand-tint text-brand-pine'
                          : 'border border-brand-silver bg-brand-white text-neutral-700'
                    }`}
                  >
                    {editor.currentSignature
                      ? 'Firmado'
                      : editor.isCompleted
                        ? 'Listo para revisión'
                        : 'En progreso'}
                  </span>
                </div>

                {/* BARRA DE ACCIONES INTEGRADA DENTRO DE LA CARD DEL DOCUMENTO */}
                {editor.isCompleted && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-silver bg-brand-white px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!activeActor.canEditDocuments}
                        onClick={editor.toggleAdvancedEditor}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                          editor.isAdvancedEditorOpen
                            ? 'border-brand-pine bg-brand-pine text-brand-white'
                            : 'border-brand-silver bg-brand-white text-neutral-800 hover:border-brand-pine hover:text-brand-pine'
                        }`}
                      >
                        {editor.isAdvancedEditorOpen ? (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Vista previa
                          </>
                        ) : (
                          <>
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Editar
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={editor.isExportingPdf}
                        onClick={editor.exportPdf}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {editor.isExportingPdf ? 'Generando...' : '.PDF'}
                      </button>

                      <button
                        type="button"
                        onClick={editor.exportDocx}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        .DOCX
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setEmailContext({
                            defaultSubject: `CoParenta: ${editor.activeTemplate.title}`,
                            defaultBody: [
                              `Hola,`,
                              ``,
                              `Te comparto el documento "${editor.activeTemplate.title}" (${editor.suggestedFileName}) preparado en CoParenta.`,
                              editor.currentSignature
                                ? `Estado: Firmado electrónicamente por ${editor.currentSignature.signerName} (SHA-256: ${editor.currentSignature.hashSha256}).`
                                : `Estado: Borrador finalizado listo para revisión.`,
                              ``,
                              `Enviado por ${activeActor.name}.`,
                            ].join('\n'),
                            resourceLabel: editor.suggestedFileName,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        Correo
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!activeActor.canSignDocuments}
                        onClick={() => signature.openSignatureModal(activeActor.name)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-pine bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-pine transition hover:bg-brand-tint disabled:opacity-50"
                      >
                        <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                        {editor.currentSignature ? 'Actualizar firma' : 'Formalizar y Firmar'}
                      </button>

                      <button
                        type="button"
                        disabled={!activeActor.canManageVault}
                        onClick={() => setIsSaveModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-pine px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark disabled:opacity-50"
                      >
                        <FolderLock className="h-3.5 w-3.5" aria-hidden="true" />
                        Guardar en Bóveda
                      </button>
                    </div>
                  </div>
                )}

                {editor.isCompleted && editor.isAdvancedEditorOpen && (
                  <div className="flex flex-wrap items-center gap-1 border-b border-brand-silver bg-brand-white px-4 py-2">
                    <button
                      type="button"
                      onClick={() => handleFormatCommand('bold')}
                      aria-label="Negrita"
                      className="rounded-lg p-1.5 text-neutral-700 hover:bg-brand-soft hover:text-brand-pine"
                    >
                      <Bold className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatCommand('italic')}
                      aria-label="Cursiva"
                      className="rounded-lg p-1.5 text-neutral-700 hover:bg-brand-soft hover:text-brand-pine"
                    >
                      <Italic className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatCommand('underline')}
                      aria-label="Subrayado"
                      className="rounded-lg p-1.5 text-neutral-700 hover:bg-brand-soft hover:text-brand-pine"
                    >
                      <Underline className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatCommand('insertUnorderedList')}
                      aria-label="Lista con viñetas"
                      className="rounded-lg p-1.5 text-neutral-700 hover:bg-brand-soft hover:text-brand-pine"
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <span className="ml-2 text-[11px] text-brand-steel">
                      Edita cualquier cláusula directamente en la hoja
                    </span>
                  </div>
                )}

                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Hoja de vista previa del documento"
                  className="max-h-[760px] overflow-y-auto bg-brand-surface/70 p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-pine sm:p-6"
                >
                  <div className="document-paper">
                    {editor.isCompleted && editor.isAdvancedEditorOpen ? (
                      <div
                        ref={richEditorRef}
                        contentEditable
                        suppressContentEditableWarning
                        onInput={(e) => editor.setCustomHtml(e.currentTarget.innerHTML)}
                        aria-label="Editor de texto enriquecido del documento"
                        className="min-h-[420px] focus:outline-none"
                      />
                    ) : (
                      <div dangerouslySetInnerHTML={{ __html: editor.finalDocumentHtml }} />
                    )}
                  </div>
                </div>

                {editor.currentSignature && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-silver bg-brand-tint px-5 py-3 text-xs">
                    <div className="flex items-center gap-2 text-brand-pine">
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="font-semibold">
                        Firmado por {editor.currentSignature.signerName} · SHA-256:{' '}
                        <code className="font-mono">
                          {editor.currentSignature.hashSha256.slice(0, 16)}...
                        </code>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      <AiFieldHelperModal
        isOpen={assistant.isHelperOpen}
        isThinking={assistant.isHelperThinking}
        questions={assistant.helperQuestions}
        answers={assistant.helperAnswers}
        onSelectAnswer={assistant.setHelperAnswer}
        onClose={assistant.closeFieldHelper}
        onConfirmClause={handleApplyHelperClause}
      />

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

      <SendEmailModal
        context={emailContext}
        senderName={activeActor.name}
        onClose={() => setEmailContext(null)}
        onEmailSent={(info) =>
          vaultController.appendLog('EMAIL_SENT', `${info.to} (${info.resourceLabel})`, 'OK')
        }
      />
    </main>
  );
};
