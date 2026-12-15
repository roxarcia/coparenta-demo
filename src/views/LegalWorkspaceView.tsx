/**
 * CoParenta (CobraTEK) — Vista: LegalWorkspaceView (Módulo 1)
 * Espacio de trabajo dividido (cuestionario y orientación IA a la izquierda,
 * vista previa del documento en vivo y editor enriquecido a la derecha) con los
 * 3 trámites legales funcionales (RF-R01 a RF-R10).
 *
 * [ESTILO PERSONALIZABLE]: Esta vista es puramente presentacional y consume
 * toda la lógica desde `useDocumentEditor`, `useLegalAssistant` y `useSignature`.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bold,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Download,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  Italic,
  List,
  Loader2,
  Paperclip,
  PenTool,
  ShieldCheck,
  Sparkles,
  Trash2,
  Underline,
  Upload,
} from 'lucide-react';
import { CoParentingHelperModal } from '../components/CoParentingHelperModal';
import { SignatureModal } from '../components/SignatureModal';
import { useDocumentEditor } from '../controllers/useDocumentEditor';
import { useLegalAssistant } from '../controllers/useLegalAssistant';
import { useSignature } from '../controllers/useSignature';
import { ActorProfile, VaultName } from '../models/types';

interface LegalWorkspaceViewProps {
  activeActor: ActorProfile;
  onSaveToVault: (params: {
    vault: VaultName;
    folder: string;
    fileName: string;
    htmlContent: string;
    signatureData: string;
    hashSha256: string;
  }) => Promise<{
    ok: boolean;
    source: 'supabase' | 'localStorage';
    securityMeta: { transport: string; encryption: string; requestId: string };
  }>;
}

export const LegalWorkspaceView: React.FC<LegalWorkspaceViewProps> = ({
  activeActor,
  onSaveToVault,
}) => {
  const editor = useDocumentEditor();
  const assistant = useLegalAssistant();
  const signature = useSignature(activeActor.name, activeActor.roleTitle);

  const richEditorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isSyncingVault, setIsSyncingVault] = useState(false);
  const [vaultSyncReceipt, setVaultSyncReceipt] = useState<{
    fileName: string;
    vaultPath: string;
    requestId: string;
    encryption: string;
    transport: string;
    source: string;
  } | null>(null);

  // Sincronizar contenido inicial del editor enriquecido al abrirlo
  useEffect(() => {
    if (editor.isAdvancedEditorOpen && richEditorRef.current) {
      richEditorRef.current.innerHTML = editor.baseDocumentHtml;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.isAdvancedEditorOpen, editor.activeTemplateType]);

  // Limpiar recibo al cambiar de trámite
  useEffect(() => {
    setVaultSyncReceipt(null);
  }, [editor.activeTemplateType]);

  const handleLoadPilotCase = () => {
    editor.loadPilotChildSupport();
    assistant.loadPilotProofs();
  };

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
      setVaultSyncReceipt(null);
    }
  };

  const handleSendToVault = async () => {
    if (!editor.currentSignature) return;
    setIsSyncingVault(true);
    try {
      const res = await onSaveToVault({
        vault: editor.activeTemplate.defaultVault,
        folder: editor.activeTemplate.defaultFolder,
        fileName: editor.suggestedFileName,
        htmlContent: editor.finalDocumentHtml,
        signatureData: `${editor.currentSignature.signerName} (${editor.currentSignature.signedAtUtc})`,
        hashSha256: editor.currentSignature.hashSha256,
      });
      if (res.ok) {
        setVaultSyncReceipt({
          fileName: editor.suggestedFileName,
          vaultPath: `${editor.activeTemplate.defaultVault}/${editor.activeTemplate.defaultFolder}`,
          requestId: res.securityMeta.requestId,
          encryption: res.securityMeta.encryption,
          transport: res.securityMeta.transport,
          source: res.source === 'supabase' ? 'Supabase PostgreSQL' : 'Persistencia Local',
        });
      }
    } finally {
      setIsSyncingVault(false);
    }
  };

  const handleApplyCoParentingClause = () => {
    const clause = assistant.buildCoParentingClause(
      editor.parentingPlanForm.minorName || 'el menor',
      editor.parentingPlanForm.custodialParentName || 'Progenitor Custodio',
      editor.parentingPlanForm.nonCustodialParentName || 'Segundo Progenitor'
    );
    editor.setParentingPlanForm((prev) => ({
      ...prev,
      sharedCustodyDescription: clause,
    }));
    editor.setParentingValidationError(null);
    assistant.closeCoParentingHelper();
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6" aria-label="Espacio de trabajo legal IA">
      {/* Encabezado de contexto y selector de los 3 trámites */}
      <section aria-labelledby="workspace-heading" className="mb-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Módulo 1 · Orientación IA, Cuestionarios y Firma Electrónica
            </p>
            <h1 id="workspace-heading" className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Centro de Trámites Legales Familiares
            </h1>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
            Sesión activa: <strong className="text-slate-900">{activeActor.name}</strong> ·{' '}
            <span>{activeActor.roleTitle}</span>
          </div>
        </div>

        {/* Selector de los 3 trámites funcionales */}
        <div
          role="tablist"
          aria-label="Seleccionar trámite legal"
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          {editor.templates.map((tpl) => {
            const isActive = tpl.type === editor.activeTemplateType;
            return (
              <button
                key={tpl.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => editor.selectTemplate(tpl.type)}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                  isActive
                    ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tpl.code}
                  </span>
                  <span className="text-[11px] text-slate-500">~{tpl.estimatedMinutes} min</span>
                </div>
                <h2 className="mt-2 text-sm font-bold text-slate-900">{tpl.title}</h2>
                <p className="mt-1 text-xs text-slate-600">{tpl.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Aviso de solo lectura para rol Viewer */}
      {!activeActor.canEditDocuments && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Estás navegando con el rol de <strong>Lectora ({activeActor.name})</strong>. Puedes
            revisar borradores y descargar copias, pero la firma y edición requieren rol Propietario
            o Editor.
          </span>
        </div>
      )}

      {/* Espacio de trabajo dividido: Izquierda (Cuestionario + IA) | Derecha (Documento en vivo) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* PANEL IZQUIERDO: CUESTIONARIOS Y ASISTENTE IA */}
        <section
          aria-label="Panel de cuestionario y orientación IA"
          className="space-y-5 lg:col-span-5"
        >
          {/* ========================================================== */}
          {/* TRÁMITE A: CÁLCULO Y ACUERDO DE MANUTENCIÓN INFANTIL       */}
          {/* ========================================================== */}
          {editor.activeTemplateType === 'child_support' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      1. Comprobantes y Datos Económicos
                    </h2>
                    <p className="text-xs text-slate-500">
                      Adjunta hasta 5 comprobantes o carga el caso piloto precargado.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadPilotCase}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Cargar Caso Piloto
                  </button>
                </div>

                {/* Zona de carga de comprobantes (máx. 5 archivos) */}
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Comprobantes de ingresos y gastos ({assistant.attachments.length}/
                      {assistant.maxAttachments})
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        onChange={(e) => {
                          assistant.addProofAttachments(e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                        aria-label="Subir comprobantes"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        Subir archivo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          assistant.addSimulatedProof(
                            `2026-03_Comprobante_Soporte_${assistant.attachments.length + 1}.pdf`,
                            'Comprobante simulado'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                        + Simulado
                      </button>
                    </div>
                  </div>

                  {assistant.attachmentError && (
                    <div
                      role="alert"
                      className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{assistant.attachmentError}</span>
                    </div>
                  )}

                  {assistant.attachments.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5" aria-label="Lista de comprobantes adjuntos">
                      {assistant.attachments.map((att) => (
                        <li
                          key={att.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <div className="truncate">
                              <p className="truncate font-medium text-slate-800">{att.name}</p>
                              <p className="text-[10px] text-slate-500">
                                {att.category} · {att.sizeLabel}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => assistant.removeAttachment(att.id)}
                            aria-label={`Eliminar ${att.name}`}
                            className="ml-2 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Campos financieros */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="cs-custodial-name"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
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
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cs-custodial-income"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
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
                          custodialParentIncome: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cs-obligated-name"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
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
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cs-obligated-income"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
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
                          obligatedParentIncome: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="cs-minor-name"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Nombre completo del menor
                    </label>
                    <input
                      id="cs-minor-name"
                      type="text"
                      value={editor.childSupportForm.minorName}
                      onChange={(e) =>
                        editor.setChildSupportForm((p) => ({ ...p, minorName: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cs-school"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Colegio / Escolaridad (USD)
                    </label>
                    <input
                      id="cs-school"
                      type="number"
                      min={0}
                      value={editor.childSupportForm.schoolExpense}
                      onChange={(e) =>
                        editor.setChildSupportForm((p) => ({
                          ...p,
                          schoolExpense: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cs-health"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Seguro médico (USD)
                    </label>
                    <input
                      id="cs-health"
                      type="number"
                      min={0}
                      value={editor.childSupportForm.healthInsuranceExpense}
                      onChange={(e) =>
                        editor.setChildSupportForm((p) => ({
                          ...p,
                          healthInsuranceExpense: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={assistant.isThinking || assistant.isStreaming}
                  onClick={() => assistant.runChildSupportAnalysis(editor.childSupportForm)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  {assistant.isThinking
                    ? 'Asistente IA analizando...'
                    : 'Consultar Asistente IA de Manutención'}
                </button>
              </div>

              {/* Caja de respuesta en vivo del Asistente IA (Thinking + Streaming) */}
              {(assistant.isThinking || assistant.streamedText) && (
                <div
                  aria-live="polite"
                  className="rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50/70 to-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-800">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Orientación Inteligente CoParenta
                  </div>

                  {assistant.isThinking ? (
                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-indigo-100 bg-white p-4">
                      <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Pensando...</p>
                        <p className="text-xs text-indigo-700">{assistant.thinkingStatus}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 font-sans text-xs leading-relaxed text-slate-800">
                        {assistant.streamedText}
                        {assistant.isStreaming && (
                          <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-indigo-600 align-middle" />
                        )}
                      </pre>

                      {assistant.analysisComplete && (
                        <button
                          type="button"
                          onClick={editor.assembleChildSupportDraft}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          {editor.childSupportAssembled
                            ? 'Borrador del Acuerdo Ensamblado (Actualizar)'
                            : 'Ensamblar Borrador del Acuerdo'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* TRÁMITE B: PLAN DE CRIANZA / CUSTODIA (PASO A PASO RNF-05) */}
          {/* ========================================================== */}
          {editor.activeTemplateType === 'parenting_plan' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Cuestionario Guiado · Paso {editor.parentingStep} de 3</span>
                  <span>{Math.round((editor.parentingStep / 3) * 100)}%</span>
                </div>
                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-valuenow={Math.round((editor.parentingStep / 3) * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${(editor.parentingStep / 3) * 100}%` }}
                  />
                </div>
              </div>

              {editor.parentingValidationError && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{editor.parentingValidationError}</span>
                </div>
              )}

              {editor.parentingStep === 1 && (
                <div className="space-y-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    Paso 1: Partes, Menor y Vigencia
                  </h2>
                  <div>
                    <label htmlFor="pp-custodial" className="mb-1 block text-xs font-medium text-slate-700">
                      Progenitor Custodio *
                    </label>
                    <input
                      id="pp-custodial"
                      type="text"
                      required
                      value={editor.parentingPlanForm.custodialParentName}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          custodialParentName: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pp-noncustodial" className="mb-1 block text-xs font-medium text-slate-700">
                      Segundo Progenitor *
                    </label>
                    <input
                      id="pp-noncustodial"
                      type="text"
                      required
                      value={editor.parentingPlanForm.nonCustodialParentName}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          nonCustodialParentName: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pp-minor" className="mb-1 block text-xs font-medium text-slate-700">
                      Nombre completo del menor *
                    </label>
                    <input
                      id="pp-minor"
                      type="text"
                      required
                      value={editor.parentingPlanForm.minorName}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({ ...p, minorName: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pp-date" className="mb-1 block text-xs font-medium text-slate-700">
                      Fecha de entrada en vigencia *
                    </label>
                    <input
                      id="pp-date"
                      type="date"
                      required
                      value={editor.parentingPlanForm.effectiveDate}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          effectiveDate: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {editor.parentingStep === 2 && (
                <div className="space-y-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    Paso 2: Régimen de Custodia y Convivencia
                  </h2>
                  <div>
                    <label htmlFor="pp-legal" className="mb-1 block text-xs font-medium text-slate-700">
                      Modalidad de Custodia Legal *
                    </label>
                    <select
                      id="pp-legal"
                      value={editor.parentingPlanForm.legalCustodyType}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          legalCustodyType: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Custodia Legal Conjunta (decisiones compartidas en salud y educación)">
                        Custodia Legal Conjunta (salud y educación compartidas)
                      </option>
                      <option value="Custodia Legal Principal con deber de consulta previa">
                        Custodia Legal Principal con deber de consulta previa
                      </option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pp-physical" className="mb-1 block text-xs font-medium text-slate-700">
                      Modalidad de Custodia Física *
                    </label>
                    <select
                      id="pp-physical"
                      value={editor.parentingPlanForm.physicalCustodyType}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          physicalCustodyType: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Custodia Física Compartida con residencia principal con Progenitor Custodio">
                        Custodia Física Compartida (residencia principal con Custodio)
                      </option>
                      <option value="Custodia Física Compartida Equitativa 50/50">
                        Custodia Física Compartida Equitativa 50/50
                      </option>
                      <option value="Residencia principal con régimen amplio de visitas">
                        Residencia principal con régimen amplio de visitas
                      </option>
                    </select>
                  </div>

                  {/* Campo abierto con botón ✨ Ayúdame a responder */}
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="pp-shared-desc"
                        className="text-xs font-medium text-slate-700"
                      >
                        Descripción del acuerdo de custodia física compartida *
                      </label>
                      <button
                        type="button"
                        onClick={assistant.openCoParentingHelper}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                      >
                        ✨ Ayúdame a responder
                      </button>
                    </div>
                    <textarea
                      id="pp-shared-desc"
                      rows={6}
                      value={editor.parentingPlanForm.sharedCustodyDescription}
                      onChange={(e) => {
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          sharedCustodyDescription: e.target.value,
                        }));
                        editor.setParentingValidationError(null);
                      }}
                      placeholder="Detalla horarios entre semana, fines de semana, vacaciones, traslados y fechas especiales — o pulsa '✨ Ayúdame a responder'..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed text-slate-900"
                    />
                  </div>
                </div>
              )}

              {editor.parentingStep === 3 && (
                <div className="space-y-3.5">
                  <h2 className="text-sm font-bold text-slate-900">
                    Paso 3: Comunicación y Resolución de Conflictos
                  </h2>
                  <div>
                    <label htmlFor="pp-decision" className="mb-1 block text-xs font-medium text-slate-700">
                      Protocolo de toma de decisiones *
                    </label>
                    <input
                      id="pp-decision"
                      type="text"
                      value={editor.parentingPlanForm.decisionMakingProtocol}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          decisionMakingProtocol: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pp-comm" className="mb-1 block text-xs font-medium text-slate-700">
                      Canal de comunicación parental
                    </label>
                    <input
                      id="pp-comm"
                      type="text"
                      value={editor.parentingPlanForm.communicationChannel}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          communicationChannel: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pp-dispute" className="mb-1 block text-xs font-medium text-slate-700">
                      Mecanismo de resolución de controversias *
                    </label>
                    <select
                      id="pp-dispute"
                      value={editor.parentingPlanForm.disputeResolutionMethod}
                      onChange={(e) =>
                        editor.setParentingPlanForm((p) => ({
                          ...p,
                          disputeResolutionMethod: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Mediación familiar certificada previa a cualquier acción judicial">
                        Mediación familiar certificada previa a acción judicial
                      </option>
                      <option value="Coordinador parental designado por mutuo acuerdo">
                        Coordinador parental designado por mutuo acuerdo
                      </option>
                      <option value="Arbitraje familiar especializado">
                        Arbitraje familiar especializado
                      </option>
                    </select>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
                    <CheckCircle2 className="mr-1 inline h-4 w-4" aria-hidden="true" />
                    Todos los pasos completados. Ya puedes revisar, editar o firmar el Plan de
                    Crianza en el panel derecho.
                  </div>
                </div>
              )}

              {/* Controles de navegación del wizard */}
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={editor.parentingStep === 1}
                  onClick={editor.prevParentingStep}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Anterior
                </button>
                {editor.parentingStep < 3 ? (
                  <button
                    type="button"
                    onClick={editor.nextParentingStep}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Siguiente
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700">
                    Cuestionario validado ✓
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* TRÁMITE C: AUTORIZACIÓN TEMPORAL DE VIAJE PARA MENORES     */}
          {/* ========================================================== */}
          {editor.activeTemplateType === 'travel_auth' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                Datos del Permiso Temporal de Viaje (RF-R04)
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ta-minor" className="mb-1 block text-xs font-medium text-slate-700">
                    Nombre del menor
                  </label>
                  <input
                    id="ta-minor"
                    type="text"
                    value={editor.travelAuthForm.minorName}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, minorName: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ta-minor-doc" className="mb-1 block text-xs font-medium text-slate-700">
                    Pasaporte / ID del menor
                  </label>
                  <input
                    id="ta-minor-doc"
                    type="text"
                    value={editor.travelAuthForm.minorDocumentId}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, minorDocumentId: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ta-auth-parent" className="mb-1 block text-xs font-medium text-slate-700">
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ta-companion" className="mb-1 block text-xs font-medium text-slate-700">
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ta-relation" className="mb-1 block text-xs font-medium text-slate-700">
                    Vínculo con el menor
                  </label>
                  <input
                    id="ta-relation"
                    type="text"
                    value={editor.travelAuthForm.companionRelation}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, companionRelation: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ta-dest" className="mb-1 block text-xs font-medium text-slate-700">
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ta-dep" className="mb-1 block text-xs font-medium text-slate-700">
                    Fecha de salida
                  </label>
                  <input
                    id="ta-dep"
                    type="date"
                    value={editor.travelAuthForm.departureDate}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, departureDate: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ta-ret" className="mb-1 block text-xs font-medium text-slate-700">
                    Fecha de regreso
                  </label>
                  <input
                    id="ta-ret"
                    type="date"
                    value={editor.travelAuthForm.returnDate}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, returnDate: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ta-lodging" className="mb-1 block text-xs font-medium text-slate-700">
                    Hospedaje y teléfono de emergencia
                  </label>
                  <input
                    id="ta-lodging"
                    type="text"
                    value={editor.travelAuthForm.lodgingAddress}
                    onChange={(e) =>
                      editor.setTravelAuthForm((p) => ({ ...p, lodgingAddress: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>

                {/* Autorización médica temporal */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={editor.travelAuthForm.includeMedicalAuth}
                      onChange={(e) =>
                        editor.setTravelAuthForm((p) => ({
                          ...p,
                          includeMedicalAuth: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Incluir cláusula de Autorización Médica Temporal de Urgencia
                  </label>
                  {editor.travelAuthForm.includeMedicalAuth && (
                    <div className="mt-2">
                      <label htmlFor="ta-med-notes" className="sr-only">
                        Observaciones médicas
                      </label>
                      <textarea
                        id="ta-med-notes"
                        rows={2}
                        value={editor.travelAuthForm.medicalNotes}
                        onChange={(e) =>
                          editor.setTravelAuthForm((p) => ({ ...p, medicalNotes: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* PANEL DERECHO: VISTA PREVIA EN VIVO, EDITOR AVANZADO, EXPORTACIÓN Y FIRMA */}
        <section
          aria-label="Vista previa y acciones del documento legal"
          className="space-y-4 lg:col-span-7"
        >
          {/* Barra de acciones transversales del Módulo 1 */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!activeActor.canEditDocuments}
                onClick={editor.toggleAdvancedEditor}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                  editor.isAdvancedEditorOpen
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {editor.isExportingPdf ? 'Generando...' : '.PDF'}
              </button>

              <button
                type="button"
                onClick={editor.exportDocx}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                .DOCX
              </button>
            </div>

            <button
              type="button"
              disabled={!activeActor.canSignDocuments}
              onClick={() => signature.openSignatureModal(activeActor.name)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              Formalizar y Firmar Documento
            </button>
          </div>

          {/* Banner post-firma + Botón de transferencia directa a Bóveda Cifrada */}
          {editor.currentSignature && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-emerald-950">
                      Documento firmado electrónicamente por {editor.currentSignature.signerName}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-emerald-800">
                      Nomenclatura CobraTEK: {editor.suggestedFileName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSyncingVault}
                  onClick={handleSendToVault}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
                >
                  <CloudUpload className="h-4 w-4" aria-hidden="true" />
                  {isSyncingVault
                    ? 'Sincronizando vía API...'
                    : 'Enviar a Bóveda Cifrada (Sincronización API)'}
                </button>
              </div>

              {vaultSyncReceipt && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-emerald-900">
                      ✓ Archivado en {vaultSyncReceipt.vaultPath} ({vaultSyncReceipt.source})
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">
                      ID: {vaultSyncReceipt.requestId} · {vaultSyncReceipt.transport} ·{' '}
                      {vaultSyncReceipt.encryption}
                    </p>
                  </div>
                  <Link
                    to="/vault"
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Abrir en Bóveda →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Barra de herramientas del Editor Avanzado (RF-R05) */}
          {editor.isAdvancedEditorOpen && (
            <div
              role="toolbar"
              aria-label="Herramientas de formato de texto enriquecido"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2"
            >
              <span className="mr-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Editor enriquecido:
              </span>
              <button
                type="button"
                onClick={() => handleFormatCommand('bold')}
                aria-label="Negrita"
                className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
              >
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleFormatCommand('italic')}
                aria-label="Cursiva"
                className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
              >
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleFormatCommand('underline')}
                aria-label="Subrayado"
                className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
              >
                <Underline className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleFormatCommand('insertUnorderedList')}
                aria-label="Lista con viñetas"
                className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <span className="ml-auto text-[11px] text-slate-500">
                Haz clic sobre el documento para editar directamente
              </span>
            </div>
          )}

          {/* Lienzo de Documento en Vivo o Editor Enriquecido */}
          <article aria-label="Vista previa del documento en vivo" className="document-paper min-h-[540px]">
            {editor.isAdvancedEditorOpen ? (
              <div
                ref={richEditorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={(e) => editor.setCustomHtml(e.currentTarget.innerHTML)}
                aria-label="Editor avanzado de texto enriquecido del documento"
                className="min-h-[480px] rounded-lg border border-dashed border-blue-300 p-2 focus:outline-none"
              />
            ) : (
              <div dangerouslySetInnerHTML={{ __html: editor.finalDocumentHtml }} />
            )}
          </article>
        </section>
      </div>

      {/* Modal de Firma Electrónica (RF-R09) */}
      <SignatureModal
        isOpen={signature.isSignatureModalOpen}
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

      {/* Modal Asistente "✨ Ayúdame a responder" (RF-R03) */}
      <CoParentingHelperModal
        isOpen={assistant.isCoParentingHelperOpen}
        isThinking={assistant.isHelperThinking}
        questions={assistant.coParentingQuestions}
        answers={assistant.helperAnswers}
        onSelectAnswer={assistant.setHelperAnswer}
        onClose={assistant.closeCoParentingHelper}
        onConfirmClause={handleApplyCoParentingClause}
      />
    </main>
  );
};
