/**
 * CoParenta (CobraTEK) — Servicio de API Interna de Bóveda Cifrada
 * Simula una API REST segura sobre Supabase (tablas `coparenta_documents` y
 * `coparenta_shared_links`) con metadatos TLS 1.3 y AES-256 Zero-Knowledge,
 * precarga automática de documentos piloto y fallback transparente a localStorage.
 */

import { PILOT_DOCUMENTS } from '../models/pilotData';
import {
  DocumentItem,
  SecurityMetadata,
  SharedLink,
  VaultApiResponse,
} from '../models/types';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LS_DOCS_KEY = 'coparenta_vault_documents_v1';
const LS_LINKS_KEY = 'coparenta_vault_shared_links_v1';
const REALTIME_BROADCAST_CHANNEL = 'coparenta_shared_links_realtime';

function buildSecurityMeta(): SecurityMetadata {
  const randomSuffix = Math.random().toString(36).slice(2, 10).toUpperCase();
  return {
    transport: 'TLS 1.3',
    encryption: 'AES-256 Zero-Knowledge',
    timestamp: new Date().toISOString(),
    requestId: `CPV-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`,
    protocol: 'CobraTEK-Vault-API/1.0',
  };
}

function generateUuidFallback(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateSecurityCode(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateShareToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = 'cp-';
  for (let i = 0; i < 18; i += 1) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

function readLocalDocs(): DocumentItem[] {
  try {
    const raw = localStorage.getItem(LS_DOCS_KEY);
    if (!raw) {
      const seeded: DocumentItem[] = PILOT_DOCUMENTS.map((doc, idx) => ({
        ...doc,
        id: generateUuidFallback(),
        created_at: new Date(Date.now() - (idx + 1) * 86400000).toISOString(),
      }));
      localStorage.setItem(LS_DOCS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as DocumentItem[];
  } catch {
    return [];
  }
}

function writeLocalDocs(docs: DocumentItem[]): void {
  localStorage.setItem(LS_DOCS_KEY, JSON.stringify(docs));
}

function readLocalLinks(): SharedLink[] {
  try {
    const raw = localStorage.getItem(LS_LINKS_KEY);
    return raw ? (JSON.parse(raw) as SharedLink[]) : [];
  } catch {
    return [];
  }
}

function writeLocalLinks(links: SharedLink[]): void {
  localStorage.setItem(LS_LINKS_KEY, JSON.stringify(links));
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(REALTIME_BROADCAST_CHANNEL);
    channel.postMessage({ type: 'LINKS_UPDATED', timestamp: Date.now() });
    channel.close();
  }
}

/**
 * Obtiene todos los documentos de la bóveda.
 * Si Supabase está activo y la tabla está vacía, precarga el caso piloto automáticamente.
 */
export async function fetchVaultDocuments(): Promise<VaultApiResponse<DocumentItem[]>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('coparenta_documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!data || data.length === 0) {
        const { data: seeded, error: seedError } = await supabase
          .from('coparenta_documents')
          .insert(PILOT_DOCUMENTS)
          .select('*')
          .order('created_at', { ascending: false });

        if (seedError) throw seedError;
        return {
          ok: true,
          data: (seeded as DocumentItem[]) || [],
          source: 'supabase',
          securityMeta,
        };
      }

      return {
        ok: true,
        data: data as DocumentItem[],
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Fallback a localStorage:', err);
    }
  }

  return {
    ok: true,
    data: readLocalDocs(),
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Crea y almacena un nuevo documento cifrado en la bóveda.
 */
export async function createVaultDocument(
  payload: Omit<DocumentItem, 'id' | 'created_at'>
): Promise<VaultApiResponse<DocumentItem>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('coparenta_documents')
        .insert([payload])
        .select('*')
        .single();

      if (error) throw error;
      return {
        ok: true,
        data: data as DocumentItem,
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error insertando en Supabase, usando localStorage:', err);
    }
  }

  const newDoc: DocumentItem = {
    ...payload,
    id: generateUuidFallback(),
    created_at: new Date().toISOString(),
  };
  const current = readLocalDocs();
  writeLocalDocs([newDoc, ...current]);
  return {
    ok: true,
    data: newDoc,
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Renombra un documento respetando el Protocolo CobraTEK (AAAA-MM_...).
 */
export async function renameVaultDocument(
  id: string,
  newFileName: string
): Promise<VaultApiResponse<DocumentItem>> {
  const securityMeta = buildSecurityMeta();

  if (!/^\d{4}-\d{2}_/.test(newFileName)) {
    return {
      ok: false,
      data: null,
      error: 'El nombre debe seguir el Protocolo CobraTEK iniciando con AAAA-MM_ (ej. 2026-04_Acuerdo_v1.pdf).',
      source: isSupabaseConfigured ? 'supabase' : 'localStorage',
      securityMeta,
    };
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('coparenta_documents')
        .update({ file_name: newFileName })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;
      return {
        ok: true,
        data: data as DocumentItem,
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error renombrando en Supabase, usando localStorage:', err);
    }
  }

  const docs = readLocalDocs();
  let updated: DocumentItem | null = null;
  const next = docs.map((d) => {
    if (d.id === id) {
      updated = { ...d, file_name: newFileName };
      return updated;
    }
    return d;
  });
  writeLocalDocs(next);

  return {
    ok: Boolean(updated),
    data: updated,
    error: updated ? undefined : 'Documento no encontrado.',
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Obtiene todos los enlaces externos compartidos (opcionalmente filtrados por documento).
 */
export async function fetchSharedLinks(
  documentId?: string
): Promise<VaultApiResponse<SharedLink[]>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('coparenta_shared_links')
        .select('*')
        .order('created_at', { ascending: false });

      if (documentId) {
        query = query.eq('document_id', documentId);
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        ok: true,
        data: (data as SharedLink[]) || [],
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error consultando enlaces en Supabase:', err);
    }
  }

  const allLinks = readLocalLinks();
  const filtered = documentId
    ? allLinks.filter((l) => l.document_id === documentId)
    : allLinks;

  return {
    ok: true,
    data: filtered,
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Genera un enlace probatorio revocable con código de seguridad de 6 caracteres.
 */
export async function createSharedLink(params: {
  documentId: string;
  fileName: string;
  expiresAt: string;
}): Promise<VaultApiResponse<SharedLink>> {
  const securityMeta = buildSecurityMeta();
  const payload = {
    token: generateShareToken(),
    document_id: params.documentId,
    file_name: params.fileName,
    security_code: generateSecurityCode(6),
    expires_at: params.expiresAt,
    is_active: true,
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('coparenta_shared_links')
        .insert([payload])
        .select('*')
        .single();

      if (error) throw error;
      return {
        ok: true,
        data: data as SharedLink,
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error creando enlace en Supabase:', err);
    }
  }

  const newLink: SharedLink = {
    ...payload,
    id: generateUuidFallback(),
    created_at: new Date().toISOString(),
  };
  const current = readLocalLinks();
  writeLocalLinks([newLink, ...current]);
  return {
    ok: true,
    data: newLink,
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Revoca un enlace compartido actualizando `is_active = false` en tiempo real.
 */
export async function revokeSharedLink(
  linkId: string
): Promise<VaultApiResponse<SharedLink>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('coparenta_shared_links')
        .update({ is_active: false })
        .eq('id', linkId)
        .select('*')
        .single();

      if (error) throw error;
      return {
        ok: true,
        data: data as SharedLink,
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error revocando enlace en Supabase:', err);
    }
  }

  const links = readLocalLinks();
  let updated: SharedLink | null = null;
  const next = links.map((l) => {
    if (l.id === linkId) {
      updated = { ...l, is_active: false };
      return updated;
    }
    return l;
  });
  writeLocalLinks(next);

  return {
    ok: Boolean(updated),
    data: updated,
    error: updated ? undefined : 'Enlace no encontrado.',
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Consulta un enlace público por su token y recupera el expediente asociado.
 */
export async function getSharedBundleByToken(
  token: string
): Promise<VaultApiResponse<{ link: SharedLink; document: DocumentItem | null }>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: linkData, error: linkError } = await supabase
        .from('coparenta_shared_links')
        .select('*')
        .eq('token', token)
        .maybeSingle();

      if (linkError) throw linkError;
      if (!linkData) {
        return {
          ok: false,
          data: null,
          error: 'Enlace no encontrado o eliminado.',
          source: 'supabase',
          securityMeta,
        };
      }

      const typedLink = linkData as SharedLink;
      const { data: docData } = await supabase
        .from('coparenta_documents')
        .select('*')
        .eq('id', typedLink.document_id)
        .maybeSingle();

      return {
        ok: true,
        data: {
          link: typedLink,
          document: (docData as DocumentItem) || null,
        },
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error leyendo token en Supabase:', err);
    }
  }

  const link = readLocalLinks().find((l) => l.token === token) || null;
  if (!link) {
    return {
      ok: false,
      data: null,
      error: 'Enlace no encontrado o eliminado.',
      source: 'localStorage',
      securityMeta,
    };
  }
  const doc = readLocalDocs().find((d) => d.id === link.document_id) || null;

  return {
    ok: true,
    data: { link, document: doc },
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Suscripción en tiempo real a cambios de revocación/eliminación de un enlace compartido.
 * Usa Supabase Realtime (postgres_changes) cuando está conectado, o BroadcastChannel +
 * storage events en modo resiliente local.
 */
export function subscribeToSharedLinkChanges(
  token: string,
  onLinkChange: (updatedLink: SharedLink | null) => void
): () => void {
  if (isSupabaseConfigured && supabase) {
    const client = supabase;
    const channel = client
      .channel(`coparenta-shared-${token}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'coparenta_shared_links',
          filter: `token=eq.${token}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            onLinkChange(null);
          } else if (payload.new) {
            onLinkChange(payload.new as SharedLink);
          }
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }

  // Fallback resiliente entre pestañas usando BroadcastChannel + storage event
  const handleLocalSync = () => {
    const found = readLocalLinks().find((l) => l.token === token) || null;
    onLinkChange(found);
  };

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    bc = new BroadcastChannel(REALTIME_BROADCAST_CHANNEL);
    bc.onmessage = handleLocalSync;
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === LS_LINKS_KEY) {
      handleLocalSync();
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    if (bc) bc.close();
  };
}
