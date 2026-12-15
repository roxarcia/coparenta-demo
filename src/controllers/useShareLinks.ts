/**
 * CoParenta (CobraTEK) — Controlador: useShareLinks y usePublicSharedVerification
 * Gestiona la creación, copia y revocación en tiempo real de enlaces probatorios
 * externos en Supabase (`coparenta_shared_links`) y la verificación pública en
 * `/#/shared/:token` mediante Supabase Realtime (postgres_changes).
 */

import { useCallback, useEffect, useState } from 'react';
import { DocumentItem, SharedLink } from '../models/types';
import {
  createSharedLink,
  fetchSharedLinks,
  getSharedBundleByToken,
  revokeSharedLink,
  subscribeToSharedLinkChanges,
} from '../services/vaultApiService';

export function buildPublicShareUrl(token: string): string {
  const origin = window.location.origin;
  const pathname = window.location.pathname === '/' ? '' : window.location.pathname.replace(/\/$/, '');
  return `${origin}${pathname}/#/shared/${token}`;
}

export function useShareLinks(onAudit?: (action: string, resource: string, result?: 'OK' | 'REVOKED') => void) {
  const [links, setLinks] = useState<SharedLink[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLinks = useCallback(async (documentId?: string) => {
    setIsLoading(true);
    try {
      const response = await fetchSharedLinks(documentId);
      if (response.ok && response.data) {
        setLinks(response.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const generateLink = useCallback(
    async (documentId: string, fileName: string, expiresAt: string) => {
      setIsCreating(true);
      try {
        const response = await createSharedLink({ documentId, fileName, expiresAt });
        if (response.ok && response.data) {
          setLinks((prev) => [response.data!, ...prev]);
          onAudit?.('CREATE_SHARED_LINK', `${fileName} (token ${response.data.token})`, 'OK');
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
        onAudit?.('REVOKE_SHARED_LINK', `${response.data.file_name} (is_active=false)`, 'REVOKED');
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
 * Valida el código de seguridad de 6 caracteres y escucha Supabase Realtime en vivo.
 */
export function usePublicSharedVerification(token: string) {
  const [link, setLink] = useState<SharedLink | null>(null);
  const [document, setDocument] = useState<DocumentItem | null>(null);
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
        setIsRevokedOrExpired(true);
      } else {
        setLink(res.data.link);
        setDocument(res.data.document);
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
        setCodeError('Código de seguridad incorrecto. Verifica las mayúsculas y minúsculas.');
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
    source,
    isLoading,
    isAuthorized,
    codeError,
    isRevokedOrExpired,
    verifySecurityCode,
  };
}
