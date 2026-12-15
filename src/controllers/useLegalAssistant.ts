/**
 * CoParenta (CobraTEK) — Controlador: useLegalAssistant
 * Encapsula la lógica del Asistente IA para:
 *  1) Cálculo y orientación de Manutención Infantil (con tope de 5 comprobantes,
 *     animación progresiva de 2.5s y streaming simulado de resultados).
 *  2) Asistente "Ayúdame a responder" de 5 preguntas para custodia física compartida.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { COPARENTING_AI_QUESTIONS } from '../models/pilotData';
import {
  ChildSupportCalculation,
  ChildSupportFormData,
  ProofAttachment,
} from '../models/types';
import { calculateChildSupport } from '../utils/documentExport';

const MAX_ATTACHMENTS = 5;

const THINKING_STEPS = [
  'Analizando constancias de ingresos...',
  'Verificando tabla de obligaciones de la jurisdicción...',
  'Calculando proporción...',
];

export function useLegalAssistant() {
  const [attachments, setAttachments] = useState<ProofAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStepIndex, setThinkingStepIndex] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [lastCalculation, setLastCalculation] = useState<ChildSupportCalculation | null>(null);

  // Estado del asistente "Ayúdame a responder" (Plan de Crianza)
  const [isCoParentingHelperOpen, setIsCoParentingHelperOpen] = useState(false);
  const [isHelperThinking, setIsHelperThinking] = useState(false);
  const [helperAnswers, setHelperAnswers] = useState<Record<string, string>>({});

  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const addProofAttachments = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAttachmentError(null);

    setAttachments((prev) => {
      const incoming = Array.from(files);
      if (prev.length + incoming.length > MAX_ATTACHMENTS) {
        setAttachmentError(
          `Límite alcanzado: solo se permiten máximo ${MAX_ATTACHMENTS} comprobantes por consulta. Intento de carga rechazado (6to archivo o superior).`
        );
        return prev;
      }

      const mapped: ProofAttachment[] = incoming.map((file, idx) => ({
        id: `proof-${Date.now()}-${idx}`,
        name: file.name,
        sizeLabel: `${Math.max(12, Math.round(file.size / 1024))} KB`,
        category: 'Comprobante adjunto',
        uploadedAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      }));
      return [...prev, ...mapped];
    });
  }, []);

  const addSimulatedProof = useCallback((name: string, category: string) => {
    setAttachmentError(null);
    setAttachments((prev) => {
      if (prev.length >= MAX_ATTACHMENTS) {
        setAttachmentError(
          `Límite alcanzado: solo se permiten máximo ${MAX_ATTACHMENTS} comprobantes por consulta. No es posible adjuntar un 6to archivo.`
        );
        return prev;
      }
      const next: ProofAttachment = {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        sizeLabel: `${110 + Math.floor(Math.random() * 140)} KB`,
        category,
        uploadedAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      };
      return [...prev, next];
    });
  }, []);

  const removeAttachment = useCallback((id: string) => {
    setAttachmentError(null);
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadPilotProofs = useCallback(() => {
    setAttachmentError(null);
    setAttachments([
      {
        id: 'pilot-1',
        name: '2026-03_Constancia_Ingresos_CarlosMendoza.pdf',
        sizeLabel: '184 KB',
        category: 'Ingresos Custodio ($3,200.00)',
        uploadedAt: 'Caso piloto',
      },
      {
        id: 'pilot-2',
        name: '2026-03_Recibo_Nomina_ValeriaRivas.pdf',
        sizeLabel: '162 KB',
        category: 'Ingresos Obligado ($2,100.00)',
        uploadedAt: 'Caso piloto',
      },
      {
        id: 'pilot-3',
        name: '2026-03_Facturas_Colegio_y_SeguroMedico.pdf',
        sizeLabel: '215 KB',
        category: 'Gastos Menor ($570.00)',
        uploadedAt: 'Caso piloto',
      },
    ]);
  }, []);

  const runChildSupportAnalysis = useCallback(
    (formData: ChildSupportFormData) => {
      clearAllTimers();
      const calc = calculateChildSupport(formData);
      setLastCalculation(calc);
      setIsThinking(true);
      setThinkingStepIndex(0);
      setIsStreaming(false);
      setStreamedText('');
      setAnalysisComplete(false);

      // Estados progresivos durante 2.5 segundos
      const t1 = window.setTimeout(() => setThinkingStepIndex(1), 850);
      const t2 = window.setTimeout(() => setThinkingStepIndex(2), 1700);

      const fullResponse = [
        `DICTAMEN ORIENTATIVO DE MANUTENCIÓN INFANTIL — COPARENTA IA`,
        `Menor beneficiario: ${formData.minorName} (${formData.minorAge} años) · ${formData.jurisdiction}`,
        ``,
        `1. Capacidad Contributiva Verificada:`,
        `• ${formData.custodialParentName}: $${formData.custodialParentIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD/mes (${calc.custodialSharePercent.toFixed(2)}%)`,
        `• ${formData.obligatedParentName}: $${formData.obligatedParentIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD/mes (${calc.obligatedSharePercent.toFixed(2)}%)`,
        `• Ingreso familiar combinado: $${calc.totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD/mes`,
        ``,
        `2. Desglose de Obligaciones Mensuales:`,
        `• Obligación básica de tabla jurisdiccional: $${calc.baseObligation.toFixed(2)} USD`,
        `• Gastos acreditados (Colegio $${formData.schoolExpense.toFixed(2)} + Seguro médico $${formData.healthInsuranceExpense.toFixed(2)}): $${calc.extraordinaryExpenses.toFixed(2)} USD`,
        `• Total necesidad mensual consolidada: $${calc.baseObligation.toFixed(2)} + $${calc.extraordinaryExpenses.toFixed(2)} = $${calc.totalMonthlyNeed.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD`,
        ``,
        `3. Resultado Proporcional Sugerido:`,
        `• Cuota mensual proporcional de ${formData.obligatedParentName} (${calc.obligatedSharePercent.toFixed(2)}%): $${calc.obligatedMonthlyQuota.toFixed(2)} USD/mes.`,
        `• Aporte directo equivalente de ${formData.custodialParentName} (${calc.custodialSharePercent.toFixed(2)}%): $${calc.custodialMonthlyQuota.toFixed(2)} USD/mes.`,
        ``,
        `Recomendación: Ensambla el borrador formal del Acuerdo para revisión, firma electrónica certificada y resguardo en la Bóveda Cifrada.`,
      ].join('\n');

      const t3 = window.setTimeout(() => {
        setIsThinking(false);
        setIsStreaming(true);

        let cursor = 0;
        const stepChars = 14;
        const streamInterval = window.setInterval(() => {
          cursor += stepChars;
          if (cursor >= fullResponse.length) {
            setStreamedText(fullResponse);
            setIsStreaming(false);
            setAnalysisComplete(true);
            window.clearInterval(streamInterval);
          } else {
            setStreamedText(fullResponse.slice(0, cursor));
          }
        }, 20);
        timersRef.current.push(streamInterval);
      }, 2500);

      timersRef.current.push(t1, t2, t3);
    },
    [clearAllTimers]
  );

  // Abrir asistente "✨ Ayúdame a responder" con breve simulación de pensamiento
  const openCoParentingHelper = useCallback(() => {
    setIsCoParentingHelperOpen(true);
    setIsHelperThinking(true);

    // Pre-seleccionar respuestas sugeridas por defecto si aún no hay respuestas
    setHelperAnswers((prev) => {
      if (Object.keys(prev).length > 0) return prev;
      const initial: Record<string, string> = {};
      COPARENTING_AI_QUESTIONS.forEach((q) => {
        initial[q.id] = q.suggestions[0];
      });
      return initial;
    });

    const t = window.setTimeout(() => {
      setIsHelperThinking(false);
    }, 900);
    timersRef.current.push(t);
  }, []);

  const closeCoParentingHelper = useCallback(() => {
    setIsCoParentingHelperOpen(false);
    setIsHelperThinking(false);
  }, []);

  const setHelperAnswer = useCallback((questionId: string, value: string) => {
    setHelperAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const buildCoParentingClause = useCallback(
    (minorName: string, custodialName: string, nonCustodialName: string): string => {
      const weekdays = helperAnswers.weekdays || COPARENTING_AI_QUESTIONS[0].suggestions[0];
      const weekends = helperAnswers.weekends || COPARENTING_AI_QUESTIONS[1].suggestions[0];
      const holidays = helperAnswers.holidays || COPARENTING_AI_QUESTIONS[2].suggestions[0];
      const transfers = helperAnswers.transfers || COPARENTING_AI_QUESTIONS[3].suggestions[0];
      const specialDates = helperAnswers.special_dates || COPARENTING_AI_QUESTIONS[4].suggestions[0];

      return [
        `Las partes (${custodialName} y ${nonCustodialName}) acuerdan el siguiente régimen estructurado de custodia física compartida en beneficio del menor ${minorName}:`,
        `1) Convivencia entre semana: ${weekdays}`,
        `2) Régimen de fines de semana: ${weekends}`,
        `3) Vacaciones y recesos escolares: ${holidays}`,
        `4) Protocolo de traslados y entregas: ${transfers}`,
        `5) Fechas especiales y festividades: ${specialDates}`,
        `Cualquier modificación excepcional deberá notificarse con al menos 48 horas de antelación mediante el registro trazable de CoParenta.`,
      ].join('\n');
    },
    [helperAnswers]
  );

  return {
    attachments,
    attachmentError,
    maxAttachments: MAX_ATTACHMENTS,
    addProofAttachments,
    addSimulatedProof,
    removeAttachment,
    loadPilotProofs,
    isThinking,
    thinkingStatus: THINKING_STEPS[thinkingStepIndex] || THINKING_STEPS[0],
    isStreaming,
    streamedText,
    analysisComplete,
    lastCalculation,
    runChildSupportAnalysis,
    isCoParentingHelperOpen,
    isHelperThinking,
    helperAnswers,
    coParentingQuestions: COPARENTING_AI_QUESTIONS,
    openCoParentingHelper,
    closeCoParentingHelper,
    setHelperAnswer,
    buildCoParentingClause,
  };
}
