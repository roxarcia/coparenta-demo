/**
 * CoParenta (CobraTEK) — Datos Semilla y Caso Piloto
 * Contiene actores, plantillas legales, documentos base y preguntas del asistente IA.
 */

import {
  ActorProfile,
  ChildSupportFormData,
  Collaborator,
  CoParentingAiQuestion,
  DocumentItem,
  LegalTemplate,
  ParentingPlanFormData,
  TravelAuthFormData,
  VaultName,
} from './types';

export const ACTORS: ActorProfile[] = [
  {
    id: 'actor-carlos',
    name: 'Carlos Mendoza',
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
    id: 'tpl-child-support',
    type: 'child_support',
    code: 'RF-R01 / RF-R02',
    title: 'Cálculo y Acuerdo de Manutención Infantil',
    subtitle: 'Asistente IA con análisis de ingresos y proporcionalidad',
    category: 'Obligaciones Alimentarias',
    estimatedMinutes: 8,
    description:
      'Adjunta constancias de ingresos, ejecuta el cálculo proporcional guiado por IA y genera un acuerdo formal listo para firma electrónica y custodia.',
    defaultVault: 'CoParenta_Familia',
    defaultFolder: 'Acuerdos_y_Adendas',
    fileSlug: 'Acuerdo_Manutencion_Infantil',
  },
  {
    id: 'tpl-parenting-plan',
    type: 'parenting_plan',
    code: 'RF-R03',
    title: 'Plan de Crianza / Custodia',
    subtitle: 'Cuestionario paso a paso con redacción asistida por IA',
    category: 'Guarda y Crianza',
    estimatedMinutes: 10,
    description:
      'Define custodia legal, régimen de convivencia física, traslados, vacaciones y resolución de conflictos con validación obligatoria de cláusulas.',
    defaultVault: 'CoParenta_Familia',
    defaultFolder: 'Acuerdos_y_Adendas',
    fileSlug: 'Plan_de_Crianza_Custodia',
  },
  {
    id: 'tpl-travel-auth',
    type: 'travel_auth',
    code: 'RF-R04',
    title: 'Autorización Temporal de Viaje para Menores',
    subtitle: 'Permiso formal con cobertura médica de emergencia',
    category: 'Permisos y Traslados',
    estimatedMinutes: 5,
    description:
      'Genera un permiso temporal verificable indicando destino, itinerario, acompañante responsable y consentimiento médico temporal.',
    defaultVault: 'CoParenta_Familia',
    defaultFolder: 'Ordinarios',
    fileSlug: 'Autorizacion_Viaje_Menor',
  },
];

export const VAULT_STRUCTURE: Record<VaultName, string[]> = {
  CoParenta_Familia: ['Acuerdos_y_Adendas', 'Ordinarios'],
  CoParenta_Patrimonio: ['General'],
};

export const PILOT_CHILD_SUPPORT_DATA: ChildSupportFormData = {
  custodialParentName: 'Carlos Mendoza',
  custodialParentIncome: 3200,
  obligatedParentName: 'Valeria Rivas',
  obligatedParentIncome: 2100,
  minorName: 'Luis Mateo Mendoza Rivas',
  minorAge: 8,
  schoolExpense: 450,
  healthInsuranceExpense: 120,
  jurisdiction: 'Jurisdicción Familiar Metropolitana',
  paymentDayOfMonth: 5,
  paymentMethod: 'Transferencia bancaria verificable a cuenta designada',
};

export const INITIAL_PARENTING_PLAN_DATA: ParentingPlanFormData = {
  custodialParentName: 'Carlos Mendoza',
  nonCustodialParentName: 'Valeria Rivas',
  minorName: 'Luis Mateo Mendoza Rivas',
  jurisdiction: 'Jurisdicción Familiar Metropolitana',
  effectiveDate: '2026-04-01',
  legalCustodyType: 'Custodia Legal Conjunta (decisiones compartidas en salud y educación)',
  physicalCustodyType: 'Custodia Física Compartida con residencia principal con Progenitor Custodio',
  sharedCustodyDescription: '',
  decisionMakingProtocol: 'Consenso escrito en plataforma CoParenta con plazo máximo de 72 horas',
  communicationChannel: 'Canal trazable de CoParenta y llamadas diarias de 19:00 a 19:30',
  disputeResolutionMethod: 'Mediación familiar certificada previa a cualquier acción judicial',
};

export const INITIAL_TRAVEL_AUTH_DATA: TravelAuthFormData = {
  minorName: 'Luis Mateo Mendoza Rivas',
  minorDocumentId: 'PAS-LM-904821',
  authorizingParentName: 'Valeria Rivas',
  travelingCompanionName: 'Carlos Mendoza',
  companionRelation: 'Progenitor Custodio (Padre)',
  companionDocumentId: 'ID-CM-441092',
  destinationCountryCity: 'San José, Costa Rica',
  departureDate: '2026-07-10',
  returnDate: '2026-07-20',
  airlineOrTransport: 'Vuelo comercial directo — Aerolínea Regional #412',
  lodgingAddress: 'Hotel Residencial Parque Sabana, Suite 402, San José',
  emergencyPhone: '+1 (555) 234-8910',
  includeMedicalAuth: true,
  medicalNotes:
    'Sin alergias conocidas. Cuenta con póliza médica internacional vigente bajo cobertura familiar.',
};

