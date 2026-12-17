/**
 * CoParenta by CobraTEK — Controlador: useLegalAssistant
 * Motor conversacional local (sin API externa) con tono cercano, claro y humano.
 * Detecta saludos ("hola", "buenos días", etc.) e invita amablemente a hacer una
 * consulta o elegir un documento, manteniendo cero emojis Unicode.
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
  'Leyendo tu mensaje...',
  'Revisando criterios clave...',
  'Preparando una respuesta clara...',
];

function inferActionCards(prompt: string, mode: AssistantMode): AssistantActionCard[] {
  const lower = prompt.toLowerCase();
  const cards: AssistantActionCard[] = [];

  const matchesSupport =
    /manutenci|aliment|colegio|cuota|ingreso|pens[ií][oó]n|gasto|adenda/.test(lower);
  const matchesTravel =
    /viaj|permiso|pasaporte|vuelo|aeropuerto|salida|vacacion|exterior|colombi|migraci|abuel|apostill/.test(
      lower
    );
  const matchesAssets =
    /bien|patrimoni|casa|vivienda|hipoteca|deuda|repart|liquidac|casar|matrimoni|nupcia|separaci/.test(
      lower
    );

  if (matchesSupport || (!matchesTravel && !matchesAssets && mode === 'crear')) {
    cards.push({
      label: 'Manutención Infantil',
      description: 'Calcula aportes proporcionales y genera el acuerdo paso a paso.',
      route: '/crear-documento/manutencion',
      templateType: 'manutencion',
    });
  }
  if (matchesTravel || (!matchesSupport && !matchesAssets && mode === 'crear')) {
    cards.push({
      label: 'Permiso de Viaje',
      description: 'Prepara una autorización de salida con fechas y cobertura médica.',
      route: '/crear-documento/permiso-viaje',
      templateType: 'permiso-viaje',
    });
  }
  if (matchesAssets || (!matchesSupport && !matchesTravel && mode === 'crear')) {
    cards.push({
      label: 'Distribución de Bienes',
      description: 'Ordena activos, pasivos y reparto neto en un acuerdo claro.',
      route: '/crear-documento/distribucion-bienes',
      templateType: 'distribucion-bienes',
    });
  }

  if (cards.length === 0) {
    cards.push(
      {
        label: 'Manutención Infantil',
        description: 'Calcula y deja por escrito el acuerdo mensual.',
        route: '/crear-documento/manutencion',
        templateType: 'manutencion',
      },
      {
        label: 'Permiso de Viaje',
        description: 'Autoriza un viaje temporal de forma verificable.',
        route: '/crear-documento/permiso-viaje',
        templateType: 'permiso-viaje',
      },
      {
        label: 'Distribución de Bienes',
        description: 'Organiza el inventario y reparto patrimonial.',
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
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();
  const filesSummary =
    attachments.length > 0
      ? `Recibí tus ${attachments.length} archivo(s): ${attachments
          .map((a) => a.name)
          .join(', ')}.\n\n`
      : '';

  // Saludos breves: respuesta cálida que guía hacia una consulta legal o documento
  if (
    /^(hola|holi|hey|buenas|buenos d[ií]as|buenas tardes|buenas noches|qu[eé] tal|saludos)[!.,?\s]*$/i.test(
      lower
    )
  ) {
    return (
      `Hola, qué gusto saludarte. Estoy aquí para acompañarte y ayudarte a resolver tus dudas con claridad.\n\n` +
      `Cuéntame, ¿qué consulta legal te gustaría hacer hoy? Puedo orientarte sobre:\n` +
      `- Cómo acordar o calcular una manutención infantil justa.\n` +
      `- Qué necesitas para autorizar un viaje temporal con tus hijos.\n` +
      `- Cómo organizar una distribución clara de bienes y gastos compartidos.\n` +
      `- Revisar un borrador o comprobante si quieres adjuntarlo aquí.\n\n` +
      `Escríbeme tu situación con tus propias palabras o elige una de las opciones de abajo si prefieres empezar un documento de una vez.`
    );
  }

  if (/^(gracias|muchas gracias|mil gracias|perfecto|listo|genial)[!.,?\s]*$/i.test(lower)) {
    return (
      `Con muchísimo gusto. Cuando necesites revisar otro tema, preparar un nuevo acuerdo o resolver cualquier duda, aquí voy a estar para ayudarte.\n\n` +
      `Si deseas continuar ahora, puedes escribir otra consulta o abrir directamente alguno de los documentos de abajo.`
    );
  }

  if (mode === 'analizar') {
    return (
      `${filesSummary}` +
      `Ya revisé la información que me compartiste. Te resumo los puntos más importantes a tener en cuenta:\n\n` +
      `1. Claridad en los compromisos:\n` +
      `- Conviene verificar que nombres, fechas de pago y montos en USD queden escritos de forma exacta para evitar malentendidos más adelante.\n\n` +
      `2. Cláusulas que vale la pena reforzar:\n` +
      `- Te sugiero dejar por escrito cómo se aprobarán gastos extraordinarios (como salud o actividades escolares) y fijar una revisión anual sencilla.\n` +
      `- Cuando estén de acuerdo con el texto final, fírmenlo electrónicamente y guárdenlo en la bóveda para conservar el respaldo intacto.\n\n` +
      `Si quieres pasar esto en limpio a un formato listo para firmar, abre cualquiera de las tarjetas de abajo.`
    );
  }

  if (mode === 'consulta') {
    if (/colombi|migraci[oó]n colombi|leyes colombian|apostill/.test(lower)) {
      return (
        `${filesSummary}` +
        `Qué excelente pregunta hacer esta verificación antes del viaje a Colombia. Te detallo exactamente qué ya cubre tu permiso generado en CoParenta y qué requisitos adicionales exige la normativa colombiana (Ley 1098 de 2006 y Migración Colombia):\n\n` +
        `1. Lo que ya queda cubierto en tu Permiso de Viaje de CoParenta:\n` +
        `- Identificación completa del menor, del progenitor que autoriza y del acompañante responsable.\n` +
        `- Destino específico en Colombia, fechas cerradas de salida y retorno, dirección de hospedaje (por ejemplo, casa de los abuelos), teléfono 24/7 y autorización médica temporal de urgencia.\n\n` +
        `2. Qué debes sumar para cumplir al 100% con las leyes colombianas y Migración Colombia:\n` +
        `- Copia auténtica del Registro Civil de Nacimiento del menor (indispensable para acreditar el vínculo con ambos padres en frontera).\n` +
        `- Si el menor sale desde Colombia o requiere validez migratoria internacional, el permiso firmado debe contar con autenticación notarial (o apostilla/consulado si el progenitor que autoriza firma desde el extranjero). El documento consolidado de CoParenta te entrega el texto exacto y consensuado para llevarlo listo.\n` +
        `- Llevar copia del documento de identidad del progenitor que autoriza, pasaporte vigente del menor, tiquetes de ida y regreso y póliza de seguro médico internacional.\n\n` +
        `Recomendación práctica: consolida ahora el Permiso de Viaje en CoParenta, envíaselo al otro progenitor mediante un enlace compartido con permiso de Edición y Firma para que lo revise y estampe su firma, y guarda la versión final junto a los soportes en tu bóveda.`
      );
    }

    if (/casar|matrimoni|nupcia|separaci[oó]n de bienes|nueva pareja/.test(lower)) {
      return (
        `${filesSummary}` +
        `Qué buena decisión organizar esto con tranquilidad antes de iniciar una nueva etapa matrimonial. Dejar todo separado y claro protege tanto a tu nueva familia como el bienestar de tu hijo:\n\n` +
        `1. Por qué conviene formalizar la separación de bienes previos antes de casarte:\n` +
        `- Evita que activos o deudas adquiridos en tu relación anterior (inmuebles, ahorros, vehículos o hipotecas) se mezclen con la nueva sociedad conyugal.\n` +
        `- Deja constancia escrita y verificable de que ambas partes liquidaron sus bienes comunes sin reclamos pendientes.\n\n` +
        `2. Qué debes reunir para dejarlo listo hoy en CoParenta:\n` +
        `- El valor estimado de cada bien común y el saldo real de las deudas vigentes para calcular el patrimonio neto repartible.\n` +
        `- El porcentaje o adjudicación acordada para cada parte y los plazos de entrega o escrituración.\n\n` +
        `Puedes abrir directamente la tarjeta de Distribución de Bienes de abajo: calculará el balance neto automáticamente y podrás resguardar el acuerdo firmado en una bóveda patrimonial independiente.`
      );
    }

    if (/adenda|modific|ajuste|revisi[oó]n de acuerdo/.test(lower)) {
      return (
        `${filesSummary}` +
        `Cuando las circunstancias cambian con el tiempo (por ejemplo, un ajuste de colegiatura o nuevos gastos escolares), lo recomendable no es borrar el acuerdo original sino conservar el historial completo:\n\n` +
        `- Mantén el acuerdo inicial firmado intacto en tu bóveda (versión v1) y sube o genera la modificación como una adenda cronológica (AAAA-MM_Adenda_..._v2_Firmado.pdf).\n` +
        `- Así ambos progenitores y cualquier mediador podrán verificar la evolución exacta de los compromisos con sello SHA-256 y fecha.\n\n` +
        `Si deseas recalcular la cuota actualizada, abre el formulario de Manutención Infantil abajo.`
      );
    }

    if (/manutenci|aliment|cuota|colegio|pens[ií][oó]n|gasto/.test(lower)) {
      return (
        `${filesSummary}` +
        `Entiendo perfectamente tu consulta sobre manutención infantil. Para que las cuentas queden claras y justas para ambos, normalmente se sigue esta lógica:\n\n` +
        `1. Reparto proporcional a los ingresos:\n` +
        `- Se suman los ingresos mensuales de ambos progenitores para conocer qué porcentaje aporta cada uno.\n` +
        `- Ese porcentaje se aplica sobre el presupuesto mensual del menor (necesidades básicas más gastos fijos como colegio y seguro médico).\n\n` +
        `2. Qué conviene dejar acordado por escrito:\n` +
        `- El monto exacto, el día límite de pago cada mes, el medio de transferencia y cómo se dividirán gastos imprevistos.\n\n` +
        `Si quieres probar los números reales ahora mismo, entra al formulario de Manutención Infantil de abajo: te calcula todo en vivo mientras llenas los campos.`
      );
    }

    if (/viaj|permiso|pasaporte|salida|vacacion|vuelo/.test(lower)) {
      return (
        `${filesSummary}` +
        `Te cuento qué es lo más importante para dejar listo un permiso temporal de viaje sin contratiempos:\n\n` +
        `1. Datos indispensables:\n` +
        `- Nombre completo y documento del menor, quién autoriza, quién acompaña el viaje, destino exacto y fechas cerradas de ida y regreso.\n\n` +
        `2. Detalles que dan tranquilidad a ambos:\n` +
        `- Incluir autorización médica de urgencia durante esas fechas, dirección de hospedaje, teléfono 24/7 y cómo se mantendrá la comunicación diaria.\n\n` +
        `Puedes redactarlo en pocos minutos desde la tarjeta de Permiso de Viaje que te dejo abajo.`
      );
    }

    if (/bien|patrimoni|casa|vivienda|hipoteca|deuda|repart|auto|veh[ií]culo/.test(lower)) {
      return (
        `${filesSummary}` +
        `Cuando se trata de distribuir bienes compartidos, lo más sano es empezar poniendo todo sobre la mesa de forma ordenada:\n\n` +
        `1. Primero el balance real:\n` +
        `- Sumamos el valor estimado de los bienes comunes (vivienda, ahorros, vehículos) y restamos las deudas pendientes (como hipotecas o créditos compartidos) para obtener el patrimonio neto real.\n\n` +
        `2. Luego la forma de entrega:\n` +
        `- Se define el porcentaje o bien que corresponde a cada parte, quién asume cada deuda y el plazo máximo para traspasos o escrituración.\n\n` +
        `Abajo te dejo acceso directo al formulario de Distribución de Bienes para que veas el cálculo neto automáticamente.`
      );
    }

    if (/custodia|visita|convivencia|mudanz|fines de semana|crianza/.test(lower)) {
      return (
        `${filesSummary}` +
        `Sobre organización familiar y convivencia, lo que mejor suele funcionar es pactar rutinas claras y previsibles pensando siempre en la tranquilidad de los hijos:\n\n` +
        `- Dejar definidos horarios de entrega, vacaciones, fechas especiales y un canal respetuoso de comunicación para cambios imprevistos.\n` +
        `- Si además involucra viajes o ajuste de gastos mensuales, dejarlo respaldado por escrito evita confusiones futuras.\n\n` +
        `Si quieres contarme un poco más de tu caso o pasar directo a redactar un documento, elige una opción abajo o escríbeme otro detalle.`
      );
    }

    return (
      `${filesSummary}` +
      `Gracias por compartirlo conmigo. Para ayudarte mejor con "${trimmed}", lo ideal es aterrizar los acuerdos en términos sencillos, concretos y verificables para ambas partes:\n\n` +
      `- Definir claramente qué se acuerda, en qué fechas y cómo se respaldará cada compromiso.\n` +
      `- Una vez consensuado, firmarlo electrónicamente y guardarlo en tu bóveda cifrada para tenerlo siempre a mano.\n\n` +
      `Si quieres que afinemos un tema puntual (manutención, viajes o distribución de bienes), escríbeme los detalles o abre una de las plantillas de abajo.`
    );
  }

  return (
    `${filesSummary}` +
    `Perfecto, podemos preparar ese documento paso a paso sin complicarte.\n\n` +
    `- El formulario arranca limpio para que llenes solo tus datos reales.\n` +
    `- A la derecha puedes ver cómo se va redactando en vivo (o esconder la vista previa cuando quieras enfocarte).\n` +
    `- Al terminar podrás descargarlo en PDF, firmarlo electrónicamente, enviarlo por correo y guardarlo en la bóveda que elijas.\n\n` +
    `Elige abajo el documento con el que quieres comenzar:`
  );
}

export function useLegalAssistant(initialMode: AssistantMode = 'consulta') {
  const [mode, setMode] = useState<AssistantMode>(initialMode);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [attachments, setAttachments] = useState<ProofAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const [isReasoning, setIsReasoning] = useState(false);
  const [reasoningStepIndex, setReasoningStepIndex] = useState(0);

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
    // Copia síncrona antes de que e.target.value = '' vacíe el FileList vivo del DOM
    const incoming = Array.from(files);
    setAttachmentError(null);

    setAttachments((prev) => {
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

      const t1 = window.setTimeout(() => setReasoningStepIndex(1), 650);
      const t2 = window.setTimeout(() => setReasoningStepIndex(2), 1300);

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
        const stepChars = 18;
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
        }, 16);
        timersRef.current.push(intervalId);
      }, 1900);

      timersRef.current.push(t1, t2, t3);
    },
    [attachments, isReasoning, mode]
  );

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
    }, 700);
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
