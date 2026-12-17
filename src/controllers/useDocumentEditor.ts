/**
 * CoParenta by CobraTEK — Controlador: useDocumentEditor
 * Gestiona el cuestionario paso a paso (3 pasos) para los 3 documentos:
 *  - Manutención Infantil (`/crear-documento/manutencion`)
 *  - Permiso de Viaje (`/crear-documento/permiso-viaje`)
 *  - Distribución de Bienes (`/crear-documento/distribucion-bienes`)
 *
 * Todos los campos inician 100% vacíos; las acciones de edición avanzada, descarga,
 * firma y guardado permanecen bloqueadas hasta finalizar el cuestionario.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  EMPTY_ASSET_DISTRIBUTION_FORM,
  EMPTY_CHILD_SUPPORT_FORM,
  EMPTY_TRAVEL_AUTH_FORM,
  LEGAL_TEMPLATES,
} from '../models/pilotData';
import {
  AssetDistributionFormData,
  ChildSupportFormData,
  DocumentItem,
  LegalTemplate,
  LegalTemplateType,
  ProofAttachment,
  SignaturePayload,
  TravelAuthFormData,
} from '../models/types';
import {
  buildCobraTekFileName,
  buildSignatureStampHtml,
  calculateAssetDistribution,
  calculateChildSupport,
  exportHtmlToDocx,
  exportHtmlToPdf,
  generateAssetDistributionDocumentHtml,
  generateChildSupportDocumentHtml,
  generateTravelAuthDocumentHtml,
} from '../utils/documentExport';

const MAX_PROOF_ATTACHMENTS = 5;

const STEP_TITLES_BY_TYPE: Record<LegalTemplateType, string[]> = {
  manutencion: [
    'Datos de los progenitores',
    'Datos del menor',
    'Cálculo de cuota y comprobantes',
    'Condiciones de pago y acuerdos',
  ],
  'permiso-viaje': [
    'Datos del progenitor autorizante',
    'Datos del menor',
    'Acompañante e itinerario',
    'Autorización médica y notas',
  ],
  'distribucion-bienes': [
    'Datos de las partes y vigencia',
    'Inventario de activos y pasivos',
    'Condiciones de adjudicación',
  ],
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function useDocumentEditor(
  initialType: LegalTemplateType,
  existingDocument?: DocumentItem | null
) {
  const [activeTemplateType, setActiveTemplateType] =
    useState<LegalTemplateType>(initialType);
  const [editingDocumentId, setEditingDocumentId] = useState<string | null>(
    existingDocument?.id || null
  );

  const [childSupportForm, setChildSupportForm] = useState<ChildSupportFormData>(
    EMPTY_CHILD_SUPPORT_FORM
  );
  const [travelAuthForm, setTravelAuthForm] = useState<TravelAuthFormData>(
    EMPTY_TRAVEL_AUTH_FORM
  );
  const [assetDistributionForm, setAssetDistributionForm] =
    useState<AssetDistributionFormData>(EMPTY_ASSET_DISTRIBUTION_FORM);

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isCompleted, setIsCompleted] = useState<boolean>(Boolean(existingDocument?.id));
  const [stepValidationError, setStepValidationError] = useState<string | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);

  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [isAdvancedEditorOpen, setIsAdvancedEditorOpen] = useState<boolean>(false);
  const [customHtml, setCustomHtml] = useState<string | null>(null);
  const [currentSignature, setCurrentSignature] = useState<SignaturePayload | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  const stepTitles = STEP_TITLES_BY_TYPE[activeTemplateType];
  const totalSteps = stepTitles.length;

  // Sincronizar cuando cambia el parámetro :tipo de la ruta o se abre un documento para editar
  useEffect(() => {
    setActiveTemplateType(initialType);
    setIsAdvancedEditorOpen(false);
    setCurrentSignature(null);
    setStepValidationError(null);
    setProofError(null);

    if (existingDocument && existingDocument.id) {
      setEditingDocumentId(existingDocument.id);
      setIsCompleted(true);
      setCurrentStep(STEP_TITLES_BY_TYPE[initialType].length);
      const data = existingDocument.form_data;
      if (data && initialType === 'manutencion') {
        setChildSupportForm({
          ...EMPTY_CHILD_SUPPORT_FORM,
          ...(data as Partial<ChildSupportFormData>),
          proofAttachments: Array.isArray((data as Partial<ChildSupportFormData>).proofAttachments)
            ? ((data as Partial<ChildSupportFormData>).proofAttachments as ProofAttachment[])
            : [],
        });
        setCustomHtml(null);
      } else if (data && initialType === 'permiso-viaje') {
        setTravelAuthForm({
          ...EMPTY_TRAVEL_AUTH_FORM,
          ...(data as Partial<TravelAuthFormData>),
        });
        setCustomHtml(null);
      } else if (data && initialType === 'distribucion-bienes') {
        setAssetDistributionForm({
          ...EMPTY_ASSET_DISTRIBUTION_FORM,
          ...(data as Partial<AssetDistributionFormData>),
        });
        setCustomHtml(null);
      } else if (existingDocument.html_content) {
        setCustomHtml(existingDocument.html_content);
      }
    } else {
      setEditingDocumentId(null);
      setIsCompleted(false);
      setCurrentStep(1);
      setChildSupportForm(EMPTY_CHILD_SUPPORT_FORM);
      setTravelAuthForm(EMPTY_TRAVEL_AUTH_FORM);
      setAssetDistributionForm(EMPTY_ASSET_DISTRIBUTION_FORM);
      setCustomHtml(null);
    }
  }, [initialType, existingDocument]);

  const activeTemplate: LegalTemplate = useMemo(
    () => LEGAL_TEMPLATES.find((t) => t.type === activeTemplateType) || LEGAL_TEMPLATES[0],
    [activeTemplateType]
  );

  const childSupportCalc = useMemo(
    () => calculateChildSupport(childSupportForm),
    [childSupportForm]
  );

  const assetDistributionCalc = useMemo(
    () => calculateAssetDistribution(assetDistributionForm),
    [assetDistributionForm]
  );

  const generatedHtml = useMemo(() => {
    if (activeTemplateType === 'manutencion') {
      return generateChildSupportDocumentHtml(childSupportForm, childSupportCalc);
    }
    if (activeTemplateType === 'permiso-viaje') {
      return generateTravelAuthDocumentHtml(travelAuthForm);
    }
    return generateAssetDistributionDocumentHtml(
      assetDistributionForm,
      assetDistributionCalc
    );
  }, [
    activeTemplateType,
    assetDistributionCalc,
    assetDistributionForm,
    childSupportCalc,
    childSupportForm,
    travelAuthForm,
  ]);

  const baseDocumentHtml = customHtml ?? generatedHtml;

  const finalDocumentHtml = useMemo(() => {
    if (!currentSignature) return baseDocumentHtml;
    if (baseDocumentHtml.includes('data-coparenta-signature="true"')) {
      return baseDocumentHtml;
    }
    return `${baseDocumentHtml}${buildSignatureStampHtml(currentSignature)}`;
  }, [baseDocumentHtml, currentSignature]);

  const activeFormData = useMemo<Record<string, unknown>>(() => {
    if (activeTemplateType === 'manutencion') {
      return childSupportForm as unknown as Record<string, unknown>;
    }
    if (activeTemplateType === 'permiso-viaje') {
      return travelAuthForm as unknown as Record<string, unknown>;
    }
    return assetDistributionForm as unknown as Record<string, unknown>;
  }, [activeTemplateType, assetDistributionForm, childSupportForm, travelAuthForm]);

  const completionProgress = useMemo(() => {
    if (isCompleted) return 100;
    if (activeTemplateType === 'manutencion') {
      const checks = [
        Boolean(childSupportForm.custodialParentName.trim()),
        Boolean(childSupportForm.obligatedParentName.trim()),
        Boolean(childSupportForm.jurisdiction.trim()),
        Boolean(childSupportForm.minorName.trim()),
        Boolean(childSupportForm.minorAge.trim()),
        Boolean(childSupportForm.custodialParentIncome.trim()),
        Boolean(childSupportForm.obligatedParentIncome.trim()),
        childSupportForm.proofAttachments.length > 0,
        Boolean(childSupportForm.paymentDayOfMonth.trim()),
        Boolean(childSupportForm.paymentMethod.trim()),
      ];
      const filled = checks.filter(Boolean).length;
      return Math.min(95, Math.round((filled / checks.length) * 100));
    }
    if (activeTemplateType === 'permiso-viaje') {
      const checks = [
        Boolean(travelAuthForm.authorizingParentName.trim()),
        Boolean(travelAuthForm.minorName.trim()),
        Boolean(travelAuthForm.minorDocumentId.trim()),
        Boolean(travelAuthForm.travelingCompanionName.trim()),
        Boolean(travelAuthForm.companionRelation.trim()),
        Boolean(travelAuthForm.companionDocumentId.trim()),
        Boolean(travelAuthForm.destinationCountryCity.trim()),
        Boolean(travelAuthForm.departureDate.trim()),
        Boolean(travelAuthForm.returnDate.trim()),
        Boolean(travelAuthForm.emergencyPhone.trim()),
        !travelAuthForm.includeMedicalAuth || Boolean(travelAuthForm.medicalNotes.trim()),
      ];
      const filled = checks.filter(Boolean).length;
      return Math.min(95, Math.round((filled / checks.length) * 100));
    }
    const checks = [
      Boolean(assetDistributionForm.partyAName.trim()),
      Boolean(assetDistributionForm.partyBName.trim()),
      Boolean(assetDistributionForm.jurisdiction.trim()),
      Boolean(assetDistributionForm.effectiveDate.trim()),
      assetDistributionCalc.hasValues || Boolean(assetDistributionForm.otherAssetsDescription.trim()),
      Boolean(assetDistributionForm.adjudicationDescription.trim()),
    ];
    const filled = checks.filter(Boolean).length;
    return Math.min(95, Math.round((filled / checks.length) * 100));
  }, [
    activeTemplateType,
    assetDistributionCalc.hasValues,
    assetDistributionForm,
    childSupportForm,
    isCompleted,
    travelAuthForm,
  ]);

  const validateStep = useCallback(
    (step: number): string | null => {
      if (activeTemplateType === 'manutencion') {
        if (step === 1) {
          if (
            !childSupportForm.custodialParentName.trim() ||
            !childSupportForm.obligatedParentName.trim() ||
            !childSupportForm.jurisdiction.trim()
          ) {
            return 'Completa los nombres de ambos progenitores y la jurisdicción para continuar.';
          }
        }
        if (step === 2) {
          if (!childSupportForm.minorName.trim() || !childSupportForm.minorAge.trim()) {
            return 'Completa el nombre completo y la edad del menor para continuar.';
          }
        }
        if (step === 3) {
          const incA = Number(childSupportForm.custodialParentIncome);
          const incB = Number(childSupportForm.obligatedParentIncome);
          if (
            !childSupportForm.custodialParentIncome.trim() ||
            !childSupportForm.obligatedParentIncome.trim() ||
            Number.isNaN(incA) ||
            Number.isNaN(incB) ||
            incA + incB <= 0
          ) {
            return 'Ingresa los ingresos mensuales de ambos progenitores para calcular la cuota proporcional.';
          }
          if (childSupportForm.proofAttachments.length === 0) {
            return 'Adjunta al menos un comprobante de ingresos o de pago de gastos antes de continuar.';
          }
        }
        if (step === 4) {
          const day = Number(childSupportForm.paymentDayOfMonth);
          if (
            !childSupportForm.paymentDayOfMonth.trim() ||
            Number.isNaN(day) ||
            day < 1 ||
            day > 28
          ) {
            return 'Indica un día límite de pago válido entre 1 y 28.';
          }
          if (!childSupportForm.paymentMethod.trim()) {
            return 'Especifica el método de pago acordado para finalizar el documento.';
          }
        }
      } else if (activeTemplateType === 'permiso-viaje') {
        if (step === 1) {
          if (!travelAuthForm.authorizingParentName.trim()) {
            return 'Completa el nombre del progenitor que autoriza el viaje para continuar.';
          }
        }
        if (step === 2) {
          if (!travelAuthForm.minorName.trim() || !travelAuthForm.minorDocumentId.trim()) {
            return 'Completa el nombre completo y el pasaporte o documento de identidad del menor.';
          }
        }
        if (step === 3) {
          if (
            !travelAuthForm.travelingCompanionName.trim() ||
            !travelAuthForm.companionRelation.trim() ||
            !travelAuthForm.companionDocumentId.trim() ||
            !travelAuthForm.destinationCountryCity.trim() ||
            !travelAuthForm.departureDate.trim() ||
            !travelAuthForm.returnDate.trim() ||
            !travelAuthForm.emergencyPhone.trim()
          ) {
            return 'Completa los datos del acompañante, destino, fechas del viaje y teléfono de emergencia.';
          }
          if (travelAuthForm.returnDate < travelAuthForm.departureDate) {
            return 'La fecha de regreso no puede ser anterior a la fecha de salida.';
          }
        }
        if (step === 4) {
          if (travelAuthForm.includeMedicalAuth && !travelAuthForm.medicalNotes.trim()) {
            return 'Describe las indicaciones médicas o usa "Ayúdame a responder" para completar la cláusula médica.';
          }
        }
      } else if (activeTemplateType === 'distribucion-bienes') {
        if (step === 1) {
          if (
            !assetDistributionForm.partyAName.trim() ||
            !assetDistributionForm.partyBName.trim() ||
            !assetDistributionForm.jurisdiction.trim() ||
            !assetDistributionForm.effectiveDate.trim()
          ) {
            return 'Completa los nombres de ambas partes, la jurisdicción y la fecha de vigencia.';
          }
        }
        if (step === 2) {
          const pctStr = assetDistributionForm.partyASharePercent.trim();
          if (pctStr !== '') {
            const pct = Number(pctStr);
            if (Number.isNaN(pct) || pct < 0 || pct > 100) {
              return 'El porcentaje de la Parte A debe estar entre 0 y 100.';
            }
          }
          if (
            !assetDistributionCalc.hasValues &&
            !assetDistributionForm.otherAssetsDescription.trim()
          ) {
            return 'Registra al menos un activo o pasivo en el inventario común para continuar.';
          }
        }
        if (step === 3) {
          if (!assetDistributionForm.adjudicationDescription.trim()) {
            return 'Describe las condiciones de adjudicación y entrega o usa "Ayúdame a responder".';
          }
        }
      }
      return null;
    },
    [
      activeTemplateType,
      assetDistributionCalc.hasValues,
      assetDistributionForm,
      childSupportForm,
      travelAuthForm,
    ]
  );

  const goToNextStep = useCallback(() => {
    const err = validateStep(currentStep);
    if (err) {
      setStepValidationError(err);
      return false;
    }
    setStepValidationError(null);
    setCurrentStep((prev) => Math.min(totalSteps, prev + 1));
    return true;
  }, [currentStep, totalSteps, validateStep]);

  const goToPrevStep = useCallback(() => {
    setStepValidationError(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
  }, []);

  const completeQuestionnaire = useCallback(() => {
    const err = validateStep(currentStep);
    if (err) {
      setStepValidationError(err);
      return false;
    }
    setStepValidationError(null);
    setIsCompleted(true);
    setShowPreview(true);
    return true;
  }, [currentStep, validateStep]);

  const reopenQuestionnaire = useCallback(() => {
    setIsAdvancedEditorOpen(false);
    setIsCompleted(false);
    setStepValidationError(null);
  }, []);

  const addProofAttachments = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    // Copia síncrona antes de que e.target.value = '' vacíe el FileList vivo del DOM
    const incoming = Array.from(files);
    setProofError(null);

    setChildSupportForm((prev) => {
      const existing = prev.proofAttachments || [];
      if (existing.length + incoming.length > MAX_PROOF_ATTACHMENTS) {
        setProofError(
          `Puedes adjuntar un máximo de ${MAX_PROOF_ATTACHMENTS} comprobantes por cálculo.`
        );
        return prev;
      }

      const added: ProofAttachment[] = incoming.map((file, idx) => ({
        id: `proof-${Date.now()}-${idx}`,
        name: file.name,
        sizeLabel: formatFileSize(file.size),
        category: file.type || 'Documento adjunto',
        uploadedAt: new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));

      return {
        ...prev,
        proofAttachments: [...existing, ...added],
      };
    });
  }, []);

  const removeProofAttachment = useCallback((id: string) => {
    setProofError(null);
    setChildSupportForm((prev) => ({
      ...prev,
      proofAttachments: (prev.proofAttachments || []).filter((item) => item.id !== id),
    }));
  }, []);

  const togglePreview = useCallback(() => {
    setShowPreview((prev) => !prev);
  }, []);

  const toggleAdvancedEditor = useCallback(() => {
    if (!isCompleted) return;
    setShowPreview(true);
    setIsAdvancedEditorOpen((prev) => {
      const next = !prev;
      if (next && !customHtml) {
        setCustomHtml(generatedHtml);
      }
      return next;
    });
  }, [customHtml, generatedHtml, isCompleted]);

  const attachSignatureToCurrent = useCallback((signature: SignaturePayload) => {
    setCurrentSignature(signature);
  }, []);

  const suggestedFileName = useMemo(() => {
    const suffix = currentSignature ? 'Firmado' : 'Borrador';
    return buildCobraTekFileName(activeTemplate.fileSlug, 'v1', suffix);
  }, [activeTemplate.fileSlug, currentSignature]);

  const exportPdf = useCallback(async () => {
    if (!isCompleted) return;
    setIsExportingPdf(true);
    try {
      await exportHtmlToPdf(finalDocumentHtml, suggestedFileName);
    } finally {
      setIsExportingPdf(false);
    }
  }, [finalDocumentHtml, isCompleted, suggestedFileName]);

  const exportDocx = useCallback(() => {
    if (!isCompleted) return;
    exportHtmlToDocx(finalDocumentHtml, suggestedFileName);
  }, [finalDocumentHtml, isCompleted, suggestedFileName]);

  return {
    templates: LEGAL_TEMPLATES,
    activeTemplateType,
    activeTemplate,
    editingDocumentId,
    setEditingDocumentId,
    childSupportForm,
    setChildSupportForm,
    childSupportCalc,
    travelAuthForm,
    setTravelAuthForm,
    assetDistributionForm,
    setAssetDistributionForm,
    assetDistributionCalc,
    activeFormData,
    currentStep,
    totalSteps,
    stepTitles,
    completionProgress,
    isCompleted,
    stepValidationError,
    setStepValidationError,
    goToNextStep,
    goToPrevStep,
    completeQuestionnaire,
    reopenQuestionnaire,
    proofError,
    maxProofAttachments: MAX_PROOF_ATTACHMENTS,
    addProofAttachments,
    removeProofAttachment,
    showPreview,
    setShowPreview,
    togglePreview,
    isAdvancedEditorOpen,
    toggleAdvancedEditor,
    baseDocumentHtml,
    finalDocumentHtml,
    setCustomHtml,
    currentSignature,
    attachSignatureToCurrent,
    suggestedFileName,
    isExportingPdf,
    exportPdf,
    exportDocx,
  };
}
