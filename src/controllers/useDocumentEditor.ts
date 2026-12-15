/**
 * CoParenta (CobraTEK) — Controlador: useDocumentEditor
 * Gestiona la selección de trámites legales, cuestionarios guiados con validación
 * obligatoria (RNF-05), vista previa en vivo, editor enriquecido (RF-R05) y
 * exportación real a PDF y DOCX (RNF-06).
 */

import { useCallback, useMemo, useState } from 'react';
import {
  INITIAL_PARENTING_PLAN_DATA,
  INITIAL_TRAVEL_AUTH_DATA,
  LEGAL_TEMPLATES,
  PILOT_CHILD_SUPPORT_DATA,
} from '../models/pilotData';
import {
  ChildSupportFormData,
  LegalTemplate,
  LegalTemplateType,
  ParentingPlanFormData,
  SignaturePayload,
  TravelAuthFormData,
} from '../models/types';
import {
  buildCobraTekFileName,
  buildSignatureStampHtml,
  calculateChildSupport,
  exportHtmlToDocx,
  exportHtmlToPdf,
  generateChildSupportDocumentHtml,
  generateParentingPlanDocumentHtml,
  generateTravelAuthDocumentHtml,
} from '../utils/documentExport';

export function useDocumentEditor() {
  const [activeTemplateType, setActiveTemplateType] = useState<LegalTemplateType>('child_support');

  // Estados de formularios de los 3 trámites
  const [childSupportForm, setChildSupportForm] = useState<ChildSupportFormData>({
    custodialParentName: 'Carlos Mendoza',
    custodialParentIncome: 0,
    obligatedParentName: 'Valeria Rivas',
    obligatedParentIncome: 0,
    minorName: 'Luis Mateo Mendoza Rivas',
    minorAge: 8,
    schoolExpense: 0,
    healthInsuranceExpense: 0,
    jurisdiction: 'Jurisdicción Familiar Metropolitana',
    paymentDayOfMonth: 5,
    paymentMethod: 'Transferencia bancaria verificable a cuenta designada',
  });
  const [childSupportAssembled, setChildSupportAssembled] = useState(false);

  const [parentingPlanForm, setParentingPlanForm] = useState<ParentingPlanFormData>(
    INITIAL_PARENTING_PLAN_DATA
  );
  const [parentingStep, setParentingStep] = useState<number>(1);
  const [parentingValidationError, setParentingValidationError] = useState<string | null>(null);

  const [travelAuthForm, setTravelAuthForm] = useState<TravelAuthFormData>(
    INITIAL_TRAVEL_AUTH_DATA
  );

  // Estado del editor avanzado (RF-R05) y firma aplicada
  const [isAdvancedEditorOpen, setIsAdvancedEditorOpen] = useState(false);
  const [customHtmlMap, setCustomHtmlMap] = useState<Partial<Record<LegalTemplateType, string>>>({});
  const [signatureMap, setSignatureMap] = useState<Partial<Record<LegalTemplateType, SignaturePayload>>>({});
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const activeTemplate: LegalTemplate = useMemo(
    () =>
      LEGAL_TEMPLATES.find((t) => t.type === activeTemplateType) || LEGAL_TEMPLATES[0],
    [activeTemplateType]
  );

  const childSupportCalc = useMemo(
    () => calculateChildSupport(childSupportForm),
    [childSupportForm]
  );

  const generatedHtml = useMemo(() => {
    if (activeTemplateType === 'child_support') {
      return generateChildSupportDocumentHtml(childSupportForm, childSupportCalc);
    }
    if (activeTemplateType === 'parenting_plan') {
      return generateParentingPlanDocumentHtml(parentingPlanForm);
    }
    return generateTravelAuthDocumentHtml(travelAuthForm);
  }, [activeTemplateType, childSupportForm, childSupportCalc, parentingPlanForm, travelAuthForm]);

  const currentSignature = signatureMap[activeTemplateType] || null;

  const baseDocumentHtml = customHtmlMap[activeTemplateType] ?? generatedHtml;

  const finalDocumentHtml = useMemo(() => {
    if (!currentSignature) return baseDocumentHtml;
    if (baseDocumentHtml.includes('data-coparenta-signature="true"')) {
      return baseDocumentHtml;
    }
    return `${baseDocumentHtml}${buildSignatureStampHtml(currentSignature)}`;
  }, [baseDocumentHtml, currentSignature]);

  const selectTemplate = useCallback((type: LegalTemplateType) => {
    setActiveTemplateType(type);
    setIsAdvancedEditorOpen(false);
    setParentingValidationError(null);
  }, []);

  const loadPilotChildSupport = useCallback(() => {
    setChildSupportForm(PILOT_CHILD_SUPPORT_DATA);
    setCustomHtmlMap((prev) => {
      const next = { ...prev };
      delete next.child_support;
      return next;
    });
  }, []);

  const assembleChildSupportDraft = useCallback(() => {
    setChildSupportAssembled(true);
    setCustomHtmlMap((prev) => {
      const next = { ...prev };
      delete next.child_support;
      return next;
    });
  }, []);

  // Validación obligatoria por paso del Plan de Crianza (RNF-05)
  const validateParentingStep = useCallback(
    (step: number): string | null => {
      if (step === 1) {
        if (!parentingPlanForm.custodialParentName.trim()) {
          return 'Campo obligatorio: ingresa el nombre del Progenitor Custodio.';
        }
        if (!parentingPlanForm.nonCustodialParentName.trim()) {
          return 'Campo obligatorio: ingresa el nombre del Segundo Progenitor.';
        }
        if (!parentingPlanForm.minorName.trim()) {
          return 'Campo obligatorio: ingresa el nombre completo del menor.';
        }
        if (!parentingPlanForm.effectiveDate.trim()) {
          return 'Campo obligatorio: selecciona la fecha de entrada en vigencia del plan.';
        }
      }
      if (step === 2) {
        if (!parentingPlanForm.legalCustodyType.trim() || !parentingPlanForm.physicalCustodyType.trim()) {
          return 'Campo obligatorio: selecciona las modalidades de custodia legal y física.';
        }
        if (parentingPlanForm.sharedCustodyDescription.trim().length < 25) {
          return 'Campo crítico requerido: describe el acuerdo de custodia física compartida (o utiliza "✨ Ayúdame a responder").';
        }
      }
      if (step === 3) {
        if (!parentingPlanForm.decisionMakingProtocol.trim() || !parentingPlanForm.disputeResolutionMethod.trim()) {
          return 'Campo obligatorio: define el protocolo de decisiones y resolución de conflictos.';
        }
      }
      return null;
    },
    [parentingPlanForm]
  );

  const nextParentingStep = useCallback(() => {
    const err = validateParentingStep(parentingStep);
    if (err) {
      setParentingValidationError(err);
      return false;
    }
    setParentingValidationError(null);
    setParentingStep((prev) => Math.min(3, prev + 1));
    return true;
  }, [parentingStep, validateParentingStep]);

  const prevParentingStep = useCallback(() => {
    setParentingValidationError(null);
    setParentingStep((prev) => Math.max(1, prev - 1));
  }, []);

  const setCustomHtml = useCallback(
    (html: string) => {
      setCustomHtmlMap((prev) => ({ ...prev, [activeTemplateType]: html }));
    },
    [activeTemplateType]
  );

  const toggleAdvancedEditor = useCallback(() => {
    setIsAdvancedEditorOpen((prev) => {
      const next = !prev;
      if (next && !customHtmlMap[activeTemplateType]) {
        setCustomHtmlMap((curr) => ({ ...curr, [activeTemplateType]: generatedHtml }));
      }
      return next;
    });
  }, [activeTemplateType, customHtmlMap, generatedHtml]);

  const attachSignatureToCurrent = useCallback(
    (signature: SignaturePayload) => {
      setSignatureMap((prev) => ({ ...prev, [activeTemplateType]: signature }));
    },
    [activeTemplateType]
  );

  const suggestedFileName = useMemo(() => {
    const suffix = currentSignature ? 'Firmado' : 'Borrador';
    return buildCobraTekFileName(activeTemplate.fileSlug, 'v1', suffix);
  }, [activeTemplate.fileSlug, currentSignature]);

  const exportPdf = useCallback(async () => {
    setIsExportingPdf(true);
    try {
      await exportHtmlToPdf(finalDocumentHtml, suggestedFileName);
    } finally {
      setIsExportingPdf(false);
    }
  }, [finalDocumentHtml, suggestedFileName]);

  const exportDocx = useCallback(() => {
    exportHtmlToDocx(finalDocumentHtml, suggestedFileName);
  }, [finalDocumentHtml, suggestedFileName]);

  return {
    templates: LEGAL_TEMPLATES,
    activeTemplateType,
    activeTemplate,
    selectTemplate,
    childSupportForm,
    setChildSupportForm,
    childSupportCalc,
    childSupportAssembled,
    loadPilotChildSupport,
    assembleChildSupportDraft,
    parentingPlanForm,
    setParentingPlanForm,
    parentingStep,
    parentingValidationError,
    setParentingValidationError,
    nextParentingStep,
    prevParentingStep,
    travelAuthForm,
    setTravelAuthForm,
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
