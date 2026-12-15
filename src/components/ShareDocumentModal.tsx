/**
 * CoParenta (CobraTEK) — Componente: ShareDocumentModal
 * Compartición granular y enlaces probatorios revocables en tiempo real (RF-N06, RNF-04):
 *  - Pestaña 1: Colaboradores internos (Viewer / Editor)
 *  - Pestaña 2: Enlace Probatorio para Terceros / Autoridades con URL pública,
 *    fecha de expiración, Código de Seguridad de 6 caracteres y botón rojo
 *    "Revocar / Eliminar enlace" (actualiza is_active = false en Supabase).
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Link2,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ActorProfile, Collaborator, DocumentItem, SharedLink } from '../models/types';

interface ShareDocumentModalProps {
  document: DocumentItem | null;
  activeActor: ActorProfile;
  collaborators: Collaborator[];
  links: SharedLink[];
  copiedId: string | null;
  isCreatingLink: boolean;
  onClose: () => void;
  onInviteCollaborator: (email: string, role: 'Viewer' | 'Editor') => { ok: boolean; error?: string };
  onRemoveCollaborator: (id: string) => void;
  onGenerateLink: (documentId: string, fileName: string, expiresAt: string) => Promise<unknown>;
  onRevokeLink: (linkId: string) => Promise<unknown>;
  onCopy: (text: string, markerId: string) => void;
  buildPublicUrl: (token: string) => string;
}

export const ShareDocumentModal: React.FC<ShareDocumentModalProps> = ({
  document,
  activeActor,
  collaborators,
  links,
  copiedId,
  isCreatingLink,
  onClose,
  onInviteCollaborator,
  onRemoveCollaborator,
  onGenerateLink,
  onRevokeLink,
  onCopy,
  buildPublicUrl,
}) => {
  const [activeTab, setActiveTab] = useState<'external' | 'collaborators'>('external');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Viewer' | 'Editor'>('Viewer');
  const [inviteFeedback, setInviteFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const defaultExpiry = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const [expiresAt, setExpiresAt] = useState(defaultExpiry);

  useEffect(() => {
    setInviteFeedback(null);
  }, [document]);

  if (!document) return null;

  const docLinks = links.filter((l) => l.document_id === document.id);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onInviteCollaborator(inviteEmail, inviteRole);
    if (res.ok) {
      setInviteEmail('');
      setInviteFeedback({ type: 'ok', msg: 'Invitación registrada y acceso cifrado otorgado.' });
    } else {
      setInviteFeedback({ type: 'err', msg: res.error || 'Error al invitar.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="share-modal-title" className="text-base font-bold text-slate-900">
              Compartición Granular y Enlaces Probatorios
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{document.file_name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de compartición"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab('collaborators')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
              activeTab === 'collaborators'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Colaboradores internos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('external')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
              activeTab === 'external'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            Enlace Probatorio para Terceros / Autoridades
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'collaborators' ? (
            <div className="space-y-5">
              <form onSubmit={handleInviteSubmit} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Invitar colaborador a la bóveda {document.vault}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label htmlFor="collab-email" className="sr-only">
                      Correo electrónico del colaborador
                    </label>
                    <input
                      id="collab-email"
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="correo@dominio.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="collab-role" className="sr-only">
                      Rol del colaborador
                    </label>
                    <select
                      id="collab-role"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as 'Viewer' | 'Editor')}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="Viewer">Viewer (Lectura)</option>
                      <option value="Editor">Editor (Edición)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={!activeActor.canManageVault}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Invitar
                    </button>
                  </div>
                </div>
                {inviteFeedback && (
                  <p
                    className={`mt-2 text-xs ${
                      inviteFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {inviteFeedback.msg}
                  </p>
                )}
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Accesos actuales ({collaborators.length})
                </h3>
                {collaborators.map((collab) => (
                  <div
                    key={collab.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{collab.name}</p>
                      <p className="text-xs text-slate-500">
                        {collab.email} · Invitado el {collab.invitedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          collab.role === 'Editor'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {collab.role}
                      </span>
                      {activeActor.canRevokeLinks && (
                        <button
                          type="button"
                          onClick={() => onRemoveCollaborator(collab.id)}
                          aria-label={`Revocar acceso de ${collab.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Generador de enlace probatorio */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <p className="text-xs font-semibold text-blue-950">
                  Generar enlace probatorio verificable en tiempo real (Juzgados, Colegios o Migración)
                </p>
                <p className="mt-1 text-xs text-blue-800/80">
                  El tercero no necesita cuenta en CoParenta, pero requerirá el Código de Seguridad
                  de 6 caracteres. Si revocas el enlace, su pantalla se bloqueará al instante.
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div>
                    <label
                      htmlFor="share-expires-at"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                    >
                      Fecha de expiración
                    </label>
                    <input
                      id="share-expires-at"
                      type="date"
                      value={expiresAt}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isCreatingLink || !activeActor.canManageVault}
                    onClick={() => onGenerateLink(document.id, document.file_name, expiresAt)}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    {isCreatingLink ? 'Generando enlace...' : 'Crear Enlace Probatorio'}
                  </button>
                </div>
              </div>

              {/* Listado de enlaces generados */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Enlaces generados para este documento ({docLinks.length})
                </h3>

                {docLinks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                    Aún no existen enlaces externos para este documento. Genera uno arriba para
                    compartirlo de forma controlada.
                  </p>
                ) : (
                  docLinks.map((item) => {
                    const publicUrl = buildPublicUrl(item.token);
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-4 ${
                          item.is_active
                            ? 'border-slate-200 bg-white'
                            : 'border-rose-200 bg-rose-50/40'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {item.is_active ? 'Activo · En vivo' : 'Revocado'}
                          </span>
                          <span className="text-xs text-slate-500">
                            Expira: <strong>{item.expires_at}</strong>
                          </span>
                        </div>

                        {/* URL pública + copiar + abrir */}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            readOnly
                            aria-label="Enlace público probatorio"
                            value={publicUrl}
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-700"
                          />
                          <button
                            type="button"
                            onClick={() => onCopy(publicUrl, `url-${item.id}`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {copiedId === `url-${item.id}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedId === `url-${item.id}` ? 'Copiado' : 'Copiar enlace'}
                          </button>
                          <a
                            href={publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Probar
                          </a>
                        </div>

                        {/* Código de Seguridad + Botón Rojo Revocar */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                          <div className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4 text-slate-500" aria-hidden="true" />
                            <span className="text-xs text-slate-600">Código de Seguridad:</span>
                            <code className="rounded bg-slate-900 px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-white">
                              {item.security_code}
                            </code>
                            <button
                              type="button"
                              onClick={() => onCopy(item.security_code, `code-${item.id}`)}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {copiedId === `code-${item.id}` ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copiedId === `code-${item.id}` ? 'Copiado' : 'Copiar código'}
                            </button>
                          </div>

                          {item.is_active && (
                            <button
                              type="button"
                              onClick={() => onRevokeLink(item.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              Revocar / Eliminar enlace
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