export const COPARENTING_AI_QUESTIONS: CoParentingAiQuestion[] = [
  {
    id: 'weekdays',
    topic: 'Entre semana',
    question: '¿Cómo desean organizar la convivencia escolar de lunes a viernes?',
    suggestions: [
      'Residencia principal con Carlos; cenas con Valeria martes y jueves de 17:00 a 20:00.',
      'Alternancia 2-2-3 semanal coordinada con el horario del colegio.',
      'Lunes a miércoles con Carlos; jueves y viernes con Valeria.',
    ],
  },
  {
    id: 'weekends',
    topic: 'Fines de semana',
    question: '¿Cuál será la distribución de los fines de semana regulares?',
    suggestions: [
      'Fines de semana alternos desde el viernes a la salida del colegio hasta el domingo a las 19:00.',
      'Dos fines de semana consecutivos alternos con pernocta completa.',
      'Fines de semana alternos de sábado 09:00 a domingo 19:00.',
    ],
  },
  {
    id: 'holidays',
    topic: 'Vacaciones escolares',
    question: '¿Cómo dividirán las vacaciones de verano y recesos escolares largos?',
    suggestions: [
      'División equitativa al 50% en bloques de dos semanas, avisando itinerario con 30 días de anticipación.',
      'Primera mitad del receso con Carlos en años pares y segunda mitad con Valeria (invirtiéndose en impares).',
      'Dos semanas consecutivas garantizadas para cada progenitor durante julio y agosto.',
    ],
  },
  {
    id: 'transfers',
    topic: 'Traslados y entregas',
    question: '¿Dónde y cómo se realizarán los traslados e intercambios del menor?',
    suggestions: [
      'El progenitor que inicia su periodo recoge al menor en el colegio o en el domicilio habitual con tolerancia de 15 minutos.',
      'Punto de entrega neutral en el centro escolar o domicilio principal, notificando llegada por CoParenta.',
      'Traslados compartidos: entrega por quien concluye su turno y retorno coordinado.',
    ],
  },
  {
    id: 'special_dates',
    topic: 'Fechas especiales',
    question: '¿Qué regla aplicará para cumpleaños, Día del Padre/Madre y festividades?',
    suggestions: [
      'Día de la Madre con Valeria, Día del Padre con Carlos; Navidad y Año Nuevo alternados por año par/impar; cumpleaños compartido.',
      'Alternancia anual completa de festividades principales y videollamada garantizada en cumpleaños.',
      'Festividades nacionales divididas en dos bloques horarios (mañana y tarde) cada año.',
    ],
  },
];

export const INITIAL_COLLABORATORS: Collaborator[] = [
  {
    id: 'collab-valeria',
    email: 'valeria.rivas@coparenta.demo',
    name: 'Valeria Rivas',
    role: 'Editor',
    vault: 'CoParenta_Familia',
    invitedAt: '2026-02-14',
  },
  {
    id: 'collab-elena',
    email: 'elena.mendez@bufetefamiliar.demo',
    name: 'Dra. Elena Méndez',
    role: 'Viewer',
    vault: 'CoParenta_Familia',
    invitedAt: '2026-03-01',
  },
];

