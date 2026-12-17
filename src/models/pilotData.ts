/**
 * CoParenta by CobraTEK — Catálogo de Actores, Plantillas Legales y Bóvedas Base
 * Nota: El perfil inicia con 0 documentos precargados; las bóvedas base arrancan vacías.
 */

import {
  ActorProfile,
  AiHelperQuestion,
  AssetDistributionFormData,
  ChildSupportFormData,
  Collaborator,
  LegalTemplate,
  LegalTemplateType,
  TravelAuthFormData,
  VaultItem,
} from './types';

export const ACTORS: ActorProfile[] = [
  {
    id: 'actor-carlos',
    name: 'Carlos Mendoza',
    firstName: 'Carlos',
    label: 'Carlos Mendoza (Progenitor Custodio - Propietario)',
    roleTitle: 'Progenitor Custodio · Propietario',
    role: 'owner',
    email: 'carlos.mendoza@coparenta.demo',
    canEditDocuments: true,
    canSignDocuments: true,
    canManageVault: true,
    canRevokeLinks: true,
  },
  {
    id: 'actor-valeria',
    name: 'Valeria Rivas',
    firstName: 'Valeria',
    label: 'Valeria Rivas (Progenitor Obligado - Editora invitada)',
    roleTitle: 'Progenitor Obligado · Editora invitada',
    role: 'editor',
    email: 'valeria.rivas@coparenta.demo',
    canEditDocuments: true,
    canSignDocuments: true,
    canManageVault: true,
    canRevokeLinks: false,
  },
  {
    id: 'actor-elena',
    name: 'Dra. Elena Méndez',
    firstName: 'Elena',
    label: 'Dra. Elena Méndez (Abogada / Mediadora - Lectora)',
    roleTitle: 'Abogada / Mediadora · Lectora',
    role: 'viewer',
    email: 'elena.mendez@bufetefamiliar.demo',
    canEditDocuments: false,
    canSignDocuments: false,
    canManageVault: false,
    canRevokeLinks: false,
  },
];

export const LEGAL_TEMPLATES: LegalTemplate[] = [
  {
    id: 'tpl-manutencion',
    type: 'manutencion',
    code: 'DOC-01',
    title: 'Acuerdo de Manutención Infantil',
    shortTitle: 'Manutención Infantil',
    subtitle: 'Cálculo proporcional de ingresos, escolaridad y seguro médico',
    category: 'Obligaciones Alimentarias',
    estimatedMinutes: 8,
    description:
      'Calcula en tiempo real la distribución proporcional de gastos ordinarios y extraordinarios del menor y genera un acuerdo formal listo para firma electrónica.',
    defaultVault: 'CoParenta_Familia',
    defaultFolder: 'Acuerdos_y_Adendas',
    fileSlug: 'Acuerdo_Manutencion_Infantil',
  },
  {
    id: 'tpl-permiso-viaje',
    type: 'permiso-viaje',
    code: 'DOC-02',
    title: 'Autorización Temporal de Viaje para Menores',
    shortTitle: 'Permiso de Viaje',
    subtitle: 'Itinerario verificado, acompañante y autorización médica temporal',
    category: 'Permisos y Traslados',
    estimatedMinutes: 5,
    description:
      'Redacta un permiso formal de salida para menores con fechas, destino, responsable de viaje y cobertura de consentimiento médico de urgencia.',
    defaultVault: 'CoParenta_Familia',
    defaultFolder: 'Ordinarios',
    fileSlug: 'Permiso_Temporal_Viaje',
  },
  {
    id: 'tpl-distribucion-bienes',
    type: 'distribucion-bienes',
    code: 'DOC-03',
    title: 'Acuerdo de Distribución de Bienes',
    shortTitle: 'Distribución de Bienes',
    subtitle: 'Balance de activos, pasivos, patrimonio neto común y adjudicación',
    category: 'Patrimonio Familiar',
    estimatedMinutes: 10,
    description:
      'Consolida inmuebles, ahorros, vehículos y deudas comunes para calcular el patrimonio neto repartible y formalizar la adjudicación entre ambas partes.',
    defaultVault: 'CoParenta_Patrimonio',
    defaultFolder: 'Bienes_Comunes',
    fileSlug: 'Acuerdo_Distribucion_Bienes',
  },
];

