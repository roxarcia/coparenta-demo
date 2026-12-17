/**
 * CoParenta by CobraTEK — Componente: ShareDocumentModal (RF-N06, RNF-04)
 * Compartición granular y enlaces probatorios revocables tanto para un documento
 * individual (`scope: 'document'`) como para una bóveda completa (`scope: 'vault'`).
 */

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FolderLock,
  KeyRound,
  Link2,
  Mail,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ActorProfile,
  Collaborator,
  DocumentItem,
  SharedLink,
  SharePermission,
  ShareScope,
} from '../models/types';

export interface ShareTarget {
  scope: ShareScope;
  document?: DocumentItem;
  vaultName: string;
  displayName: string;
}

interface ShareDocumentModalProps {
  target: ShareTarget | null;
  activeActor: ActorProfile;
  collaborators: Collaborator[];
  links: SharedLink[];
  copiedId: string | null;
  isCreatingLink: boolean;
  onClose: () => void;
  onInviteCollaborator: (
    email: string,
    role: 'Viewer' | 'Editor'
  ) => { ok: boolean; error?: string };
  onRemoveCollaborator: (id: string) => void;
  onGenerateLink: (params: {
    scope: ShareScope;
    permission?: SharePermission;
    documentId?: string | null;
    vaultName?: string | null;
    fileName: string;
    expiresAt: string;
  }) => Promise<unknown>;
  onRevokeLink: (linkId: string) => Promise<unknown>;
  onCopy: (text: string, markerId: string) => void;
  buildPublicUrl: (token: string) => string;
  onSendLinkByEmail?: (link: SharedLink, publicUrl: string) => void;
}

