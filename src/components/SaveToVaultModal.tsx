/**
 * CoParenta by CobraTEK — Componente: SaveToVaultModal (RF-N01)
 * Permite elegir entre:
 *  1) Guardar en una bóveda existente (selector de bóveda y carpeta)
 *  2) Crear una nueva bóveda en ese momento y guardar el documento dentro de ella
 */

import React, { useEffect, useState } from 'react';
import { AlertCircle, FolderLock, FolderPlus, ShieldCheck, X } from 'lucide-react';
import { VaultItem } from '../models/types';

interface SaveToVaultModalProps {
  isOpen: boolean;
  vaults: VaultItem[];
  defaultVault: string;
  defaultFolder: string;
  suggestedFileName: string;
  isSaving: boolean;
  onClose: () => void;
  onSaveExisting: (params: {
    vault: string;
    folder: string;
    fileName: string;
  }) => Promise<void>;
  onCreateAndSave: (params: {
    newVaultName: string;
    newFolderName: string;
    fileName: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export const SaveToVaultModal: React.FC<SaveToVaultModalProps> = ({
  isOpen,
  vaults,
  defaultVault,
  defaultFolder,
  suggestedFileName,
  isSaving,
  onClose,
  onSaveExisting,
  onCreateAndSave,
}) => {
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [selectedVault, setSelectedVault] = useState(defaultVault);
  const [selectedFolder, setSelectedFolder] = useState(defaultFolder);
  const [fileName, setFileName] = useState(suggestedFileName);
  const [newVaultName, setNewVaultName] = useState('');
  const [newFolderName, setNewFolderName] = useState('General');
  const [newVaultError, setNewVaultError] = useState<string | null>(null);
  const [fileNameError, setFileNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode('existing');
    setNewVaultName('');
    setNewFolderName('General');
    setNewVaultError(null);
    setFileNameError(null);
    setError(null);
    setFileName(suggestedFileName);
    const matchingVault = vaults.find((v) => v.name === defaultVault) || vaults[0];
    if (matchingVault) {
      setSelectedVault(matchingVault.name);
      setSelectedFolder(
        matchingVault.folders.includes(defaultFolder)
          ? defaultFolder
          : matchingVault.folders[0] || 'General'
      );
    }
  }, [isOpen, defaultVault, defaultFolder, suggestedFileName, vaults]);

  if (!isOpen) return null;

  const activeVaultObj = vaults.find((v) => v.name === selectedVault);
  const availableFolders = activeVaultObj?.folders || ['General'];

  const handleVaultChange = (name: string) => {
    setSelectedVault(name);
    const found = vaults.find((v) => v.name === name);
    setSelectedFolder(found?.folders[0] || 'General');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNewVaultError(null);
    setFileNameError(null);

    let hasError = false;
    const trimmedFile = fileName.trim();
    if (!trimmedFile) {
      setFileNameError('Ingresa un nombre para el archivo antes de guardarlo.');
      hasError = true;
    } else if (!/^\d{4}-\d{2}_/.test(trimmedFile)) {
      setFileNameError(
        'El nombre del archivo debe iniciar con el formato AAAA-MM_ (Protocolo CobraTEK).'
      );
      hasError = true;
    }

    if (mode === 'new') {
      const trimmedVault = newVaultName.trim();
      if (!trimmedVault) {
        setNewVaultError('Ingresa un nombre para la nueva bóveda.');
        hasError = true;
      } else if (trimmedVault.length < 3) {
        setNewVaultError('El nombre de la bóveda debe tener al menos 3 caracteres.');
        hasError = true;
      }
    }

    if (hasError) return;

    if (mode === 'existing') {
      await onSaveExisting({
        vault: selectedVault,
        folder: selectedFolder,
        fileName: trimmedFile,
      });
      return;
    }

    const res = await onCreateAndSave({
      newVaultName: newVaultName.trim(),
      newFolderName: newFolderName.trim() || 'General',
      fileName: trimmedFile,
    });
    if (!res.ok) {
      setNewVaultError(res.error || 'No se pudo crear la nueva bóveda.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-vault-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
        <div className="flex items-center justify-between border-b border-brand-silver px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <FolderLock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="save-vault-modal-title"
                className="font-title text-sm font-bold text-brand-pine"
              >
                Guardar en Bóveda Cifrada
              </h2>
              <p className="text-xs text-brand-steel">
                Sincronización segura AES-256 Zero-Knowledge y registro en Mis Documentos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de guardado"
            className="rounded-lg p-1.5 text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {/* Selector de destino: existente vs nueva bóveda */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-brand-silver bg-neutral-50 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('existing');
                setNewVaultError(null);
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                mode === 'existing'
                  ? 'bg-brand-pine text-brand-white'
                  : 'text-neutral-700 hover:text-brand-pine'
              }`}
            >
              <FolderLock className="h-4 w-4" aria-hidden="true" />
              Bóveda existente
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('new');
                setNewVaultError(null);
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                mode === 'new'
                  ? 'bg-brand-pine text-brand-white'
                  : 'text-neutral-700 hover:text-brand-pine'
              }`}
            >
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              Crear nueva bóveda
            </button>
          </div>

          {mode === 'existing' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="save-vault-select"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Bóveda destino
                </label>
                <select
                  id="save-vault-select"
                  value={selectedVault}
                  onChange={(e) => handleVaultChange(e.target.value)}
                  className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:border-brand-emerald"
                >
                  {vaults.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="save-folder-select"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Carpeta
                </label>
                <select
                  id="save-folder-select"
                  value={selectedFolder}
                  onChange={(e) => setSelectedFolder(e.target.value)}
                  className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:border-brand-emerald"
                >
                  {availableFolders.map((folder) => (
                    <option key={folder} value={folder}>
                      {folder}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-vault-name-input"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Nombre de la nueva bóveda *
                </label>
                <input
                  id="new-vault-name-input"
                  type="text"
                  aria-invalid={Boolean(newVaultError)}
                  aria-describedby={newVaultError ? 'new-vault-name-error' : undefined}
                  value={newVaultName}
                  onChange={(e) => {
                    setNewVaultName(e.target.value);
                    if (newVaultError) setNewVaultError(null);
                  }}
                  className={`w-full rounded-xl border bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:outline-none ${
                    newVaultError
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-brand-silver focus:border-brand-emerald'
                  }`}
                />
                {newVaultError && (
                  <p
                    id="new-vault-name-error"
                    role="alert"
                    className="mt-1 text-[11px] font-medium text-rose-700"
                  >
                    {newVaultError}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="new-folder-name-input"
                  className="mb-1 block text-xs font-semibold text-neutral-700"
                >
                  Carpeta inicial
                </label>
                <input
                  id="new-folder-name-input"
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:border-brand-emerald focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="save-file-name-input"
              className="mb-1 block text-xs font-semibold text-neutral-700"
            >
              Nombre de archivo (Protocolo CobraTEK: AAAA-MM_Nombre_vX) *
            </label>
            <input
              id="save-file-name-input"
              type="text"
              aria-invalid={Boolean(fileNameError)}
              aria-describedby={fileNameError ? 'save-file-name-error' : undefined}
              value={fileName}
              onChange={(e) => {
                setFileName(e.target.value);
                if (fileNameError) setFileNameError(null);
              }}
              className={`w-full rounded-xl border bg-brand-white px-3 py-2 font-mono text-xs text-neutral-900 focus:outline-none ${
                fileNameError
                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                  : 'border-brand-silver focus:border-brand-emerald'
              }`}
            />
            {fileNameError && (
              <p
                id="save-file-name-error"
                role="alert"
                className="mt-1 text-[11px] font-medium text-rose-700"
              >
                {fileNameError}
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-brand-silver pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-brand-silver bg-brand-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {isSaving
                ? 'Guardando...'
                : mode === 'new'
                  ? 'Crear Bóveda y Guardar'
                  : 'Guardar en Bóveda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