export const PILOT_DOCUMENTS: Omit<DocumentItem, 'id' | 'created_at'>[] = [
  {
    vault: 'CoParenta_Familia',
    folder: 'Acuerdos_y_Adendas',
    file_name: '2026-03_Convenio_Marco_Coparentalidad_v1_Firmado.pdf',
    file_type: 'application/pdf',
    file_size: '248 KB',
    version: 'v1',
    status: 'Firmado',
    html_content: `
      <div style="font-family: Georgia, serif; color: #0f172a; line-height: 1.65; padding: 12px;">
        <div style="border-bottom: 2px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 18px;">
          <p style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #475569; margin: 0;">CoParenta · Expediente Familiar Certificado</p>
          <h1 style="font-size: 20px; margin: 6px 0 0 0; color: #0f172a;">CONVENIO MARCO DE COPARENTALIDAD RESPONSABLE</h1>
          <p style="font-size: 12px; color: #64748b; margin: 4px 0 0 0;">Menor beneficiario: Luis Mateo Mendoza Rivas · Versión v1</p>
        </div>
        <p><strong>PRIMERA (PARTES):</strong> Comparecen libremente <strong>Carlos Mendoza</strong> (Progenitor Custodio) y <strong>Valeria Rivas</strong> (Progenitor Obligado), ambos en pleno ejercicio de la patria potestad sobre el menor <strong>Luis Mateo Mendoza Rivas</strong>.</p>
        <p><strong>SEGUNDA (PRINCIPIO RECTOR):</strong> Ambas partes acuerdan que toda decisión educativa, médica y formativa priorizará el interés superior del menor, manteniendo comunicación respetuosa y documentada en la plataforma CoParenta.</p>
        <p><strong>TERCERA (CUSTODIA DOCUMENTAL):</strong> Los acuerdos, adendas, constancias y autorizaciones se archivarán en la bóveda cifrada <code>CoParenta_Familia</code> siguiendo la nomenclatura estandarizada del Protocolo CobraTEK.</p>
        <div style="margin-top: 24px; padding: 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; font-family: monospace; font-size: 11px;">
          <div><strong>SELLO DE INTEGRIDAD DIGITAL COPARENTA</strong></div>
          <div>Firmado electrónicamente por: Carlos Mendoza y Valeria Rivas</div>
          <div>Marca temporal UTC: 2026-03-10T16:42:11Z</div>
          <div>Hash SHA-256: 9f4e2a8c1b7d0e53c6a92f4183d0b5e7c2a19d84f603b1e5a8c47d2901f3b6e2</div>
        </div>
      </div>
    `,
    signature_data: 'Carlos Mendoza / Valeria Rivas (Firma Digital Certificada)',
    hash_sha256: '9f4e2a8c1b7d0e53c6a92f4183d0b5e7c2a19d84f603b1e5a8c47d2901f3b6e2',
  },
  {
    vault: 'CoParenta_Familia',
    folder: 'Ordinarios',
    file_name: '2026-03_Constancia_Colegiatura_LuisMateo_v1_Verificado.pdf',
    file_type: 'application/pdf',
    file_size: '134 KB',
    version: 'v1',
    status: 'Verificado',
    html_content: `
      <div style="font-family: Georgia, serif; color: #0f172a; line-height: 1.65; padding: 12px;">
        <div style="border-bottom: 2px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 18px;">
          <p style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #475569; margin: 0;">CoParenta · Soporte Ordinario de Gastos</p>
          <h1 style="font-size: 19px; margin: 6px 0 0 0;">CONSTANCIA DE COLEGIATURA Y SEGURO ESCOLAR</h1>
        </div>
        <p><strong>Estudiante:</strong> Luis Mateo Mendoza Rivas (Grado 3° Primaria)</p>
        <p><strong>Mensualidad Escolar Verificada:</strong> $450.00 USD / mes</p>
        <p><strong>Póliza de Seguro Médico Infantil:</strong> $120.00 USD / mes</p>
        <p><strong>Total Gastos Extraordinarios Mensuales:</strong> $570.00 USD / mes</p>
        <p style="font-size: 12px; color: #475569;">Documento archivado como respaldo verificable para el cálculo proporcional de obligaciones alimentarias.</p>
      </div>
    `,
    signature_data: null,
    hash_sha256: '3c8a1f94d2e07b6541c9e8a20b5f7d1c63e9a4b820d7f1c54e8a92b30d6f4e11',
  },
  {
    vault: 'CoParenta_Patrimonio',
    folder: 'General',
    file_name: '2026-02_Inventario_Bienes_y_Polizas_v1_Firmado.pdf',
    file_type: 'application/pdf',
    file_size: '312 KB',
    version: 'v1',
    status: 'Firmado',
    html_content: `
      <div style="font-family: Georgia, serif; color: #0f172a; line-height: 1.65; padding: 12px;">
        <div style="border-bottom: 2px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 18px;">
          <p style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #475569; margin: 0;">CoParenta · Bóveda Patrimonial Cifrada</p>
          <h1 style="font-size: 19px; margin: 6px 0 0 0;">INVENTARIO PATRIMONIAL Y BENEFICIARIOS DE PÓLIZAS</h1>
        </div>
        <p><strong>Titularidad y Resguardo:</strong> Registro consolidado de fondo educativo y póliza de seguro de vida cuyo beneficiario directo es el menor <strong>Luis Mateo Mendoza Rivas</strong>.</p>
        <ul>
          <li>Fondo Universitario Fideicomiso Educativo #FE-2026-884 (Aportes conjuntos)</li>
          <li>Póliza de Seguro Médico Familiar #SM-774120 ($120.00 USD/mes)</li>
        </ul>
        <div style="margin-top: 20px; padding: 10px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; font-family: monospace; font-size: 11px;">
          <div><strong>Hash SHA-256:</strong> 7b2d9e41f8c30a56d1e7b942c8f0a351e6d2b489c0f7a135e8d4b290c6f1a823</div>
        </div>
      </div>
    `,
    signature_data: 'Carlos Mendoza (Propietario)',
    hash_sha256: '7b2d9e41f8c30a56d1e7b942c8f0a351e6d2b489c0f7a135e8d4b290c6f1a823',
  },
];