export const DEFAULT_VAULTS: Omit<VaultItem, 'id' | 'created_at'>[] = [
  {
    name: 'CoParenta_Familia',
    folders: ['Acuerdos_y_Adendas', 'Ordinarios'],
    description: 'Bóveda principal para acuerdos familiares, manutención y permisos de viaje.',
  },
  {
    name: 'CoParenta_Patrimonio',
    folders: ['General', 'Bienes_Comunes'],
    description: 'Bóveda cifrada para inventarios, distribución de bienes y pólizas.',
  },
];

export const EMPTY_CHILD_SUPPORT_FORM: ChildSupportFormData = {
  currency: '',
  custodialParentName: '',
  custodialParentId: '',
  custodialParentIncome: '',
  obligatedParentName: '',
  obligatedParentId: '',
  obligatedParentIncome: '',
  minorName: '',
  minorAge: '',
  minorDocumentId: '',
  schoolExpense: '',
  healthInsuranceExpense: '',
  extraExpenses: [],
  jurisdiction: '',
  paymentDayOfMonth: '',
  paymentMethod: '',
  additionalAgreements: '',
  proofAttachments: [],
};

export const EMPTY_TRAVEL_AUTH_FORM: TravelAuthFormData = {
  minorName: '',
  minorDocumentId: '',
  authorizingParentName: '',
  authorizingParentId: '',
  travelingCompanionName: '',
  companionRelation: '',
  companionDocumentId: '',
  destinationCountryCity: '',
  departureDate: '',
  returnDate: '',
  airlineOrTransport: '',
  lodgingAddress: '',
  emergencyPhone: '',
  includeMedicalAuth: true,
  medicalNotes: '',
};

export const EMPTY_ASSET_DISTRIBUTION_FORM: AssetDistributionFormData = {
  currency: '',
  partyAName: '',
  partyAId: '',
  partyBName: '',
  partyBId: '',
  jurisdiction: '',
  effectiveDate: '',
  realEstateValue: '',
  financialAssetsValue: '',
  vehiclesAndMovablesValue: '',
  otherAssetsDescription: '',
  mortgageDebtValue: '',
  otherDebtsValue: '',
  partyASharePercent: '',
  adjudicationDescription: '',
};

export const INITIAL_COLLABORATORS: Collaborator[] = [
  {
    id: 'collab-valeria',
    email: 'valeria.rivas@coparenta.demo',
    name: 'Valeria Rivas',
    role: 'Editor',
    vault: 'CoParenta_Familia',
    invitedAt: '2026-03-01',
  },
  {
    id: 'collab-elena',
    email: 'elena.mendez@bufetefamiliar.demo',
    name: 'Dra. Elena Méndez',
    role: 'Viewer',
    vault: 'CoParenta_Familia',
    invitedAt: '2026-03-05',
  },
];

