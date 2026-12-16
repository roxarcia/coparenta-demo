/**
 * CoParenta by CobraTEK — Controlador: useDocumentEditor
 * Gestiona la creación y edición de los 3 documentos:
 *  - Manutención Infantil (`/crear-documento/manutencion`)
 *  - Permiso de Viaje (`/crear-documento/permiso-viaje`)
 *  - Distribución de Bienes (`/crear-documento/distribucion-bienes`)
 *
 * Todos los campos inician 100% vacíos; soporta carga de borrador existente para edición,
 * toggle de vista previa lateral, editor enriquecido (RF-R05) y exportación real PDF/DOCX.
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

  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [isAdvancedEditorOpen, setIsAdvancedEditorOpen] = useState<boolean>(false);
  const [customHtml, setCustomHtml] = useState<string | null>(null);
  const [currentSignature, setCurrentSignature] = useState<SignaturePayload | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  // Sincronizar cuando cambia el parámetro :tipo de la ruta o se abre un documento para editar
  useEffect(() => {
    setActiveTemplateType(initialType);
    setIsAdvancedEditorOpen(false);
    setCurrentSignature(null);

    if (existingDocument && existingDocument.id) {
      setEditingDocumentId(existingDocument.id);
      const data = existingDocument.form_data;
      if (data && initialType === 'manutencion') {
        setChildSupportForm({
          ...EMPTY_CHILD_SUPPORT_FORM,
          ...(data as Partial<ChildSupportFormData>),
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

  const togglePreview = useCallback(() => {
    setShowPreview((prev) => !prev);
  }, []);

  const toggleAdvancedEditor = useCallback(() => {
    setShowPreview(true);
    setIsAdvancedEditorOpen((prev) => {
      const next = !prev;
      if (next && !customHtml) {
        setCustomHtml(generatedHtml);
      }
      return next;
    });
  }, [customHtml, generatedHtml]);

  const attachSignatureToCurrent = useCallback((signature: SignaturePayload) => {
    setCurrentSignature(signature);
  }, []);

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
