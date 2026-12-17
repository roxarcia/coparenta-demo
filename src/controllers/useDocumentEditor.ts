/**
 * CoParenta by CobraTEK — Controlador: useDocumentEditor
 * Cuestionarios por secciones separadas (primer progenitor, segundo progenitor, menor,
 * cálculo/inventario y condiciones finales) con validación en vivo y bloqueo automático
 * del botón Continuar hasta completar y validar los campos requeridos.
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
import {
  validateCurrencyValue,
  validateDecimalRange,
  validateIntegerRange,
  validatePhoneValue,
} from '../utils/fieldValidation';

const MAX_PROOF_ATTACHMENTS = 5;

const STEP_TITLES_BY_TYPE: Record<LegalTemplateType, string[]> = {
  manutencion: [
    'Datos del primer progenitor (Custodio)',
    'Datos del segundo progenitor (Obligado)',
    'Datos del menor',
    'Cálculo de cuota y comprobantes',
    'Condiciones de pago y acuerdos',
  ],
  'permiso-viaje': [
    'Datos del progenitor autorizante',
    'Datos del menor',
    'Datos del acompañante',
    'Itinerario del viaje',
    'Autorización médica y notas',
  ],
  'distribucion-bienes': [
    'Datos de la primera parte (Parte A)',
    'Datos de la segunda parte (Parte B)',
    'Jurisdicción y vigencia',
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
        Boolean(childSupportForm.custodialParentId.trim()),
        Boolean(childSupportForm.jurisdiction.trim()),
        Boolean(childSupportForm.obligatedParentName.trim()),
        Boolean(childSupportForm.obligatedParentId.trim()),
        Boolean(childSupportForm.minorName.trim()),
        Boolean(childSupportForm.minorAge.trim()) &&
          !validateIntegerRange(childSupportForm.minorAge, 0, 25, 'La edad'),
        Boolean(childSupportForm.custodialParentIncome.trim()) &&
          !validateCurrencyValue(childSupportForm.custodialParentIncome),
        Boolean(childSupportForm.obligatedParentIncome.trim()) &&
          !validateCurrencyValue(childSupportForm.obligatedParentIncome),
        childSupportForm.proofAttachments.length > 0,
        Boolean(childSupportForm.paymentDayOfMonth.trim()) &&
          !validateIntegerRange(childSupportForm.paymentDayOfMonth, 1, 28, 'El día de pago'),
        Boolean(childSupportForm.paymentMethod.trim()),
      ];
      return Math.min(95, Math.round((checks.filter(Boolean).length / checks.length) * 100));
    }
    if (activeTemplateType === 'permiso-viaje') {
      const checks = [
        Boolean(travelAuthForm.authorizingParentName.trim()),
        Boolean(travelAuthForm.authorizingParentId.trim()),
        Boolean(travelAuthForm.minorName.trim()),
        Boolean(travelAuthForm.minorDocumentId.trim()),
        Boolean(travelAuthForm.travelingCompanionName.trim()),
        Boolean(travelAuthForm.companionRelation.trim()),
        Boolean(travelAuthForm.companionDocumentId.trim()),
        Boolean(travelAuthForm.destinationCountryCity.trim()),
        Boolean(travelAuthForm.departureDate.trim()),
        Boolean(travelAuthForm.returnDate.trim()) &&
          (!travelAuthForm.departureDate || travelAuthForm.returnDate >= travelAuthForm.departureDate),
        Boolean(travelAuthForm.emergencyPhone.trim()) &&
          !validatePhoneValue(travelAuthForm.emergencyPhone),
        !travelAuthForm.includeMedicalAuth || Boolean(travelAuthForm.medicalNotes.trim()),
      ];
      return Math.min(95, Math.round((checks.filter(Boolean).length / checks.length) * 100));
    }
    const checks = [
      Boolean(assetDistributionForm.partyAName.trim()),
      Boolean(assetDistributionForm.partyAId.trim()),
      Boolean(assetDistributionForm.partyBName.trim()),
      Boolean(assetDistributionForm.partyBId.trim()),
      Boolean(assetDistributionForm.jurisdiction.trim()),
      Boolean(assetDistributionForm.effectiveDate.trim()),
      assetDistributionCalc.hasValues || Boolean(assetDistributionForm.otherAssetsDescription.trim()),
      Boolean(assetDistributionForm.adjudicationDescription.trim()),
    ];
    return Math.min(95, Math.round((checks.filter(Boolean).length / checks.length) * 100));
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
            !childSupportForm.custodialParentId.trim() ||
            !childSupportForm.jurisdiction.trim()
          ) {
            return 'Completa el nombre, documento de identidad y jurisdicción del primer progenitor.';
          }
        }
        if (step === 2) {
          if (
            !childSupportForm.obligatedParentName.trim() ||
            !childSupportForm.obligatedParentId.trim()
          ) {
            return 'Completa el nombre y documento de identidad del segundo progenitor.';
          }
        }
        if (step === 3) {
          if (!childSupportForm.minorName.trim() || !childSupportForm.minorAge.trim()) {
            return 'Completa el nombre y la edad del menor.';
          }
          const ageErr = validateIntegerRange(childSupportForm.minorAge, 0, 25, 'La edad');
          if (ageErr) return ageErr;
        }
        if (step === 4) {
          if (
            !childSupportForm.custodialParentIncome.trim() ||
            !childSupportForm.obligatedParentIncome.trim()
          ) {
            return 'Ingresa los ingresos mensuales de ambos progenitores.';
          }
          const moneyErr =
            validateCurrencyValue(childSupportForm.custodialParentIncome) ||
            validateCurrencyValue(childSupportForm.obligatedParentIncome) ||
            validateCurrencyValue(childSupportForm.schoolExpense) ||
            validateCurrencyValue(childSupportForm.healthInsuranceExpense);
          if (moneyErr) return moneyErr;
          if (!childSupportCalc.hasIncomeData) {
            return 'Los ingresos combinados deben ser mayores a 0.';
          }
          if (childSupportForm.proofAttachments.length === 0) {
            return 'Adjunta al menos un comprobante de ingresos o de pago de gastos.';
          }
        }
        if (step === 5) {
          if (!childSupportForm.paymentDayOfMonth.trim()) {
            return 'Indica el día límite de pago mensual.';
          }
          const dayErr = validateIntegerRange(
            childSupportForm.paymentDayOfMonth,
            1,
            28,
            'El día de pago'
          );
          if (dayErr) return dayErr;
          if (!childSupportForm.paymentMethod.trim()) {
            return 'Especifica el método de pago acordado.';
          }
        }
      } else if (activeTemplateType === 'permiso-viaje') {
        if (step === 1) {
          if (
            !travelAuthForm.authorizingParentName.trim() ||
            !travelAuthForm.authorizingParentId.trim()
          ) {
            return 'Completa el nombre y documento de identidad del progenitor autorizante.';
          }
        }
        if (step === 2) {
          if (!travelAuthForm.minorName.trim() || !travelAuthForm.minorDocumentId.trim()) {
            return 'Completa el nombre completo y pasaporte o documento del menor.';
          }
        }
        if (step === 3) {
          if (
            !travelAuthForm.travelingCompanionName.trim() ||
            !travelAuthForm.companionRelation.trim() ||
            !travelAuthForm.companionDocumentId.trim()
          ) {
            return 'Completa los datos y documento del acompañante responsable.';
          }
        }
        if (step === 4) {
          if (
            !travelAuthForm.destinationCountryCity.trim() ||
            !travelAuthForm.departureDate.trim() ||
            !travelAuthForm.returnDate.trim() ||
            !travelAuthForm.emergencyPhone.trim()
          ) {
            return 'Completa destino, fechas del viaje y teléfono de emergencia.';
          }
          if (travelAuthForm.returnDate < travelAuthForm.departureDate) {
            return 'La fecha de regreso no puede ser anterior a la fecha de salida.';
          }
          const phoneErr = validatePhoneValue(travelAuthForm.emergencyPhone);
          if (phoneErr) return phoneErr;
        }
        if (step === 5) {
          if (travelAuthForm.includeMedicalAuth && !travelAuthForm.medicalNotes.trim()) {
            return 'Describe las indicaciones médicas o usa "Ayúdame a responder".';
          }
        }
      } else if (activeTemplateType === 'distribucion-bienes') {
        if (step === 1) {
          if (
            !assetDistributionForm.partyAName.trim() ||
            !assetDistributionForm.partyAId.trim()
          ) {
            return 'Completa el nombre y documento de identidad de la primera parte.';
          }
        }
        if (step === 2) {
          if (
            !assetDistributionForm.partyBName.trim() ||
            !assetDistributionForm.partyBId.trim()
          ) {
            return 'Completa el nombre y documento de identidad de la segunda parte.';
          }
        }
        if (step === 3) {
          if (
            !assetDistributionForm.jurisdiction.trim() ||
            !assetDistributionForm.effectiveDate.trim()
          ) {
            return 'Completa la jurisdicción y la fecha de vigencia.';
          }
        }
        if (step === 4) {
          const moneyErr =
            validateCurrencyValue(assetDistributionForm.realEstateValue) ||
            validateCurrencyValue(assetDistributionForm.financialAssetsValue) ||
            validateCurrencyValue(assetDistributionForm.vehiclesAndMovablesValue) ||
            validateCurrencyValue(assetDistributionForm.mortgageDebtValue) ||
            validateCurrencyValue(assetDistributionForm.otherDebtsValue);
          if (moneyErr) return moneyErr;
          const pctErr = validateDecimalRange(
            assetDistributionForm.partyASharePercent,
            0,
            100,
            'El porcentaje'
          );
          if (pctErr) return pctErr;
          if (
            !assetDistributionCalc.hasValues &&
            !assetDistributionForm.otherAssetsDescription.trim()
          ) {
            return 'Registra al menos un activo o pasivo en el inventario común.';
          }
        }
        if (step === 5) {
          if (!assetDistributionForm.adjudicationDescription.trim()) {
            return 'Describe las condiciones de adjudicación o usa "Ayúdame a responder".';
          }
        }
      }
      return null;
    },
    [
      activeTemplateType,
      assetDistributionCalc.hasValues,
      assetDistributionForm,
      childSupportCalc.hasIncomeData,
      childSupportForm,
      travelAuthForm,
    ]
  );

  const isCurrentStepValid = useMemo(
    () => validateStep(currentStep) === null,
    [currentStep, validateStep]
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
    isCurrentStepValid,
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
