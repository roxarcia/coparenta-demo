/**
 * CoParenta by CobraTEK — Servicio de API Interna de Bóveda Cifrada
 * Simula una API REST sobre Supabase (`coparenta_vaults`, `coparenta_documents`
 * y `coparenta_shared_links`) con metadatos TLS 1.3 y AES-256 Zero-Knowledge,
 * soporte de compartición por documento o bóveda completa y fallback a localStorage.
 *
 * Nota: Las tablas de documentos inician vacías (0 documentos precargados).
 */

import { DEFAULT_VAULTS } from '../models/pilotData';
import {
  DocumentItem,
  SecurityMetadata,
  SharedLink,
  SharePermission,
  ShareScope,
  VaultApiResponse,
  VaultItem,
} from '../models/types';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LS_VAULTS_KEY = 'coparenta_vaults_v2';
const LS_DOCS_KEY = 'coparenta_documents_v2';
const LS_LINKS_KEY = 'coparenta_shared_links_v2';
const REALTIME_BROADCAST_CHANNEL = 'coparenta_shared_links_realtime';

function buildSecurityMeta(): SecurityMetadata {
  const randomSuffix = Math.random().toString(36).slice(2, 10).toUpperCase();
  return {
    transport: 'TLS 1.3',
    encryption: 'AES-256 Zero-Knowledge',
    timestamp: new Date().toISOString(),
    requestId: `CPV-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`,
    protocol: 'CobraTEK-Vault-API/2.0',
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

export function generateShareToken(permission: SharePermission = 'viewer'): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const prefix = permission === 'editor' ? 'cp-e-' : 'cp-v-';
  let token = prefix;
  for (let i = 0; i < 16; i += 1) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

function normalizeSharedLink(raw: Partial<SharedLink>): SharedLink {
  const token = raw.token || '';
  const permission: SharePermission =
    raw.permission === 'editor' || token.startsWith('cp-e-') ? 'editor' : 'viewer';
  return {
    ...(raw as SharedLink),
    scope: (raw.scope || 'document') as ShareScope,
    permission,
  };
}

const VAULT_META_REGEX = /\n?<!--CPVAULT:(\{[\s\S]*?\})-->$/;

function encodeVaultDescription(
  plainDescription: string,
  accessKey?: string | null,
  accessCode?: string | null
): string {
  const cleanDesc = plainDescription.replace(VAULT_META_REGEX, '').trim();
  const k = accessKey?.trim();
  const c = accessCode?.trim();
  if (!k && !c) return cleanDesc;
  const meta = JSON.stringify({ k: k || null, c: c || null });
  return `${cleanDesc}\n<!--CPVAULT:${meta}-->`;
}

function decodeVaultItem(raw: VaultItem): VaultItem {
  const desc = raw.description || '';
  const match = desc.match(VAULT_META_REGEX);
  let parsedKey = raw.access_key ?? null;
  let parsedCode = raw.access_code ?? null;
  if (match) {
    try {
      const parsed = JSON.parse(match[1]) as { k?: string | null; c?: string | null };
      parsedKey = parsed.k ?? parsedKey;
      parsedCode = parsed.c ?? parsedCode;
    } catch {
      // ignore malformed metadata
    }
  }
  return {
    ...raw,
    description: desc.replace(VAULT_META_REGEX, '').trim(),
    access_key: parsedKey,
    access_code: parsedCode,
  };
}

function readLocalVaults(): VaultItem[] {
  try {
    const raw = localStorage.getItem(LS_VAULTS_KEY);
    if (!raw) {
      const defaults: VaultItem[] = DEFAULT_VAULTS.map((v) => ({
        ...v,
        id: generateUuidFallback(),
        created_at: new Date().toISOString(),
      }));
      localStorage.setItem(LS_VAULTS_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return (JSON.parse(raw) as VaultItem[]).map(decodeVaultItem);
  } catch {
    return [];
  }
}

function writeLocalVaults(vaults: VaultItem[]): void {
  localStorage.setItem(LS_VAULTS_KEY, JSON.stringify(vaults));
}

function readLocalDocs(): DocumentItem[] {
  try {
    const raw = localStorage.getItem(LS_DOCS_KEY);
    return raw ? (JSON.parse(raw) as DocumentItem[]) : [];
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
 * Obtiene el catálogo de bóvedas cifradas (`CoParenta_Familia`, `CoParenta_Patrimonio`
 * y cualquier bóveda personalizada creada por el usuario).
 */
export async function fetchVaults(): Promise<VaultApiResponse<VaultItem[]>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('coparenta_vaults')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (!data || data.length === 0) {
        const { data: seeded, error: seedError } = await supabase
          .from('coparenta_vaults')
          .upsert(DEFAULT_VAULTS, { onConflict: 'name' })
          .select('*')
          .order('created_at', { ascending: true });

        if (seedError) throw seedError;
        return {
          ok: true,
          data: ((seeded as VaultItem[]) || []).map(decodeVaultItem),
          source: 'supabase',
          securityMeta,
        };
      }

      return {
        ok: true,
        data: (data as VaultItem[]).map(decodeVaultItem),
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Fallback a localStorage en fetchVaults:', err);
    }
  }

  return {
    ok: true,
    data: readLocalVaults(),
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Crea una nueva bóveda cifrada personalizada.
 */
export async function createVault(params: {
  name: string;
  folders?: string[];
  description?: string;
  accessKey?: string;
  accessCode?: string;
}): Promise<VaultApiResponse<VaultItem>> {
  const securityMeta = buildSecurityMeta();
  const cleanName = params.name.trim().replace(/\s+/g, '_');

  if (cleanName.length < 3) {
    return {
      ok: false,
      data: null,
      error: 'El nombre de la bóveda debe tener al menos 3 caracteres.',
      source: isSupabaseConfigured ? 'supabase' : 'localStorage',
      securityMeta,
    };
  }

  const folders =
    params.folders && params.folders.length > 0 ? params.folders : ['General'];
  const plainDesc =
    params.description?.trim() || 'Bóveda personalizada cifrada AES-256 Zero-Knowledge.';
  const encodedDesc = encodeVaultDescription(plainDesc, params.accessKey, params.accessCode);
  const payload = {
    name: cleanName,
    folders,
    description: encodedDesc,
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: existing } = await supabase
        .from('coparenta_vaults')
        .select('id')
        .ilike('name', cleanName)
        .maybeSingle();

      if (existing) {
        return {
          ok: false,
          data: null,
          error: 'Ya existe una bóveda registrada con ese nombre.',
          source: 'supabase',
          securityMeta,
        };
      }

      const { data, error } = await supabase
        .from('coparenta_vaults')
        .insert([payload])
        .select('*')
        .single();

      if (error) {
        const pgErr = error as { code?: string; message?: string };
        if (
          pgErr.code === '23505' ||
          /duplicate|unique/i.test(pgErr.message || '')
        ) {
          return {
            ok: false,
            data: null,
            error: 'Ya existe una bóveda registrada con ese nombre.',
            source: 'supabase',
            securityMeta,
          };
        }
        throw error;
      }
      return {
        ok: true,
        data: decodeVaultItem(data as VaultItem),
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      const pgErr = err as { code?: string; message?: string };
      if (
        pgErr?.code === '23505' ||
        /duplicate|unique/i.test(pgErr?.message || '')
      ) {
        return {
          ok: false,
          data: null,
          error: 'Ya existe una bóveda registrada con ese nombre.',
          source: 'supabase',
          securityMeta,
        };
      }
      console.warn('[CoParenta Vault API] Fallback a localStorage en createVault:', err);
    }
  }

  const current = readLocalVaults();
  if (current.some((v) => v.name.toLowerCase() === cleanName.toLowerCase())) {
    return {
      ok: false,
      data: null,
      error: 'Ya existe una bóveda registrada con ese nombre.',
      source: 'localStorage',
      securityMeta,
    };
  }

  const created: VaultItem = decodeVaultItem({
    ...payload,
    id: generateUuidFallback(),
    created_at: new Date().toISOString(),
  });
  writeLocalVaults([...current, { ...created, description: encodedDesc }]);
  return {
    ok: true,
    data: created,
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Actualiza una bóveda existente (renombrar o agregar/actualizar carpetas).
 * Si cambia el nombre, sincroniza los documentos y enlaces asociados.
 */
export async function updateVault(
  id: string,
  oldName: string,
  patch: {
    name?: string;
    folders?: string[];
    description?: string;
  }
): Promise<VaultApiResponse<VaultItem>> {
  const securityMeta = buildSecurityMeta();
  const cleanName = patch.name !== undefined ? patch.name.trim().replace(/\s+/g, '_') : undefined;

  if (cleanName !== undefined && cleanName.length < 3) {
    return {
      ok: false,
      data: null,
      error: 'El nombre de la bóveda debe tener al menos 3 caracteres.',
      source: isSupabaseConfigured ? 'supabase' : 'localStorage',
      securityMeta,
    };
  }

  const updatePayload: Record<string, unknown> = {};
  if (cleanName !== undefined) updatePayload.name = cleanName;
  if (patch.folders !== undefined) updatePayload.folders = patch.folders;
  if (patch.description !== undefined) updatePayload.description = patch.description;

  if (isSupabaseConfigured && supabase) {
    try {
      if (cleanName && cleanName.toLowerCase() !== oldName.toLowerCase()) {
        const { data: dup } = await supabase
          .from('coparenta_vaults')
          .select('id')
          .ilike('name', cleanName)
          .neq('id', id)
          .maybeSingle();

        if (dup) {
          return {
            ok: false,
            data: null,
            error: 'Ya existe otra bóveda con ese nombre.',
            source: 'supabase',
            securityMeta,
          };
        }
      }

      const { data, error } = await supabase
        .from('coparenta_vaults')
        .update(updatePayload)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;

      if (cleanName && cleanName !== oldName) {
        await supabase
          .from('coparenta_documents')
          .update({ vault: cleanName })
          .eq('vault', oldName);
        await supabase
          .from('coparenta_shared_links')
          .update({ vault_name: cleanName })
          .eq('vault_name', oldName);
      }

      return {
        ok: true,
        data: decodeVaultItem(data as VaultItem),
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Fallback a localStorage en updateVault:', err);
    }
  }

  const current = readLocalVaults();
  if (
    cleanName &&
    current.some((v) => v.id !== id && v.name.toLowerCase() === cleanName.toLowerCase())
  ) {
    return {
      ok: false,
      data: null,
      error: 'Ya existe otra bóveda con ese nombre.',
      source: 'localStorage',
      securityMeta,
    };
  }

  let updatedVault: VaultItem | null = null;
  const nextVaults = current.map((v) => {
    if (v.id !== id) return v;
    updatedVault = {
      ...v,
      name: cleanName ?? v.name,
      folders: patch.folders ?? v.folders,
      description: patch.description ?? v.description,
    };
    return updatedVault;
  });

  if (!updatedVault) {
    return {
      ok: false,
      data: null,
      error: 'No se encontró la bóveda especificada.',
      source: 'localStorage',
      securityMeta,
    };
  }

  writeLocalVaults(nextVaults);

  if (cleanName && cleanName !== oldName) {
    const docs = readLocalDocs().map((d) =>
      d.vault === oldName ? { ...d, vault: cleanName } : d
    );
    writeLocalDocs(docs);
    const links = readLocalLinks().map((l) =>
      l.vault_name === oldName ? { ...l, vault_name: cleanName } : l
    );
    writeLocalLinks(links);
  }

  return {
    ok: true,
    data: updatedVault,
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Elimina una bóveda cifrada junto con sus documentos y enlaces asociados.
 */
export async function deleteVault(
  id: string,
  vaultName: string
): Promise<VaultApiResponse<null>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      await Promise.all([
        supabase.from('coparenta_shared_links').delete().eq('vault_name', vaultName),
        supabase.from('coparenta_documents').delete().eq('vault', vaultName),
      ]);
      const { error } = await supabase.from('coparenta_vaults').delete().eq('id', id);
      if (error) throw error;
      return {
        ok: true,
        data: null,
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Fallback a localStorage en deleteVault:', err);
    }
  }

  const nextVaults = readLocalVaults().filter((v) => v.id !== id);
  writeLocalVaults(nextVaults);
  const nextDocs = readLocalDocs().filter((d) => d.vault !== vaultName);
  writeLocalDocs(nextDocs);
  const nextLinks = readLocalLinks().filter((l) => l.vault_name !== vaultName);
  writeLocalLinks(nextLinks);

  return {
    ok: true,
    data: null,
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Obtiene todos los documentos del usuario (sin precarga artificial: inicia en 0).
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

      return {
        ok: true,
        data: (data as DocumentItem[]) || [],
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Fallback a localStorage en fetchVaultDocuments:', err);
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
 * Inserta un nuevo documento en la bóveda elegida.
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
 * Actualiza un documento existente (firma directa desde Home/Bóveda, edición o cambio de versión).
 */
export async function updateVaultDocument(
  id: string,
  patch: Partial<Omit<DocumentItem, 'id' | 'created_at'>>
): Promise<VaultApiResponse<DocumentItem>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('coparenta_documents')
        .update(patch)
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
      console.warn('[CoParenta Vault API] Error actualizando en Supabase, usando localStorage:', err);
    }
  }

  const docs = readLocalDocs();
  let updated: DocumentItem | null = null;
  const next = docs.map((d) => {
    if (d.id === id) {
      updated = { ...d, ...patch };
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
 * Renombra un documento respetando el Protocolo CobraTEK (`AAAA-MM_...`).
 */
export async function renameVaultDocument(
  id: string,
  newFileName: string
): Promise<VaultApiResponse<DocumentItem>> {
  const securityMeta = buildSecurityMeta();

  if (!/^\d{4}-\d{2}_/.test(newFileName.trim())) {
    return {
      ok: false,
      data: null,
      error:
        'El nombre debe seguir el Protocolo CobraTEK iniciando con AAAA-MM_ (ejemplo: 2026-04_Acuerdo_v1.pdf).',
      source: isSupabaseConfigured ? 'supabase' : 'localStorage',
      securityMeta,
    };
  }

  return updateVaultDocument(id, { file_name: newFileName.trim() });
}

/**
 * Elimina un documento de la bóveda (operación CRUD Delete).
 */
export async function deleteVaultDocument(id: string): Promise<VaultApiResponse<boolean>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('coparenta_documents')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return {
        ok: true,
        data: true,
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error eliminando en Supabase, usando localStorage:', err);
    }
  }

  const docs = readLocalDocs();
  const next = docs.filter((d) => d.id !== id);
  writeLocalDocs(next);
  return {
    ok: next.length < docs.length,
    data: next.length < docs.length,
    error: next.length < docs.length ? undefined : 'Documento no encontrado.',
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Obtiene los enlaces compartidos (filtrados opcionalmente por documento o bóveda).
 */
export async function fetchSharedLinks(filter?: {
  documentId?: string;
  vaultName?: string;
}): Promise<VaultApiResponse<SharedLink[]>> {
  const securityMeta = buildSecurityMeta();

  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('coparenta_shared_links')
        .select('*')
        .order('created_at', { ascending: false });

      if (filter?.documentId) {
        query = query.eq('document_id', filter.documentId);
      }
      if (filter?.vaultName) {
        query = query.eq('scope', 'vault').eq('vault_name', filter.vaultName);
      }

      const { data, error } = await query;
      if (error) throw error;

      const normalized = ((data as SharedLink[]) || []).map((row) => normalizeSharedLink(row));

      return {
        ok: true,
        data: normalized,
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error consultando enlaces en Supabase:', err);
    }
  }

  let allLinks = readLocalLinks().map((row) => normalizeSharedLink(row));
  if (filter?.documentId) {
    allLinks = allLinks.filter((l) => l.document_id === filter.documentId);
  }
  if (filter?.vaultName) {
    allLinks = allLinks.filter((l) => l.scope === 'vault' && l.vault_name === filter.vaultName);
  }

  return {
    ok: true,
    data: allLinks,
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Genera un enlace probatorio revocable para un documento individual o una bóveda completa.
 */
export async function createSharedLink(params: {
  scope: ShareScope;
  permission?: SharePermission;
  documentId?: string | null;
  vaultName?: string | null;
  fileName: string;
  expiresAt: string;
  customSecurityCode?: string;
}): Promise<VaultApiResponse<SharedLink>> {
  const securityMeta = buildSecurityMeta();
  const permission: SharePermission = params.permission === 'editor' ? 'editor' : 'viewer';
  const cleanCustomCode = params.customSecurityCode?.trim();
  const basePayload = {
    token: generateShareToken(permission),
    scope: params.scope,
    vault_name: params.vaultName || null,
    document_id: params.scope === 'document' ? params.documentId || null : null,
    file_name: params.fileName,
    security_code:
      cleanCustomCode && cleanCustomCode.length === 6
        ? cleanCustomCode
        : generateSecurityCode(6),
    expires_at: params.expiresAt,
    is_active: true,
  };
  const payloadWithPermission = {
    ...basePayload,
    permission,
  };

  if (isSupabaseConfigured && supabase) {
    try {
      // Inserta el esquema estable y preserva el nivel de permiso vía prefijo de token (cp-e- / cp-v-)
      const { data, error } = await supabase
        .from('coparenta_shared_links')
        .insert([basePayload])
        .select('*')
        .single();

      if (error) throw error;
      return {
        ok: true,
        data: normalizeSharedLink({ ...(data as SharedLink), permission }),
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error creando enlace en Supabase:', err);
    }
  }

  const newLink: SharedLink = {
    ...payloadWithPermission,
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
 * Revoca un enlace compartido (`is_active = false`) con propagación en tiempo real.
 */
export async function revokeSharedLink(linkId: string): Promise<VaultApiResponse<SharedLink>> {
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
        data: normalizeSharedLink(data as SharedLink),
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
 * Recupera un enlace público por su token junto con el documento o los documentos de la bóveda.
 */
export async function getSharedBundleByToken(
  token: string
): Promise<
  VaultApiResponse<{
    link: SharedLink;
    document: DocumentItem | null;
    vaultDocuments: DocumentItem[];
  }>
> {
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

      const typedLink: SharedLink = normalizeSharedLink(linkData as SharedLink);

      if (typedLink.scope === 'vault' && typedLink.vault_name) {
        const { data: vaultDocs } = await supabase
          .from('coparenta_documents')
          .select('*')
          .eq('vault', typedLink.vault_name)
          .order('created_at', { ascending: false });

        return {
          ok: true,
          data: {
            link: typedLink,
            document: null,
            vaultDocuments: (vaultDocs as DocumentItem[]) || [],
          },
          source: 'supabase',
          securityMeta,
        };
      }

      const { data: docData } = typedLink.document_id
        ? await supabase
            .from('coparenta_documents')
            .select('*')
            .eq('id', typedLink.document_id)
            .maybeSingle()
        : { data: null };

      return {
        ok: true,
        data: {
          link: typedLink,
          document: (docData as DocumentItem) || null,
          vaultDocuments: docData ? [docData as DocumentItem] : [],
        },
        source: 'supabase',
        securityMeta,
      };
    } catch (err) {
      console.warn('[CoParenta Vault API] Error leyendo token en Supabase:', err);
    }
  }

  const rawLink = readLocalLinks().find((l) => l.token === token) || null;
  const link = rawLink ? normalizeSharedLink(rawLink) : null;
  if (!link) {
    return {
      ok: false,
      data: null,
      error: 'Enlace no encontrado o eliminado.',
      source: 'localStorage',
      securityMeta,
    };
  }

  const allDocs = readLocalDocs();
  if (link.scope === 'vault' && link.vault_name) {
    const vaultDocuments = allDocs.filter((d) => d.vault === link.vault_name);
    return {
      ok: true,
      data: { link, document: null, vaultDocuments },
      source: 'localStorage',
      securityMeta,
    };
  }

  const doc = allDocs.find((d) => d.id === link.document_id) || null;
  return {
    ok: true,
    data: { link, document: doc, vaultDocuments: doc ? [doc] : [] },
    source: 'localStorage',
    securityMeta,
  };
}

/**
 * Suscripción en tiempo real a cambios de revocación/eliminación en `coparenta_shared_links`.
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
            onLinkChange(normalizeSharedLink(payload.new as SharedLink));
          }
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }

  const handleLocalSync = () => {
    const found = readLocalLinks().find((l) => l.token === token) || null;
    onLinkChange(found ? normalizeSharedLink(found) : null);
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