export const AI_HELPER_QUESTIONS_BY_TYPE: Record<LegalTemplateType, AiHelperQuestion[]> = {
  manutencion: [
    {
      id: 'extra_expenses',
      topic: 'Gastos extraordinarios',
      question: '¿Cómo se aprobarán y dividirán gastos médicos o escolares no previstos?',
      suggestions: [
        'Previa notificación escrita con 72 horas de antelación, divididos según el mismo porcentaje proporcional de ingresos.',
        'División equitativa al 50% previa cotización documentada en CoParenta.',
        'Aprobación mutua obligatoria para todo gasto extraordinario que supere el 10% de la cuota mensual.',
      ],
    },
    {
      id: 'annual_review',
      topic: 'Revisión anual',
      question: '¿Bajo qué criterio se revisará el monto mensual de manutención?',
      suggestions: [
        'Revisión anual cada enero según inflación oficial o variación de ingresos superior al 15%.',
        'Ajuste automático anual conforme al índice de precios al consumidor.',
        'Revisión semestral mediante conciliación documentada en CoParenta.',
      ],
    },
    {
      id: 'payment_proof',
      topic: 'Comprobantes de pago',
      question: '¿Cómo quedará acreditado el cumplimiento puntual de cada cuota?',
      suggestions: [
        'Carga mensual del comprobante bancario en la bóveda CoParenta_Familia dentro de las 48 horas posteriores al pago.',
        'Transferencia bancaria automática con referencia mensual verificable.',
        'Recibo electrónico compartido y archivado en la carpeta Ordinarios.',
      ],
    },
  ],
  'permiso-viaje': [
    {
      id: 'medical_scope',
      topic: 'Alcance médico',
      question: '¿Qué atenciones médicas de urgencia cubre esta autorización durante el viaje?',
      suggestions: [
        'Consultas de urgencia, exámenes diagnósticos, hospitalización e intervenciones necesarias ante riesgo vital.',
        'Atención ambulatoria y de emergencias, notificando inmediatamente al otro progenitor.',
        'Cobertura completa mediante la póliza de asistencia internacional vigente del menor.',
      ],
    },
    {
      id: 'communication',
      topic: 'Comunicación durante el viaje',
      question: '¿Qué frecuencia de contacto tendrá el menor con el progenitor autorizante?',
      suggestions: [
        'Videollamada o llamada diaria en horario coordinado entre las 19:00 y 20:00 hora local.',
        'Reporte de llegada al destino y comunicación abierta cada dos días.',
        'Notificación inmediata de abordaje, llegada y retorno, más contacto libre por mensajería.',
      ],
    },
    {
      id: 'health_notes',
      topic: 'Antecedentes clínicos',
      question: '¿Existen alergias, medicamentos o indicaciones médicas relevantes?',
      suggestions: [
        'Sin alergias conocidas ni medicación permanente; porta copia digital de carnet de vacunas y seguro médico.',
        'Porta receta médica actualizada y cobertura de seguro de viaje internacional activa.',
        'Se adjunta ficha médica preventiva en la bóveda CoParenta_Familia.',
      ],
    },
  ],
  'distribucion-bienes': [
    {
      id: 'real_estate',
      topic: 'Inmuebles comunes',
      question: '¿Cuál será el destino de la vivienda o inmuebles incluidos en el patrimonio común?',
      suggestions: [
        'Venta consensuada a valor de tasación comercial y reparto del remanente neto tras cancelar hipoteca.',
        'Adjudicación a una de las partes con compensación económica equivalente a la cuota neta de la otra parte.',
        'Uso temporal asignado al progenitor custodio hasta la liquidación definitiva en un plazo de 24 meses.',
      ],
    },
    {
      id: 'debts',
      topic: 'Liquidación de pasivos',
      question: '¿Cómo se asumirán o cancelarán las deudas y obligaciones comunes vigentes?',
      suggestions: [
        'Cancelación prioritaria de hipotecas y pasivos comunes con cargo al patrimonio líquido antes del reparto final.',
        'Asunción proporcional de deudas conforme al porcentaje de adjudicación pactado, liberando recíprocamente a las partes.',
        'Cada parte asume exclusivamente las deudas asociadas al bien específico que se le adjudica.',
      ],
    },
    {
      id: 'transfer_timeline',
      topic: 'Plazos de entrega y escrituración',
      question: '¿En qué plazo se ejecutarán las transferencias, traspasos y entregas materiales?',
      suggestions: [
        'Dentro de los 60 días calendario siguientes a la firma electrónica, compartiendo gastos notariales en partes iguales.',
        'Entrega material de bienes muebles en 15 días y escrituración registral en un máximo de 90 días.',
        'Ejecución escalonada con acta de entrega y respaldo probatorio en la bóveda CoParenta_Patrimonio.',
      ],
    },
  ],
};
