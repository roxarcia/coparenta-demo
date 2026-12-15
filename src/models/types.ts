/**
 * CoParenta (CobraTEK) — Capa de Modelos (MVC)
 * Define las interfaces de dominio y contratos de datos desacoplados de la UI.
 */

export type UserRole = 'owner' | 'editor' | 'viewer';

export interface ActorProfile {
  id: string;
  name: string;
  label: string;
  roleTitle: string;
  role: UserRole;
  email: string;
  canEditDocuments: boolean;
  canSignDocuments: boolean;
  canManageVault: boolean;
  canRevokeLinks: boolean;
}

export type LegalTemplateType = 'child_support' | 'parenting_plan' | 'travel_auth';

export interface LegalTemplate {
  id: string;
  type: LegalTemplateType;
  code: string;
  title: string;
  subtitle: string;
  category: string;
  estimatedMinutes: number;
  description: string;
  defaultVault: VaultName;
  defaultFolder: string;
  fileSlug: string;
}

export type VaultName = 'CoParenta_Familia' | 'CoParenta_Patrimonio';

export interface DocumentItem {
  id: string;
  vault: string;
  folder: string;
  file_name: string;
  file_type: string;
  file_size: string;
  version: string;
  status: string;
  html_content: string | null;
  signature_data: string | null;
  hash_sha256: string | null;
  created_at: string;
}

export interface SharedLink {
  id: string;
  token: string;
  document_id: string;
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
  protocol: 'CobraTEK-Vault-API/1.0';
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
  vault: VaultName;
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

export interface ChildSupportFormData {
  custodialParentName: string;
  custodialParentIncome: number;
  obligatedParentName: string;
  obligatedParentIncome: number;
  minorName: string;
  minorAge: number;
  schoolExpense: number;
  healthInsuranceExpense: number;
  jurisdiction: string;
  paymentDayOfMonth: number;
  paymentMethod: string;
}

export interface ChildSupportCalculation {
  totalIncome: number;
  custodialSharePercent: number;
  obligatedSharePercent: number;
  baseObligation: number;
  extraordinaryExpenses: number;
  totalMonthlyNeed: number;
  obligatedMonthlyQuota: number;
  custodialMonthlyQuota: number;
}

export interface ParentingPlanFormData {
  custodialParentName: string;
  nonCustodialParentName: string;
  minorName: string;
  jurisdiction: string;
  effectiveDate: string;
  legalCustodyType: string;
  physicalCustodyType: string;
  sharedCustodyDescription: string;
  decisionMakingProtocol: string;
  communicationChannel: string;
  disputeResolutionMethod: string;
}

export interface TravelAuthFormData {
  minorName: string;
  minorDocumentId: string;
  authorizingParentName: string;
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

export interface CoParentingAiQuestion {
  id: string;
  topic: string;
  question: string;
  suggestions: string[];
}
