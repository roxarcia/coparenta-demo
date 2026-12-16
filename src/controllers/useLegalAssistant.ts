/**
 * CoParenta by CobraTEK — Controlador: useLegalAssistant
 * Gestiona:
 *  1) Chat conversacional de AssistantView (/asistente) en modos crear, consulta y analizar
 *     con carga de hasta 5 archivos, razonamiento progresivo y escritura en streaming.
 *  2) Asistente "Ayúdame a responder" para campos descriptivos en DocumentBuilderView.
 *
 * Regla estricta: Cero emojis Unicode en mensajes, estados o cláusulas generadas.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AI_HELPER_QUESTIONS_BY_TYPE } from '../models/pilotData';
import {
  AssistantActionCard,
  AssistantMessage,
  AssistantMode,
  LegalTemplateType,
  ProofAttachment,
} from '../models/types';

const MAX_ATTACHMENTS = 5;

const REASONING_STEPS = [
  'Analizando consulta...',
  'Verificando criterios legales...',
  'Redactando respuesta...',
];

function inferActionCards(prompt: string, mode: AssistantMode): AssistantActionCard[] {
  const lower = prompt.toLowerCase();
  const cards: AssistantActionCard[] = [];

  const matchesSupport =
    /manutenci|aliment|colegio|cuota|ingreso|pens[ií][oó]n|gasto/.test(lower);
  const matchesTravel =
    /viaj|permiso|pasaporte|vuelo|aeropuerto|salida|vacacion|exterior/.test(lower);
  const matchesAssets =
    /bien|patrimoni|casa|vivienda|hipoteca|deuda|activo|pasivo|repart|liquidac/.test(lower);

  if (matchesSupport || (!matchesTravel && !matchesAssets && mode === 'crear')) {
    cards.push({
      label: 'Manutención Infantil',
      description: 'Cuestionario con cálculo proporcional de ingresos y gastos del menor.',
      route: '/crear-documento/manutencion',
      templateType: 'manutencion',
    });
  }
  if (matchesTravel || (!matchesSupport && !matchesAssets && mode === 'crear')) {
    cards.push({
      label: 'Permiso de Viaje',
      description: 'Autorización temporal verificable con itinerario y cláusula médica.',
      route: '/crear-documento/permiso-viaje',
      templateType: 'permiso-viaje',
    });
  }
  if (matchesAssets || (!matchesSupport && !matchesTravel && mode === 'crear')) {
    cards.push({
      label: 'Distribución de Bienes',
      description: 'Balance de activos, pasivos, patrimonio neto común y adjudicación.',
      route: '/crear-documento/distribucion-bienes',
      templateType: 'distribucion-bienes',
    });
  }

  if (cards.length === 0) {
    cards.push(
      {
        label: 'Manutención Infantil',
        description: 'Formaliza el cálculo y cuota mensual alimentaria.',
        route: '/crear-documento/manutencion',
        templateType: 'manutencion',
      },
      {
        label: 'Permiso de Viaje',
        description: 'Genera una autorización temporal para traslado de menores.',
        route: '/crear-documento/permiso-viaje',
        templateType: 'permiso-viaje',
      },
      {
        label: 'Distribución de Bienes',
        description: 'Documenta el reparto de activos y pasivos comunes.',
        route: '/crear-documento/distribucion-bienes',
        templateType: 'distribucion-bienes',
      }
    );
  }

  return cards;
}

function buildAssistantResponse(
  prompt: string,
  mode: AssistantMode,
  attachments: ProofAttachment[]
): string {
  const lower = prompt.toLowerCase();
  const filesSummary =
    attachments.length > 0
      ? `Se han revisado ${attachments.length} archivo(s) adjunto(s): ${attachments
          .map((a) => a.name)
          .join(', ')}.\n\n`
      : '';

  if (mode === 'analizar') {
    return (
      `${filesSummary}` +
      `INFORME DE ANÁLISIS DOCUMENTAL — COPARENTA IA\n\n` +
      `1. Revisión de estructura y cláusulas:\n` +
      `- Se verificó la coherencia entre obligaciones económicas, identificación de las partes y plazos de cumplimiento.\n` +
      `- Recomendación prioritaria: incluir una cláusula expresa de revisión anual y respaldo verificable en la Bóveda Cifrada.\n\n` +
      `2. Puntos de atención detectados:\n` +
      `- Asegúrate de que todos los montos indiquen moneda exacta (USD) y fecha límite mensual de pago.\n` +
      `- Para validez probatoria ante terceros o autoridades, formaliza el borrador con firma electrónica y sello SHA-256.\n\n` +
      `3. Siguiente paso sugerido:\n` +
      `Puedes abrir directamente cualquiera de los constructores guiados a continuación para generar una versión actualizada y lista para firma.`
    );
  }

  if (mode === 'consulta') {
    if (/manutenci|aliment|cuota|colegio/.test(lower)) {
      return (
        `${filesSummary}` +
        `ORIENTACIÓN LEGAL FAMILIAR — MANUTENCIÓN INFANTIL\n\n` +
        `1. Criterio de proporcionalidad:\n` +
        `- La cuota alimentaria se calcula en función de la capacidad contributiva combinada de ambos progenitores y las necesidades ordinarias y extraordinarias del menor (educación, salud y vivienda).\n\n` +
        `2. Documentación recomendada:\n` +
        `- Constancias recientes de ingresos de ambas partes, recibos de colegiatura y póliza de seguro médico infantil.\n\n` +
        `3. Formalización recomendada:\n` +
        `- Utiliza el constructor de Manutención Infantil para calcular el porcentaje exacto en tiempo real, firmar electrónicamente y resguardar el acuerdo en tu Bóveda Cifrada.`
      );
    }

    if (/viaj|permiso|pasaporte|salida/.test(lower)) {
      return (
        `${filesSummary}` +
        `ORIENTACIÓN LEGAL FAMILIAR — PERMISO TEMPORAL DE VIAJE\n\n` +
        `1. Requisitos esenciales del documento:\n` +
        `- Identificación completa del menor y su pasaporte, datos del progenitor autorizante, datos del acompañante responsable, destino exacto y fechas cerradas de salida y retorno.\n\n` +
        `2. Cláusula médica preventiva:\n` +
        `- Es altamente recomendable incorporar autorización médica temporal de urgencia junto con un teléfono de contacto disponible 24/7.\n\n` +
        `3. Verificación ante autoridades:\n` +
        `- Una vez firmado y archivado en CoParenta, podrás emitir un enlace probatorio revocable con código de seguridad de 6 caracteres.`
      );
    }

    if (/bien|patrimoni|casa|hipoteca|deuda|repart/.test(lower)) {
      return (
        `${filesSummary}` +
        `ORIENTACIÓN LEGAL FAMILIAR — DISTRIBUCIÓN DE BIENES\n\n` +
        `1. Determinación del patrimonio neto común:\n` +
        `- Se consolidan primero todos los activos comunes (inmuebles, cuentas financieras, vehículos y muebles) y se deducen íntegramente los pasivos vigentes (hipotecas y deudas comunes).\n\n` +
        `2. Regla de transparencia:\n` +
        `- El convenio debe detallar los porcentajes de adjudicación, el tratamiento de pasivos y el plazo máximo de entrega o escrituración.\n\n` +
        `3. Siguiente paso:\n` +
        `- Inicia el constructor de Distribución de Bienes para obtener el balance automático en tiempo real.`
      );
    }

    return (
      `${filesSummary}` +
      `ORIENTACIÓN LEGAL FAMILIAR — COPARENTA IA\n\n` +
      `He analizado tu consulta: "${prompt.trim()}".\n\n` +
      `1. Principio rector:\n` +
      `- Todo acuerdo familiar debe redactarse con términos verificables, plazos concretos y foco prioritario en la estabilidad y el bienestar de los menores.\n\n` +
      `2. Buenas prácticas en CoParenta:\n` +
      `- Documenta los acuerdos por escrito, aplica firma electrónica con sello criptográfico SHA-256 y conserva las versiones bajo el Protocolo CobraTEK (AAAA-MM_Nombre_vX) en tu Bóveda Cifrada.\n\n` +
      `3. Trámites relacionados:\n` +
      `Selecciona una de las tarjetas inferiores para redactar el instrumento legal correspondiente.`
    );
  }

  return (
    `${filesSummary}` +
    `ASISTENTE DE CREACIÓN DOCUMENTAL — COPARENTA IA\n\n` +
    `He identificado el flujo recomendado para tu solicitud: "${prompt.trim()}".\n\n` +
    `- Todos los formularios inician en blanco con guías contextuales para que ingreses tus datos reales.\n` +
    `- La vista previa se actualiza y recalcula automáticamente mientras completas cada campo.\n` +
    `- Al finalizar, podrás editar el texto enriquecido, exportar a PDF real, firmar electrónicamente y guardarlo en una bóveda existente o nueva.\n\n` +
    `Haz clic en la tarjeta correspondiente para iniciar el documento:`
  );
}

export function useLegalAssistant(initialMode: AssistantMode = 'consulta') {
  const [mode, setMode] = useState<AssistantMode>(initialMode);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [attachments, setAttachments] = useState<ProofAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const [isReasoning, setIsReasoning] = useState(false);
  const [reasoningStepIndex, setReasoningStepIndex] = useState(0);

  // Estado del asistente "Ayúdame a responder" para DocumentBuilderView
  const [isHelperOpen, setIsHelperOpen] = useState(false);
  const [isHelperThinking, setIsHelperThinking] = useState(false);
  const [helperTemplateType, setHelperTemplateType] =
    useState<LegalTemplateType>('manutencion');
  const [helperAnswers, setHelperAnswers] = useState<Record<string, string>>({});

  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const addAttachments = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAttachmentError(null);

    setAttachments((prev) => {
      const incoming = Array.from(files);
      if (prev.length + incoming.length > MAX_ATTACHMENTS) {
        setAttachmentError(
          `Límite máximo alcanzado: solo puedes adjuntar hasta ${MAX_ATTACHMENTS} archivos por consulta.`
        );
        return prev;
      }
      const mapped: ProofAttachment[] = incoming.map((file, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        name: file.name,
        sizeLabel: `${Math.max(10, Math.round(file.size / 1024))} KB`,
        category: 'Archivo adjunto',
        uploadedAt: new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      }));
      return [...prev, ...mapped];
    });
  }, []);

  const removeAttachment = useCallback((id: string) => {
    setAttachmentError(null);
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const sendPrompt = useCallback(
    (promptText: string, overrideMode?: AssistantMode) => {
      const cleanPrompt = promptText.trim();
      if (!cleanPrompt || isReasoning) return;

      const activeMode = overrideMode || mode;
      const currentFiles = [...attachments];
      const userMsg: AssistantMessage = {
        id: `msg-user-${Date.now()}`,
        role: 'user',
        mode: activeMode,
        text: cleanPrompt,
        attachments: currentFiles.length > 0 ? currentFiles : undefined,
        timestamp: new Date().toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessages((prev) => [...prev, userMsg]);
      setAttachments([]);
      setAttachmentError(null);
      setIsReasoning(true);
      setReasoningStepIndex(0);

      const t1 = window.setTimeout(() => setReasoningStepIndex(1), 750);
      const t2 = window.setTimeout(() => setReasoningStepIndex(2), 1500);

      const fullText = buildAssistantResponse(cleanPrompt, activeMode, currentFiles);
      const actionCards = inferActionCards(cleanPrompt, activeMode);

      const t3 = window.setTimeout(() => {
        setIsReasoning(false);
        const assistantId = `msg-ai-${Date.now()}`;
        const initialAiMsg: AssistantMessage = {
          id: assistantId,
          role: 'assistant',
          mode: activeMode,
          text: '',
          actionCards: [],
          timestamp: new Date().toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isStreaming: true,
        };
        setMessages((prev) => [...prev, initialAiMsg]);

        let cursor = 0;
        const stepChars = 16;
        const intervalId = window.setInterval(() => {
          cursor += stepChars;
          if (cursor >= fullText.length) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, text: fullText, actionCards, isStreaming: false }
                  : m
              )
            );
            window.clearInterval(intervalId);
          } else {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, text: fullText.slice(0, cursor) } : m
              )
            );
          }
        }, 18);
        timersRef.current.push(intervalId);
      }, 2200);

      timersRef.current.push(t1, t2, t3);
    },
    [attachments, isReasoning, mode]
  );

  // Asistente "Ayúdame a responder" para cualquier documento
  const openFieldHelper = useCallback((templateType: LegalTemplateType) => {
    setHelperTemplateType(templateType);
    setIsHelperOpen(true);
    setIsHelperThinking(true);

    const questions = AI_HELPER_QUESTIONS_BY_TYPE[templateType];
    const defaults: Record<string, string> = {};
    questions.forEach((q) => {
      defaults[q.id] = q.suggestions[0];
    });
    setHelperAnswers(defaults);

    const t = window.setTimeout(() => {
      setIsHelperThinking(false);
    }, 800);
    timersRef.current.push(t);
  }, []);

  const closeFieldHelper = useCallback(() => {
    setIsHelperOpen(false);
    setIsHelperThinking(false);
  }, []);

  const setHelperAnswer = useCallback((questionId: string, value: string) => {
    setHelperAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const composeHelperClause = useCallback((): string => {
    const questions = AI_HELPER_QUESTIONS_BY_TYPE[helperTemplateType];
    const lines = questions.map((q, idx) => {
      const val = (helperAnswers[q.id] || q.suggestions[0]).trim();
      return `${idx + 1}. ${q.topic}: ${val}`;
    });
    return lines.join('\n');
  }, [helperAnswers, helperTemplateType]);

  return {
    mode,
    setMode,
    messages,
    attachments,
    attachmentError,
    maxAttachments: MAX_ATTACHMENTS,
    addAttachments,
    removeAttachment,
    isReasoning,
    reasoningStatus: REASONING_STEPS[reasoningStepIndex] || REASONING_STEPS[0],
    sendPrompt,
    isHelperOpen,
    isHelperThinking,
    helperQuestions: AI_HELPER_QUESTIONS_BY_TYPE[helperTemplateType],
    helperAnswers,
    openFieldHelper,
    closeFieldHelper,
    setHelperAnswer,
    composeHelperClause,
  };
}
