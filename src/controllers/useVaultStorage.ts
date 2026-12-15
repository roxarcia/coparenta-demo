/**
 * CoParenta (CobraTEK) — Controlador: useVaultStorage
 * Controla la Bóveda Cifrada Zero-Knowledge (Módulo 2):
 *  - Desbloqueo con Clave Maestra (`CobraTek2026*`) + código MFA de 6 dígitos
 *  - Autolock de 30 minutos + bloqueo manual inmediato
 *  - Navegación de bóvedas (`CoParenta_Familia`, `CoParenta_Patrimonio`) y subcarpetas
 *  - Carga, sincronización desde Módulo 1, renombrado con Protocolo CobraTEK (`AAAA-MM_...`)
 *  - Colaboradores internos (`Viewer` / `Editor`) y descarga del Activity Log
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { INITIAL_COLLABORATORS, VAULT_STRUCTURE } from '../models/pilotData';
import {
  ActivityLogEntry,
  Collaborator,
  DocumentItem,
  SecurityMetadata,
  VaultName,
} from '../models/types';
import {
  createVaultDocument,
  fetchVaultDocuments,
  renameVaultDocument,
} from '../services/vaultApiService';
import { computeSha256, validateCobraTekFileName } from '../utils/documentExport';

export const DEMO_MASTER_KEY = 'CobraTek2026*';
const AUTOLOCK_SECONDS = 30 * 60; // 30 minutos

export function useVaultStorage(activeActorName: string) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [autolockRemaining, setAutolockRemaining] = useState(AUTOLOCK_SECONDS);

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [dataSource, setDataSource] = useState<'supabase' | 'localStorage'>('localStorage');
  const [lastSecurityMeta, setLastSecurityMeta] = useState<SecurityMetadata | null>(null);

  const [selectedVault, setSelectedVault] = useState<VaultName>('CoParenta_Familia');
  const [selectedFolder, setSelectedFolder] = useState<string>('Acuerdos_y_Adendas');

  const [collaborators, setCollaborators] = useState<Collaborator[]>(INITIAL_COLLABORATORS);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([
    {
      id: 'log-init-1',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      actor: 'Sistema CoParenta',
      action: 'INIT_VAULT_ENCRYPTION',
      resource: 'CoParenta_Familia & CoParenta_Patrimonio',
      securityContext: 'AES-256 Zero-Knowledge / TLS 1.3',
      result: 'OK',
    },
  ]);

  const appendLog = useCallback(
    (action: string, resource: string, result: ActivityLogEntry['result'] = 'OK') => {
      setActivityLog((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          actor: activeActorName,
          action,
          resource,
          securityContext: 'AES-256 Zero-Knowledge / TLS 1.3',
          result,
        },
        ...prev,
      ]);
    },
    [activeActorName]
  );

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocs(true);
    try {
      const response = await fetchVaultDocuments();
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        setDocuments(response.data);
      }
    } finally {
      setIsLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  // Contador regresivo de Autolock (30 min) cuando la bóveda está desbloqueada
  useEffect(() => {
    if (!isUnlocked) return;
    const interval = window.setInterval(() => {
      setAutolockRemaining((prev) => {
        if (prev <= 1) {
          setIsUnlocked(false);
          appendLog('VAULT_AUTOLOCK_TIMEOUT', 'Sesión de Bóveda (30m)', 'OK');
          return AUTOLOCK_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isUnlocked, appendLog]);

  const unlockVault = useCallback(
    (masterKey: string, mfaCode: string): boolean => {
      setUnlockError(null);
      if (masterKey.trim() !== DEMO_MASTER_KEY) {
        setUnlockError(
          `Clave Maestra incorrecta. Para la demostración utiliza exactamente: ${DEMO_MASTER_KEY}`
        );
        appendLog('VAULT_UNLOCK_ATTEMPT', 'Clave Maestra inválida', 'DENIED');
        return false;
      }
      if (!/^\d{6}$/.test(mfaCode.trim())) {
        setUnlockError('El código MFA debe contener exactamente 6 dígitos numéricos (ej. 482910).');
        appendLog('VAULT_MFA_ATTEMPT', 'Formato MFA inválido', 'DENIED');
        return false;
      }
      setIsUnlocked(true);
      setAutolockRemaining(AUTOLOCK_SECONDS);
      appendLog('VAULT_UNLOCKED', 'Bóveda Zero-Knowledge + MFA 6 dígitos', 'OK');
      loadDocuments();
      return true;
    },
    [appendLog, loadDocuments]
  );

  const lockVaultNow = useCallback(() => {
    setIsUnlocked(false);
    setAutolockRemaining(AUTOLOCK_SECONDS);
    appendLog('VAULT_LOCKED_MANUAL', 'Bloqueo inmediato ejecutado', 'OK');
  }, [appendLog]);

  const selectVaultAndFolder = useCallback((vault: VaultName, folder?: string) => {
    setSelectedVault(vault);
    const folders = VAULT_STRUCTURE[vault];
    setSelectedFolder(folder && folders.includes(folder) ? folder : folders[0]);
  }, []);

  const saveSignedDocumentToVault = useCallback(
    async (params: {
      vault: VaultName;
      folder: string;
      fileName: string;
      htmlContent: string;
      signatureData: string;
      hashSha256: string;
      version?: string;
    }) => {
      const byteSize = Math.max(48, Math.round(new Blob([params.htmlContent]).size / 1024) + 120);
      const response = await createVaultDocument({
        vault: params.vault,
        folder: params.folder,
        file_name: params.fileName,
        file_type: 'application/pdf',
        file_size: `${byteSize} KB`,
        version: params.version || 'v1',
        status: 'Firmado',
        html_content: params.htmlContent,
        signature_data: params.signatureData,
        hash_sha256: params.hashSha256,
      });

      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);

      if (response.ok && response.data) {
        setDocuments((prev) => [response.data!, ...prev]);
        appendLog('API_SYNC_SIGNED_DOC', `${params.vault}/${params.folder}/${params.fileName}`, 'OK');
      }
      return response;
    },
    [appendLog]
  );

  const uploadLocalFileToVault = useCallback(
    async (file: File): Promise<{ ok: boolean; error?: string }> => {
      const now = new Date();
      const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}_`;
      const sanitized = file.name.replace(/\s+/g, '_');
      const finalName = validateCobraTekFileName(sanitized) ? sanitized : `${prefix}${sanitized}`;
      const hash = await computeSha256(`${finalName}|${file.size}|${Date.now()}`);

      const htmlPreview = `
        <div style="font-family: Georgia, serif; padding: 16px; color: #0f172a;">
          <h1 style="font-size: 18px; border-bottom: 2px solid #1e3a8a; padding-bottom: 8px;">Expediente Cargado en Bóveda Cifrada</h1>
          <p><strong>Archivo:</strong> ${finalName}</p>
          <p><strong>Ubicación:</strong> ${selectedVault} / ${selectedFolder}</p>
          <p><strong>Tamaño original:</strong> ${Math.max(1, Math.round(file.size / 1024))} KB</p>
          <p><strong>Subido por:</strong> ${activeActorName}</p>
          <p style="font-family: monospace; font-size: 11px; margin-top: 16px; background: #f8fafc; padding: 10px; border: 1px solid #cbd5e1;">
            SHA-256: ${hash}
          </p>
        </div>
      `;

      const response = await createVaultDocument({
        vault: selectedVault,
        folder: selectedFolder,
        file_name: finalName,
        file_type: file.type || 'application/pdf',
        file_size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        version: 'v1',
        status: 'Cifrado',
        html_content: htmlPreview,
        signature_data: null,
        hash_sha256: hash,
      });

      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        setDocuments((prev) => [response.data!, ...prev]);
        appendLog('UPLOAD_ENCRYPTED_FILE', `${selectedVault}/${selectedFolder}/${finalName}`, 'OK');
        return { ok: true };
      }
      return { ok: false, error: response.error || 'No se pudo cargar el archivo.' };
    },
    [activeActorName, appendLog, selectedFolder, selectedVault]
  );

  const renameDocument = useCallback(
    async (id: string, newName: string): Promise<{ ok: boolean; error?: string }> => {
      if (!validateCobraTekFileName(newName)) {
        return {
          ok: false,
          error:
            'Formato inválido según Protocolo CobraTEK: el nombre debe iniciar con AAAA-MM_ seguido de caracteres alfanuméricos o guiones bajos (ej. 2026-04_Acuerdo_v2_Firmado.pdf).',
        };
      }
      const response = await renameVaultDocument(id, newName.trim());
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);

      if (response.ok && response.data) {
        setDocuments((prev) => prev.map((d) => (d.id === id ? response.data! : d)));
        appendLog('RENAME_DOCUMENT', newName.trim(), 'OK');
        return { ok: true };
      }
      return { ok: false, error: response.error || 'Error al renombrar documento.' };
    },
    [appendLog]
  );

  const inviteCollaborator = useCallback(
    (email: string, role: 'Viewer' | 'Editor'): { ok: boolean; error?: string } => {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Ingresa un correo electrónico válido.' };
      }
      if (collaborators.some((c) => c.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'Este colaborador ya cuenta con acceso registrado.' };
      }
      const inferredName = cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const next: Collaborator = {
        id: `collab-${Date.now()}`,
        email: cleanEmail,
        name: inferredName,
        role,
        vault: selectedVault,
        invitedAt: new Date().toISOString().slice(0, 10),
      };
      setCollaborators((prev) => [next, ...prev]);
      appendLog('INVITE_COLLABORATOR', `${cleanEmail} (${role})`, 'OK');
      return { ok: true };
    },
    [appendLog, collaborators, selectedVault]
  );

  const removeCollaborator = useCallback(
    (id: string) => {
      const target = collaborators.find((c) => c.id === id);
      setCollaborators((prev) => prev.filter((c) => c.id !== id));
      if (target) {
        appendLog('REVOKE_COLLABORATOR', `${target.email}`, 'REVOKED');
      }
    },
    [appendLog, collaborators]
  );

  const downloadActivityLog = useCallback(() => {
    const header = 'TIMESTAMP_UTC,ACTOR,ACTION,RESOURCE,SECURITY_CONTEXT,RESULT\n';
    const rows = activityLog
      .map(
        (entry) =>
          `"${entry.timestamp}","${entry.actor}","${entry.action}","${entry.resource}","${entry.securityContext}","${entry.result}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CoParenta_Activity_Log_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    appendLog('EXPORT_ACTIVITY_LOG', 'CoParenta_Activity_Log.csv', 'OK');
  }, [activityLog, appendLog]);

  const filteredDocuments = useMemo(
    () =>
      documents.filter(
        (doc) => doc.vault === selectedVault && doc.folder === selectedFolder
      ),
    [documents, selectedVault, selectedFolder]
  );

  const autolockFormatted = useMemo(() => {
    const mins = Math.floor(autolockRemaining / 60);
    const secs = autolockRemaining % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [autolockRemaining]);

  return {
    isUnlocked,
    unlockError,
    autolockFormatted,
    demoMasterKeyHint: DEMO_MASTER_KEY,
    unlockVault,
    lockVaultNow,
    vaultStructure: VAULT_STRUCTURE,
    selectedVault,
    selectedFolder,
    selectVaultAndFolder,
    documents,
    filteredDocuments,
    isLoadingDocs,
    dataSource,
    lastSecurityMeta,
    loadDocuments,
    saveSignedDocumentToVault,
    uploadLocalFileToVault,
    renameDocument,
    collaborators,
    inviteCollaborator,
    removeCollaborator,
    activityLog,
    appendLog,
    downloadActivityLog,
  };
}
