/**
 * CoParenta by CobraTEK — Controlador: useShareLinks y usePublicSharedVerification
 * Permite emitir y revocar enlaces probatorios en tiempo real tanto para un documento
 * individual como para una bóveda completa (`scope: 'document' | 'vault'`).
 */

import { useCallback, useEffect, useState } from 'react';
import { DocumentItem, SharedLink, ShareScope } from '../models/types';
import {
  createSharedLink,
  fetchSharedLinks,
  getSharedBundleByToken,
  revokeSharedLink,
  subscribeToSharedLinkChanges,
} from '../services/vaultApiService';

export function buildPublicShareUrl(token: string): string {
  const origin = window.location.origin;
  const pathname =
    window.location.pathname === '/' ? '' : window.location.pathname.replace(/\/$/, '');
  return `${origin}${pathname}/#/shared/${token}`;
}

export function useShareLinks(
  onAudit?: (action: string, resource: string, result?: 'OK' | 'REVOKED') => void
) {
  const [links, setLinks] = useState<SharedLink[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLinks = useCallback(
    async (filter?: { documentId?: string; vaultName?: string }) => {
      setIsLoading(true);
      try {
        const response = await fetchSharedLinks(filter);
        if (response.ok && response.data) {
          setLinks(response.data);
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const generateLink = useCallback(
    async (params: {
      scope: ShareScope;
      documentId?: string | null;
      vaultName?: string | null;
      fileName: string;
      expiresAt: string;
    }) => {
      setIsCreating(true);
      try {
        const response = await createSharedLink(params);
        if (response.ok && response.data) {
          setLinks((prev) => [response.data!, ...prev]);
          onAudit?.(
            params.scope === 'vault' ? 'CREATE_VAULT_SHARE_LINK' : 'CREATE_DOC_SHARE_LINK',
            `${params.fileName} (token ${response.data.token})`,
            'OK'
          );
        }
        return response;
      } finally {
        setIsCreating(false);
      }
    },
    [onAudit]
  );

  const revokeLink = useCallback(
    async (linkId: string) => {
      const response = await revokeSharedLink(linkId);
      if (response.ok && response.data) {
        setLinks((prev) =>
          prev.map((item) => (item.id === linkId ? response.data! : item))
        );
        onAudit?.(
          'REVOKE_SHARED_LINK',
          `${response.data.file_name} (is_active=false)`,
          'REVOKED'
        );
      }
      return response;
    },
    [onAudit]
  );

  const copyToClipboard = useCallback(async (text: string, markerId: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const input = document.createElement('textarea');
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedId(markerId);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === markerId ? null : curr));
    }, 2000);
  }, []);

  return {
    links,
    isLoading,
    isCreating,
    copiedId,
    loadLinks,
    generateLink,
    revokeLink,
    copyToClipboard,
    buildPublicUrl: buildPublicShareUrl,
    buildPublicShareUrl,
  };
}

/**
 * Hook dedicado a la vista pública `/#/shared/:token`.
 * Soporta tanto documentos individuales como bóvedas completas con revocación en tiempo real.
 */
export function usePublicSharedVerification(token: string) {
  const [link, setLink] = useState<SharedLink | null>(null);
  const [document, setDocument] = useState<DocumentItem | null>(null);
  const [vaultDocuments, setVaultDocuments] = useState<DocumentItem[]>([]);
  const [source, setSource] = useState<'supabase' | 'localStorage'>('localStorage');
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isRevokedOrExpired, setIsRevokedOrExpired] = useState(false);

  const checkValidity = useCallback((target: SharedLink | null): boolean => {
    if (!target || !target.is_active) return false;
    const todayIso = new Date().toISOString().slice(0, 10);
    if (target.expires_at && target.expires_at < todayIso) return false;
    return true;
  }, []);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setIsAuthorized(false);
    setCodeError(null);

    getSharedBundleByToken(token).then((res) => {
      if (!active) return;
      setSource(res.source);
      if (!res.ok || !res.data) {
        setLink(null);
        setDocument(null);
        setVaultDocuments([]);
        setIsRevokedOrExpired(true);
      } else {
        setLink(res.data.link);
        setDocument(res.data.document);
        setVaultDocuments(res.data.vaultDocuments);
        setIsRevokedOrExpired(!checkValidity(res.data.link));
      }
      setIsLoading(false);
    });

    const unsubscribe = subscribeToSharedLinkChanges(token, (updatedLink) => {
      if (!active) return;
      setLink(updatedLink);
      const valid = checkValidity(updatedLink);
      if (!valid) {
        setIsRevokedOrExpired(true);
        setIsAuthorized(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [token, checkValidity]);

  const verifySecurityCode = useCallback(
    (inputCode: string): boolean => {
      setCodeError(null);
      if (!link || !checkValidity(link)) {
        setIsRevokedOrExpired(true);
        return false;
      }
      if (inputCode.trim() !== link.security_code) {
        setCodeError(
          'Código de seguridad incorrecto. Verifica las letras mayúsculas, minúsculas y números.'
        );
        return false;
      }
      setIsAuthorized(true);
      return true;
    },
    [checkValidity, link]
  );

  return {
    link,
    document,
    vaultDocuments,
    source,
    isLoading,
    isAuthorized,
    codeError,
    isRevokedOrExpired,
    verifySecurityCode,
  };
}
