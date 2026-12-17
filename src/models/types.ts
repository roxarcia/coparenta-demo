/**
 * CoParenta by CobraTEK — Capa de Modelos (MVC)
 * Contratos TypeScript de dominio completamente desacoplados de la UI.
 */

export type UserRole = 'owner' | 'editor' | 'viewer';

export interface ActorProfile {
  id: string;
  name: string;
  firstName: string;
  label: string;
  roleTitle: string;
  role: UserRole;
  email: string;
  canEditDocuments: boolean;
  canSignDocuments: boolean;
  canManageVault: boolean;
  canRevokeLinks: boolean;
}

export type LegalTemplateType = 'manutencion' | 'permiso-viaje' | 'distribucion-bienes';

export interface LegalTemplate {
  id: string;
  type: LegalTemplateType;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  category: string;
  estimatedMinutes: number;
  description: string;
  defaultVault: string;
  defaultFolder: string;
  fileSlug: string;
}

export interface VaultItem {
  id: string;
  name: string;
  folders: string[];
  description: string;
  access_key?: string | null;
  access_code?: string | null;
  created_at: string;
}

export interface DocumentItem {
  id: string;
  vault: string;
  folder: string;
  file_name: string;
  file_type: string;
  file_size: string;
  version: string;
  status: string;
  template_type?: LegalTemplateType | null;
  form_data?: Record<string, unknown> | null;
  html_content: string | null;
  signature_data: string | null;
  hash_sha256: string | null;
  created_at: string;
}

export type ShareScope = 'document' | 'vault';
export type SharePermission = 'viewer' | 'editor';

export interface SharedLink {
  id: string;
  token: string;
  scope: ShareScope;
  permission: SharePermission;
  vault_name: string | null;
  document_id: string | null;
  file_name: string;
  security_code: string;
  expires_at: string;
  is_active: boolean;
  created_at: string;
}

export interface SecurityMetadata {
  transport: 'TLS 1.3';
  encryption: 'AES-256 Zero-Knowledge';
  timestamp: string;
  requestId: string;
  protocol: 'CobraTEK-Vault-API/2.0';
}

export interface VaultApiResponse<T> {
  ok: boolean;
  data: T | null;
  error?: string;
  source: 'supabase' | 'localStorage';
  securityMeta: SecurityMetadata;
}

export interface Collaborator {
  id: string;
  email: string;
  name: string;
  role: 'Viewer' | 'Editor';
  vault: string;
  invitedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  securityContext: string;
  result: 'OK' | 'DENIED' | 'REVOKED';
}

export interface SignaturePayload {
  signerName: string;
  signerRole: string;
  mode: 'draw' | 'type';
  imageDataUrl: string;
  signedAtUtc: string;
  hashSha256: string;
}

export interface ProofAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  category: string;
  uploadedAt: string;
}

export interface ChildExpenseItem {
  id: string;
  label: string;
  amount: string;
}

/**
 * Formularios 100% vacíos al iniciar (cadenas vacías + placeholders orientativos).
 */
export interface ChildSupportFormData {
  currency: string;
  custodialParentName: string;
  custodialParentId: string;
  custodialParentIncome: string;
  obligatedParentName: string;
  obligatedParentId: string;
  obligatedParentIncome: string;
  minorName: string;
  minorAge: string;
  minorDocumentId: string;
  schoolExpense: string;
  healthInsuranceExpense: string;
  extraExpenses: ChildExpenseItem[];
  jurisdiction: string;
  paymentDayOfMonth: string;
  paymentMethod: string;
  additionalAgreements: string;
  proofAttachments: ProofAttachment[];
}

export interface ChildSupportCalculation {
  hasIncomeData: boolean;
  totalIncome: number;
  custodialSharePercent: number;
  obligatedSharePercent: number;
  baseObligation: number;
  extraExpensesTotal: number;
  extraordinaryExpenses: number;
  totalMonthlyNeed: number;
  obligatedMonthlyQuota: number;
  custodialMonthlyQuota: number;
}

export interface TravelAuthFormData {
  minorName: string;
  minorDocumentId: string;
  authorizingParentName: string;
  authorizingParentId: string;
  travelingCompanionName: string;
  companionRelation: string;
  companionDocumentId: string;
  destinationCountryCity: string;
  departureDate: string;
  returnDate: string;
  airlineOrTransport: string;
  lodgingAddress: string;
  emergencyPhone: string;
  includeMedicalAuth: boolean;
  medicalNotes: string;
}

export interface AssetDistributionFormData {
  currency: string;
  partyAName: string;
  partyAId: string;
  partyBName: string;
  partyBId: string;
  jurisdiction: string;
  effectiveDate: string;
  realEstateValue: string;
  financialAssetsValue: string;
  vehiclesAndMovablesValue: string;
  otherAssetsDescription: string;
  mortgageDebtValue: string;
  otherDebtsValue: string;
  partyASharePercent: string;
  adjudicationDescription: string;
}

export interface AssetDistributionCalculation {
  hasValues: boolean;
  totalAssets: number;
  totalLiabilities: number;
  netCommonEquity: number;
  partyASharePercent: number;
  partyBSharePercent: number;
  partyAAmount: number;
  partyBAmount: number;
}

export interface AiHelperQuestion {
  id: string;
  topic: string;
  question: string;
  suggestions: string[];
}

export type AssistantMode = 'crear' | 'consulta' | 'analizar';

export interface AssistantActionCard {
  label: string;
  description: string;
  route: string;
  templateType: LegalTemplateType;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  mode: AssistantMode;
  text: string;
  attachments?: ProofAttachment[];
  actionCards?: AssistantActionCard[];
  timestamp: string;
  isStreaming?: boolean;
}