export const ShareDocumentModal: React.FC<ShareDocumentModalProps> = ({
  target,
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
  onSendLinkByEmail,
}) => {
  const [activeTab, setActiveTab] = useState<'external' | 'collaborators'>('external');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Viewer' | 'Editor'>('Viewer');
  const [inviteFeedback, setInviteFeedback] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);

  const defaultExpiry = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const [expiresAt, setExpiresAt] = useState(defaultExpiry);
  const [linkPermission, setLinkPermission] = useState<SharePermission>('viewer');
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab('external');
    setInviteFeedback(null);
    setConfirmRevokeId(null);
  }, [target]);

  if (!target) return null;

  const filteredLinks = links.filter((l) =>
    target.scope === 'vault'
      ? l.scope === 'vault' && l.vault_name === target.vaultName
      : l.scope !== 'vault' && l.document_id === target.document?.id
  );

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onInviteCollaborator(inviteEmail, inviteRole);
    if (res.ok) {
      setInviteEmail('');
      setInviteFeedback({
        type: 'ok',
        msg: 'Invitación registrada y acceso cifrado otorgado.',
      });
    } else {
      setInviteFeedback({ type: 'err', msg: res.error || 'Error al invitar.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-brand-silver bg-brand-white shadow-xl">
        <div className="flex items-center justify-between border-b border-brand-silver px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              {target.scope === 'vault' ? (
                <FolderLock className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Link2 className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="share-modal-title"
                className="font-title text-sm font-bold text-brand-pine"
              >
                {target.scope === 'vault'
                  ? 'Compartir Bóveda Completa'
                  : 'Compartir Documento Probatorio'}
              </h2>
              <p className="mt-0.5 text-xs text-brand-steel">{target.displayName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de compartición"
            className="rounded-lg p-1.5 text-brand-steel hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex border-b border-brand-silver bg-neutral-50 px-6 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab('collaborators')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
              activeTab === 'collaborators'
                ? 'border-brand-pine text-brand-pine'
                : 'border-transparent text-brand-steel hover:text-neutral-900'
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
                ? 'border-brand-pine text-brand-pine'
                : 'border-transparent text-brand-steel hover:text-neutral-900'
            }`}
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            Enlace Probatorio para Terceros / Autoridades
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'collaborators' ? (
            <div className="space-y-5">
              <form
                onSubmit={handleInviteSubmit}
                noValidate
                className="rounded-xl border border-brand-silver bg-neutral-50 p-4"
              >
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-steel">
                  Invitar colaborador a la bóveda {target.vaultName}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label htmlFor="collab-email" className="sr-only">
                      Correo electrónico del colaborador
                    </label>
                    <input
                      id="collab-email"
                      type="email"
                      aria-invalid={inviteFeedback?.type === 'err'}
                      aria-describedby={
                        inviteFeedback?.type === 'err' ? 'collab-email-error' : undefined
                      }
                      value={inviteEmail}
                      onChange={(e) => {
                        setInviteEmail(e.target.value);
                        if (inviteFeedback) setInviteFeedback(null);
                      }}
                      placeholder="correo@dominio.com"
                      className={`w-full rounded-xl border bg-brand-white px-3 py-2 text-sm text-neutral-900 focus:outline-none ${
                        inviteFeedback?.type === 'err'
                          ? 'border-rose-500 ring-2 ring-rose-500/20'
                          : 'border-brand-silver focus:border-brand-emerald'
                      }`}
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
                      className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-2 text-sm text-neutral-900"
                    >
                      <option value="Viewer">Viewer</option>
                      <option value="Editor">Editor</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="submit"
                      disabled={!activeActor.canManageVault}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-pine px-3 py-2 text-xs font-semibold text-brand-white hover:bg-brand-emerald disabled:opacity-50"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Invitar
                    </button>
                  </div>
                </div>
                {inviteFeedback && (
                  <p
                    id="collab-email-error"
                    role={inviteFeedback.type === 'err' ? 'alert' : 'status'}
                    className={`mt-2 text-xs font-medium ${
                      inviteFeedback.type === 'ok' ? 'text-brand-pine' : 'text-rose-700'
                    }`}
                  >
                    {inviteFeedback.msg}
                  </p>
                )}
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-steel">
                  Accesos actuales ({collaborators.length})
                </h3>
                {collaborators.map((collab) => (
                  <div
                    key={collab.id}
                    className="flex items-center justify-between rounded-xl border border-brand-silver bg-brand-white px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">{collab.name}</p>
                      <p className="text-xs text-brand-steel">
                        {collab.email} · Invitado el {collab.invitedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          collab.role === 'Editor'
                            ? 'bg-brand-emerald/15 text-brand-pine'
                            : 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        {collab.role}
                      </span>
                      {activeActor.canRevokeLinks && (
                        <button
                          type="button"
                          onClick={() => onRemoveCollaborator(collab.id)}
                          aria-label={`Revocar acceso de ${collab.name}`}
                          className="rounded-lg p-1.5 text-brand-steel hover:bg-rose-50 hover:text-rose-600"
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
              <div className="rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 p-4">
                <p className="text-xs font-semibold text-brand-pine">
                  {target.scope === 'vault'
                    ? `Enlace externo para toda la bóveda "${target.vaultName}"`
                    : 'Enlace probatorio verificable en tiempo real para terceros o autoridades'}
                </p>
                <p className="mt-1 text-xs text-neutral-700">
                  El destinatario no requiere cuenta en CoParenta, pero deberá ingresar el Código
                  de Seguridad obligatorio de 6 caracteres. La revocación bloquea su vista al
                  instante.
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div>
                    <label
                      htmlFor="share-permission"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-700"
                    >
                      Nivel de permiso
                    </label>
                    <select
                      id="share-permission"
                      value={linkPermission}
                      onChange={(e) => setLinkPermission(e.target.value as SharePermission)}
                      className="rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-sm font-medium text-neutral-900"
                    >
                      <option value="viewer">Solo lectura (Viewer)</option>
                      <option value="editor">Edición y firma (Editor)</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="share-expires-at"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-neutral-700"
                    >
                      Fecha de expiración
                    </label>
                    <input
                      id="share-expires-at"
                      type="date"
                      value={expiresAt}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-sm text-neutral-900"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isCreatingLink || !activeActor.canManageVault}
                    onClick={() =>
                      onGenerateLink({
                        scope: target.scope,
                        permission: linkPermission,
                        documentId: target.document?.id || null,
                        vaultName: target.vaultName,
                        fileName: target.displayName,
                        expiresAt,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald disabled:opacity-50"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    {isCreatingLink ? 'Generando enlace...' : 'Crear Enlace Probatorio'}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-steel">
                  Enlaces generados ({filteredLinks.length})
                </h3>

                {filteredLinks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-brand-silver p-6 text-center text-xs text-brand-steel">
                    No existen enlaces externos emitidos todavía para este recurso.
                  </p>
                ) : (
                  filteredLinks.map((item) => {
                    const publicUrl = buildPublicUrl(item.token);
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-4 ${
                          item.is_active
                            ? 'border-brand-silver bg-brand-white'
                            : 'border-rose-200 bg-rose-50/40'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                item.is_active
                                  ? 'bg-brand-emerald/15 text-brand-pine'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {item.is_active ? 'Activo · En vivo' : 'Revocado'}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                item.permission === 'editor'
                                  ? 'border border-brand-pine/30 bg-brand-tint text-brand-pine'
                                  : 'border border-brand-silver bg-neutral-100 text-neutral-700'
                              }`}
                            >
                              {item.permission === 'editor'
                                ? 'Permiso: Edición'
                                : 'Permiso: Solo lectura'}
                            </span>
                          </div>
                          <span className="text-xs text-brand-steel">
                            Expira: <strong className="text-neutral-800">{item.expires_at}</strong>
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            readOnly
                            aria-label="Enlace público probatorio"
                            value={publicUrl}
                            className="min-w-0 flex-1 rounded-xl border border-brand-silver bg-neutral-50 px-2.5 py-1.5 font-mono text-xs text-neutral-700"
                          />
                          <button
                            type="button"
                            onClick={() => onCopy(publicUrl, `url-${item.id}`)}
                            className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:border-brand-emerald"
                          >
                            {copiedId === `url-${item.id}` ? (
                              <Check className="h-3.5 w-3.5 text-brand-pine" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedId === `url-${item.id}` ? 'Copiado' : 'Copiar enlace'}
                          </button>
                          <a
                            href={publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-brand-emerald bg-brand-emerald/10 px-2.5 py-1.5 text-xs font-semibold text-brand-pine hover:bg-brand-mint/30"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Abrir
                          </a>
                          {onSendLinkByEmail && item.is_active && (
                            <button
                              type="button"
                              onClick={() => onSendLinkByEmail(item, publicUrl)}
                              className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-emerald hover:text-brand-pine"
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              Enviar correo
                            </button>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-brand-silver/60 pt-3">
                          <div className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4 text-brand-pine" aria-hidden="true" />
                            <span className="text-xs text-brand-steel">Código de Seguridad:</span>
                            <code className="rounded-lg bg-brand-pine px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-brand-white">
                              {item.security_code}
                            </code>
                            <button
                              type="button"
                              onClick={() => onCopy(item.security_code, `code-${item.id}`)}
                              className="inline-flex items-center gap-1 rounded-lg border border-brand-silver bg-brand-white px-2 py-1 text-[11px] font-medium text-neutral-700 hover:border-brand-emerald"
                            >
                              {copiedId === `code-${item.id}` ? (
                                <Check className="h-3 w-3 text-brand-pine" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copiedId === `code-${item.id}` ? 'Copiado' : 'Copiar código'}
                            </button>
                          </div>

                          {item.is_active && activeActor.canRevokeLinks && (
                            confirmRevokeId === item.id ? (
                              <div
                                role="alertdialog"
                                aria-label="Confirmar revocación de enlace"
                                className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2"
                              >
                                <span className="text-xs font-semibold text-rose-800">
                                  ¿Estás seguro de revocar este enlace? El destinatario perderá el
                                  acceso de forma inmediata.
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRevokeId(null)}
                                    className="rounded-lg border border-brand-silver bg-brand-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onRevokeLink(item.id);
                                      setConfirmRevokeId(null);
                                    }}
                                    className="rounded-lg bg-rose-700 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-800"
                                  >
                                    Sí, revocar enlace
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRevokeId(item.id)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                              >
                                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                                Revocar / Eliminar enlace
                              </button>
                            )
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
