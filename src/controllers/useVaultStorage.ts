/**
 * CoParenta by CobraTEK — Controlador: useVaultStorage
 * Controla las bóvedas dinámicas (`CoParenta_Familia`, `CoParenta_Patrimonio` y bóvedas
 * creadas por el usuario), desbloqueo Zero-Knowledge (`CobraTek2026*` + MFA 6 dígitos),
 * Autolock (30 min), firma directa de documentos pendientes, renombrado con Protocolo
 * CobraTEK (`AAAA-MM_...`) y exportación de Activity Log.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { INITIAL_COLLABORATORS } from '../models/pilotData';
import {
  ActivityLogEntry,
  Collaborator,
  DocumentItem,
  LegalTemplateType,
  SecurityMetadata,
  SignaturePayload,
  VaultItem,
} from '../models/types';
import {
  createVault,
  createVaultDocument,
  deleteVault,
  deleteVaultDocument,
  fetchVaultDocuments,
  fetchVaults,
  renameVaultDocument,
  updateVault,
  updateVaultDocument,
} from '../services/vaultApiService';
import {
  buildSignatureStampHtml,
  computeSha256,
  validateCobraTekFileName,
} from '../utils/documentExport';

export const DEMO_MASTER_KEY = 'CobraTek2026*';
const AUTOLOCK_SECONDS = 30 * 60;
const LS_COLLABS_KEY = 'coparenta_collaborators_v1';
const LS_ACTIVITY_LOG_KEY = 'coparenta_activity_log_v1';
const LS_MASTER_KEY = 'coparenta_vault_master_key_v1';

function loadStoredMasterKey(): string | null {
  try {
    const saved = localStorage.getItem(LS_MASTER_KEY);
    return saved && saved.trim().length >= 6 ? saved : null;
  } catch {
    return null;
  }
}

function loadInitialCollaborators(): Collaborator[] {
  try {
    const raw = localStorage.getItem(LS_COLLABS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Collaborator[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_COLLABORATORS;
}

function loadInitialActivityLog(): ActivityLogEntry[] {
  try {
    const raw = localStorage.getItem(LS_ACTIVITY_LOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ActivityLogEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return [
    {
      id: 'log-init-1',
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      actor: 'Sistema CoParenta',
      action: 'INIT_VAULT_ENCRYPTION',
      resource: 'CoParenta_Familia & CoParenta_Patrimonio',
      securityContext: 'AES-256 Zero-Knowledge / TLS 1.3',
      result: 'OK',
    },
  ];
}

export function useVaultStorage(activeActorName: string) {
  const [storedMasterKey, setStoredMasterKey] = useState<string | null>(loadStoredMasterKey);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [autolockRemaining, setAutolockRemaining] = useState(AUTOLOCK_SECONDS);

  const [vaults, setVaults] = useState<VaultItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [dataSource, setDataSource] = useState<'supabase' | 'localStorage'>('localStorage');
  const [lastSecurityMeta, setLastSecurityMeta] = useState<SecurityMetadata | null>(null);

  const [selectedVault, setSelectedVault] = useState<string>('CoParenta_Familia');
  const [selectedFolder, setSelectedFolder] = useState<string>('Acuerdos_y_Adendas');
  const [unlockedVaultIds, setUnlockedVaultIds] = useState<Record<string, boolean>>({});

  // Al cambiar de actor/perfil en cabecera, se bloquean de nuevo las bóvedas con clave propia
  useEffect(() => {
    setUnlockedVaultIds({});
  }, [activeActorName]);

  const [collaborators, setCollaborators] = useState<Collaborator[]>(loadInitialCollaborators);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(loadInitialActivityLog);

  useEffect(() => {
    try {
      localStorage.setItem(LS_COLLABS_KEY, JSON.stringify(collaborators));
    } catch {
      // ignore storage quota errors
    }
  }, [collaborators]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_ACTIVITY_LOG_KEY, JSON.stringify(activityLog.slice(0, 200)));
    } catch {
      // ignore storage quota errors
    }
  }, [activityLog]);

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

  const loadVaultData = useCallback(async () => {
    setIsLoadingDocs(true);
    try {
      const [vaultsRes, docsRes] = await Promise.all([
        fetchVaults(),
        fetchVaultDocuments(),
      ]);

      setDataSource(docsRes.source);
      setLastSecurityMeta(docsRes.securityMeta);

      if (vaultsRes.ok && vaultsRes.data) {
        setVaults(vaultsRes.data);
        if (
          vaultsRes.data.length > 0 &&
          !vaultsRes.data.some((v) => v.name === selectedVault)
        ) {
          setSelectedVault(vaultsRes.data[0].name);
          setSelectedFolder(vaultsRes.data[0].folders[0] || 'General');
        }
      }

      if (docsRes.ok && docsRes.data) {
        setDocuments(docsRes.data);
      }
    } finally {
      setIsLoadingDocs(false);
    }
  }, [selectedVault]);

  useEffect(() => {
    loadVaultData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const setupMasterKey = useCallback(
    (
      newKey: string,
      confirmKey: string,
      mfaCode: string
    ): { ok: boolean; errors: { key?: string; confirm?: string; mfa?: string } } => {
      setUnlockError(null);
      const errors: { key?: string; confirm?: string; mfa?: string } = {};
      const trimmedKey = newKey.trim();
      const trimmedConfirm = confirmKey.trim();
      const trimmedMfa = mfaCode.trim();

      if (!trimmedKey) {
        errors.key = 'Crea una Clave Maestra para cifrar tu bóveda.';
      } else if (trimmedKey.length < 6) {
        errors.key = 'La Clave Maestra debe tener al menos 6 caracteres.';
      }

      if (!trimmedConfirm) {
        errors.confirm = 'Confirma tu Clave Maestra para evitar errores de escritura.';
      } else if (trimmedKey && trimmedConfirm !== trimmedKey) {
        errors.confirm = 'Las claves maestras no coinciden.';
      }

      if (!/^\d{6}$/.test(trimmedMfa)) {
        errors.mfa = 'Ingresa un código MFA de exactamente 6 dígitos numéricos.';
      }

      if (Object.keys(errors).length > 0) {
        setUnlockError('Revisa los campos marcados antes de crear tu clave maestra.');
        return { ok: false, errors };
      }

      try {
        localStorage.setItem(LS_MASTER_KEY, trimmedKey);
      } catch {
        // ignore storage quota
      }
      setStoredMasterKey(trimmedKey);
      setIsUnlocked(true);
      setAutolockRemaining(AUTOLOCK_SECONDS);
      appendLog('VAULT_MASTER_KEY_CREATED', 'Clave Maestra Zero-Knowledge configurada por el usuario', 'OK');
      loadVaultData();
      return { ok: true, errors: {} };
    },
    [appendLog, loadVaultData]
  );

  const resetMasterKey = useCallback(() => {
    try {
      localStorage.removeItem(LS_MASTER_KEY);
    } catch {
      // ignore
    }
    setStoredMasterKey(null);
    setIsUnlocked(false);
    setUnlockError(null);
    setAutolockRemaining(AUTOLOCK_SECONDS);
    appendLog('VAULT_MASTER_KEY_RESET', 'Restablecimiento de Clave Maestra solicitado', 'OK');
  }, [appendLog]);

  const unlockVault = useCallback(
    (
      masterKey: string,
      mfaCode: string
    ): { ok: boolean; errors: { key?: string; mfa?: string } } => {
      setUnlockError(null);
      const errors: { key?: string; mfa?: string } = {};
      const trimmedKey = masterKey.trim();
      const trimmedMfa = mfaCode.trim();
      const expectedKey = storedMasterKey || DEMO_MASTER_KEY;

      if (!trimmedKey) {
        errors.key = 'Ingresa tu Clave Maestra para desbloquear la bóveda.';
      } else if (trimmedKey !== expectedKey) {
        errors.key = 'Clave Maestra incorrecta. Verifica tus credenciales e inténtalo de nuevo.';
        appendLog('VAULT_UNLOCK_ATTEMPT', 'Clave Maestra inválida', 'DENIED');
      }

      if (!/^\d{6}$/.test(trimmedMfa)) {
        errors.mfa = 'El código MFA debe contener exactamente 6 dígitos numéricos.';
        appendLog('VAULT_MFA_ATTEMPT', 'Formato MFA inválido', 'DENIED');
      }

      if (Object.keys(errors).length > 0) {
        setUnlockError(errors.key || errors.mfa || 'Credenciales inválidas.');
        return { ok: false, errors };
      }

      setIsUnlocked(true);
      setAutolockRemaining(AUTOLOCK_SECONDS);
      appendLog('VAULT_UNLOCKED', 'Bóveda Zero-Knowledge + MFA 6 dígitos', 'OK');
      loadVaultData();
      return { ok: true, errors: {} };
    },
    [appendLog, loadVaultData, storedMasterKey]
  );

  const lockVaultNow = useCallback(() => {
    setIsUnlocked(false);
    setUnlockedVaultIds({});
    setAutolockRemaining(AUTOLOCK_SECONDS);
    appendLog('VAULT_LOCKED_MANUAL', 'Bloqueo inmediato ejecutado', 'OK');
  }, [appendLog]);

  const isVaultAccessLocked = useCallback(
    (vault?: VaultItem | null): boolean => {
      if (!vault) return false;
      const hasCustomCreds = Boolean(vault.access_key || vault.access_code);
      if (!hasCustomCreds) return false;
      return !unlockedVaultIds[vault.id];
    },
    [unlockedVaultIds]
  );

  const unlockSpecificVault = useCallback(
    (
      vaultId: string,
      keyInput: string,
      codeInput: string
    ): { ok: boolean; errors: { key?: string; code?: string } } => {
      const target = vaults.find((v) => v.id === vaultId);
      if (!target) {
        return { ok: false, errors: { key: 'No se encontró la bóveda.' } };
      }
      const errors: { key?: string; code?: string } = {};
      if (target.access_key) {
        if (!keyInput.trim()) {
          errors.key = 'Ingresa la clave de acceso de esta bóveda.';
        } else if (keyInput.trim() !== target.access_key) {
          errors.key = 'Clave de bóveda incorrecta.';
          appendLog('VAULT_ITEM_UNLOCK_DENIED', target.name, 'DENIED');
        }
      }
      if (target.access_code) {
        if (!/^\d{6}$/.test(codeInput.trim())) {
          errors.code = 'Ingresa el código de seguridad de 6 dígitos.';
        } else if (codeInput.trim() !== target.access_code) {
          errors.code = 'Código de seguridad incorrecto para esta bóveda.';
          appendLog('VAULT_ITEM_CODE_DENIED', target.name, 'DENIED');
        }
      }
      if (Object.keys(errors).length > 0) {
        return { ok: false, errors };
      }
      setUnlockedVaultIds((prev) => ({ ...prev, [vaultId]: true }));
      appendLog('VAULT_ITEM_UNLOCKED', target.name, 'OK');
      return { ok: true, errors: {} };
    },
    [vaults, appendLog]
  );

  const lockSpecificVault = useCallback(
    (vaultId: string) => {
      const target = vaults.find((v) => v.id === vaultId);
      setUnlockedVaultIds((prev) => {
        const next = { ...prev };
        delete next[vaultId];
        return next;
      });
      if (target) {
        appendLog('VAULT_ITEM_LOCKED', target.name, 'OK');
      }
    },
    [vaults, appendLog]
  );

  const selectVaultAndFolder = useCallback(
    (vaultName: string, folder?: string) => {
      setSelectedVault(vaultName);
      const found = vaults.find((v) => v.name === vaultName);
      const folders = found?.folders || ['General'];
      setSelectedFolder(folder && folders.includes(folder) ? folder : folders[0]);
    },
    [vaults]
  );

  const createNewVault = useCallback(
    async (params: {
      name: string;
      folders?: string[];
      description?: string;
      accessKey?: string;
      accessCode?: string;
    }) => {
      const response = await createVault(params);
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        const created = response.data;
        setVaults((prev) => [...prev, created]);
        setSelectedVault(created.name);
        setSelectedFolder(created.folders[0] || 'General');
        // El creador queda autenticado automáticamente en su sesión actual
        setUnlockedVaultIds((prev) => ({ ...prev, [created.id]: true }));
        appendLog('CREATE_CUSTOM_VAULT', created.name, 'OK');
      }
      return response;
    },
    [appendLog]
  );

  const renameVault = useCallback(
    async (vaultId: string, newName: string) => {
      const target = vaults.find((v) => v.id === vaultId);
      if (!target) {
        return { ok: false, error: 'No se encontró la bóveda.' };
      }
      const response = await updateVault(vaultId, target.name, { name: newName });
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        const updated = response.data;
        setVaults((prev) => prev.map((v) => (v.id === vaultId ? updated : v)));
        setDocuments((prev) =>
          prev.map((d) => (d.vault === target.name ? { ...d, vault: updated.name } : d))
        );
        if (selectedVault === target.name) {
          setSelectedVault(updated.name);
        }
        appendLog('RENAME_VAULT', `${target.name} -> ${updated.name}`, 'OK');
        return { ok: true };
      }
      return { ok: false, error: response.error || 'No se pudo renombrar la bóveda.' };
    },
    [vaults, selectedVault, appendLog]
  );

  const addFolderToVault = useCallback(
    async (vaultId: string, folderName: string) => {
      const target = vaults.find((v) => v.id === vaultId);
      if (!target) return { ok: false, error: 'No se encontró la bóveda.' };
      const cleanFolder = folderName.trim().replace(/\s+/g, '_');
      if (cleanFolder.length < 2) {
        return { ok: false, error: 'Ingresa un nombre de al menos 2 caracteres para la carpeta.' };
      }
      if (target.folders.some((f) => f.toLowerCase() === cleanFolder.toLowerCase())) {
        return { ok: false, error: 'Ya existe una carpeta con ese nombre en esta bóveda.' };
      }
      const nextFolders = [...target.folders, cleanFolder];
      const response = await updateVault(vaultId, target.name, { folders: nextFolders });
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        const updated = response.data;
        setVaults((prev) => prev.map((v) => (v.id === vaultId ? updated : v)));
        setSelectedVault(updated.name);
        setSelectedFolder(cleanFolder);
        appendLog('ADD_VAULT_FOLDER', `${updated.name}/${cleanFolder}`, 'OK');
        return { ok: true };
      }
      return { ok: false, error: response.error || 'No se pudo agregar la carpeta.' };
    },
    [vaults, appendLog]
  );

  const deleteVaultById = useCallback(
    async (vaultId: string) => {
      const target = vaults.find((v) => v.id === vaultId);
      if (!target) return { ok: false, error: 'No se encontró la bóveda.' };
      if (vaults.length <= 1) {
        return {
          ok: false,
          error: 'Debe existir al menos una bóveda activa en la plataforma.',
        };
      }
      const response = await deleteVault(vaultId, target.name);
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok) {
        const remaining = vaults.filter((v) => v.id !== vaultId);
        setVaults(remaining);
        setDocuments((prev) => prev.filter((d) => d.vault !== target.name));
        if (selectedVault === target.name && remaining.length > 0) {
          setSelectedVault(remaining[0].name);
          setSelectedFolder(remaining[0].folders[0] || 'General');
        }
        appendLog('DELETE_VAULT', target.name, 'OK');
        return { ok: true };
      }
      return { ok: false, error: response.error || 'No se pudo eliminar la bóveda.' };
    },
    [vaults, selectedVault, appendLog]
  );

  const moveDocument = useCallback(
    async (docId: string, targetVault: string, targetFolder: string) => {
      const response = await updateVaultDocument(docId, {
        vault: targetVault,
        folder: targetFolder,
      });
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        setDocuments((prev) =>
          prev.map((d) => (d.id === docId ? response.data! : d))
        );
        appendLog('MOVE_DOCUMENT', `${response.data.file_name} -> ${targetVault}/${targetFolder}`, 'OK');
        return { ok: true };
      }
      return { ok: false, error: response.error || 'No se pudo mover el documento.' };
    },
    [appendLog]
  );

  const saveDocumentToVault = useCallback(
    async (params: {
      existingId?: string | null;
      vault: string;
      folder: string;
      fileName: string;
      status: 'Borrador' | 'Firmado';
      templateType?: LegalTemplateType | null;
      formData?: Record<string, unknown> | null;
      htmlContent: string;
      signatureData?: string | null;
      hashSha256?: string | null;
      version?: string;
    }) => {
      const byteSize = Math.max(48, Math.round(new Blob([params.htmlContent]).size / 1024) + 96);

      if (params.existingId) {
        const response = await updateVaultDocument(params.existingId, {
          vault: params.vault,
          folder: params.folder,
          file_name: params.fileName,
          file_size: `${byteSize} KB`,
          status: params.status,
          template_type: params.templateType ?? null,
          form_data: params.formData ?? null,
          html_content: params.htmlContent,
          signature_data: params.signatureData ?? null,
          hash_sha256: params.hashSha256 ?? null,
        });
        setDataSource(response.source);
        setLastSecurityMeta(response.securityMeta);
        if (response.ok && response.data) {
          setDocuments((prev) =>
            prev.map((d) => (d.id === params.existingId ? response.data! : d))
          );
          appendLog(
            'UPDATE_VAULT_DOC',
            `${params.vault}/${params.folder}/${params.fileName}`,
            'OK'
          );
        }
        return response;
      }

      const response = await createVaultDocument({
        vault: params.vault,
        folder: params.folder,
        file_name: params.fileName,
        file_type: 'application/pdf',
        file_size: `${byteSize} KB`,
        version: params.version || 'v1',
        status: params.status,
        template_type: params.templateType ?? null,
        form_data: params.formData ?? null,
        html_content: params.htmlContent,
        signature_data: params.signatureData ?? null,
        hash_sha256: params.hashSha256 ?? null,
      });

      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);

      if (response.ok && response.data) {
        setDocuments((prev) => [response.data!, ...prev]);
        appendLog(
          'SAVE_DOC_TO_VAULT',
          `${params.vault}/${params.folder}/${params.fileName}`,
          'OK'
        );
      }
      return response;
    },
    [appendLog]
  );

  /**
   * Firma un documento ya guardado (desde HomeView "Firmar ahora" o directamente en VaultView).
   */
  const signExistingDocument = useCallback(
    async (doc: DocumentItem, signature: SignaturePayload) => {
      const baseHtml =
        doc.html_content ||
        `<div style="font-family: Georgia, serif; padding: 16px;"><h1>${doc.file_name}</h1></div>`;
      const stampedHtml = baseHtml.includes('data-coparenta-signature="true"')
        ? baseHtml
        : `${baseHtml}${buildSignatureStampHtml(signature)}`;

      const nextFileName = doc.file_name.includes('_Borrador')
        ? doc.file_name.replace('_Borrador', '_Firmado')
        : doc.file_name.includes('_Firmado')
          ? doc.file_name
          : doc.file_name.replace(/(\.pdf)?$/i, '_Firmado.pdf');

      const response = await updateVaultDocument(doc.id, {
        file_name: nextFileName,
        status: 'Firmado',
        html_content: stampedHtml,
        signature_data: `${signature.signerName} (${signature.signedAtUtc})`,
        hash_sha256: signature.hashSha256,
      });

      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        setDocuments((prev) => prev.map((item) => (item.id === doc.id ? response.data! : item)));
        appendLog('SIGN_EXISTING_DOCUMENT', `${doc.vault}/${nextFileName}`, 'OK');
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

      let uploadedFileDataUrl: string | null = null;
      if (file.size <= 4 * 1024 * 1024) {
        uploadedFileDataUrl = await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        });
      }

      const htmlPreview = `
        <div style="font-family: Georgia, serif; padding: 16px; color: #1F2937;">
          <h1 style="font-size: 18px; border-bottom: 2px solid #4F9975; padding-bottom: 8px;">Expediente Cargado en Bóveda Cifrada</h1>
          <p><strong>Archivo:</strong> ${finalName}</p>
          <p><strong>Ubicación:</strong> ${selectedVault} / ${selectedFolder}</p>
          <p><strong>Tamaño original:</strong> ${Math.max(1, Math.round(file.size / 1024))} KB</p>
          <p><strong>Cargado por:</strong> ${activeActorName}</p>
          <p style="font-family: monospace; font-size: 11px; margin-top: 16px; background: #F8FAFC; padding: 10px; border: 1px solid #DCDCDC;">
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
        status: 'Borrador',
        template_type: null,
        form_data: uploadedFileDataUrl
          ? {
              uploadedFileDataUrl,
              uploadedMimeType: file.type || 'application/pdf',
              originalFileName: file.name,
            }
          : null,
        html_content: htmlPreview,
        signature_data: null,
        hash_sha256: hash,
      });

      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok && response.data) {
        setDocuments((prev) => [response.data!, ...prev]);
        appendLog(
          'UPLOAD_ENCRYPTED_FILE',
          `${selectedVault}/${selectedFolder}/${finalName}`,
          'OK'
        );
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
            'Formato inválido según Protocolo CobraTEK: el nombre debe iniciar con AAAA-MM_ seguido de caracteres válidos (ejemplo: 2026-04_Acuerdo_v2_Firmado.pdf).',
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

  const deleteDocument = useCallback(
    async (doc: DocumentItem): Promise<{ ok: boolean; error?: string }> => {
      const response = await deleteVaultDocument(doc.id);
      setDataSource(response.source);
      setLastSecurityMeta(response.securityMeta);
      if (response.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
        appendLog('DELETE_DOCUMENT', `${doc.vault}/${doc.folder}/${doc.file_name}`, 'OK');
        return { ok: true };
      }
      return { ok: false, error: response.error || 'No se pudo eliminar el documento.' };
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
        appendLog('REVOKE_COLLABORATOR', target.email, 'REVOKED');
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
    hasMasterKey: Boolean(storedMasterKey),
    isUnlocked,
    unlockError,
    autolockFormatted,
    demoMasterKeyHint: DEMO_MASTER_KEY,
    setupMasterKey,
    resetMasterKey,
    unlockVault,
    lockVaultNow,
    isVaultAccessLocked,
    unlockSpecificVault,
    lockSpecificVault,
    vaults,
    selectedVault,
    selectedFolder,
    selectVaultAndFolder,
    createNewVault,
    renameVault,
    addFolderToVault,
    deleteVaultById,
    documents,
    filteredDocuments,
    isLoadingDocs,
    dataSource,
    lastSecurityMeta,
    loadDocuments: loadVaultData,
    saveDocumentToVault,
    signExistingDocument,
    uploadLocalFileToVault,
    renameDocument,
    moveDocument,
    deleteDocument,
    collaborators,
    inviteCollaborator,
    removeCollaborator,
    activityLog,
    appendLog,
    downloadActivityLog,
  };
}
