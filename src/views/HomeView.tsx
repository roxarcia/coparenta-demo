/**
 * CoParenta by CobraTEK — Vista: HomeView (Ruta `/`)
 * - Banner Hero unicolor (#4F9975) de alto contraste con el logo y título CoParenta con sombra
 * - 3 tarjetas principales con contraste nítido:
 *     1) Crear Documento (despliega en hover y clic las 3 plantillas)
 *     2) Hacer Consulta Legal (abre el Asistente IA)
 *     3) Mis Documentos (acceso directo a la Bóveda Cifrada y resumen de expedientes)
 * - Apartado dinámico "Mis Documentos" debajo (arranca vacío en 0 documentos)
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  FolderLock,
  Mail,
  MessageSquareText,
  PenTool,
  Plane,
  Scale,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import { DocumentViewerModal } from '../components/DocumentViewerModal';
import { CoParentaBrandMark } from '../components/Navbar';
import { EmailDraftContext, SendEmailModal } from '../components/SendEmailModal';
import { ShareDocumentModal, ShareTarget } from '../components/ShareDocumentModal';
import { SignatureModal } from '../components/SignatureModal';
import { useShareLinks } from '../controllers/useShareLinks';
import { useSignature } from '../controllers/useSignature';
import { useVaultStorage } from '../controllers/useVaultStorage';
import { ActorProfile, DocumentItem } from '../models/types';

interface HomeViewProps {
  activeActor: ActorProfile;
  vaultController: ReturnType<typeof useVaultStorage>;
}

const CREATE_DOC_OPTIONS = [
  {
    title: 'Manutención Infantil',
    subtitle: 'Aportes proporcionales, escolaridad y seguro médico',
    route: '/crear-documento/manutencion',
    icon: Users,
  },
  {
    title: 'Permiso de Viaje',
    subtitle: 'Autorización temporal verificable con cláusula médica',
    route: '/crear-documento/permiso-viaje',
    icon: Plane,
  },
  {
    title: 'Distribución de Bienes',
    subtitle: 'Activos, pasivos, patrimonio neto común y adjudicación',
    route: '/crear-documento/distribucion-bienes',
    icon: Scale,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  activeActor,
  vaultController,
}) => {
  const navigate = useNavigate();
  const [isCreateHovered, setIsCreateHovered] = useState(false);
  const [isCreatePinned, setIsCreatePinned] = useState(false);
  const isCreateMenuOpen = isCreateHovered || isCreatePinned;
  const [signingDoc, setSigningDoc] = useState<DocumentItem | null>(null);
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [emailContext, setEmailContext] = useState<EmailDraftContext | null>(null);

  const signature = useSignature(activeActor.name, activeActor.roleTitle);
  const shareController = useShareLinks(vaultController.appendLog);

  const handleOpenSign = (doc: DocumentItem) => {
    setSigningDoc(doc);
    signature.openSignatureModal(activeActor.name);
  };

  const handleConfirmHomeSignature = async (
    drawnDataUrl: string | null,
    isCanvasEmpty: boolean
  ) => {
    if (!signingDoc) return;
    const payload = await signature.finalizeSignature({
      documentHtml: signingDoc.html_content || signingDoc.file_name,
      drawnDataUrl,
      isCanvasEmpty,
    });
    if (payload) {
      await vaultController.signExistingDocument(signingDoc, payload);
      setSigningDoc(null);
    }
  };

  const handleOpenShare = (doc: DocumentItem) => {
    setShareTarget({
      scope: 'document',
      document: doc,
      vaultName: doc.vault,
      displayName: doc.file_name,
    });
    shareController.loadLinks({ documentId: doc.id });
  };

  const handleOpenEmailForDoc = (doc: DocumentItem) => {
    setEmailContext({
      defaultSubject: `CoParenta: ${doc.file_name}`,
      defaultBody: [
        `Hola,`,
        ``,
        `Te comparto la actualización del documento "${doc.file_name}" (${doc.status}) resguardado en la bóveda ${doc.vault} / ${doc.folder} en CoParenta.`,
        doc.hash_sha256 ? `Huella de integridad SHA-256: ${doc.hash_sha256}` : '',
        ``,
        `Enviado por ${activeActor.name} desde CoParenta.`,
      ]
        .filter(Boolean)
        .join('\n'),
      resourceLabel: doc.file_name,
    });
  };

  const handleEditDocument = (doc: DocumentItem) => {
    const tipo = doc.template_type || 'manutencion';
    navigate(`/crear-documento/${tipo}?docId=${doc.id}`);
  };

  const handleViewInVault = (doc: DocumentItem) => {
    vaultController.selectVaultAndFolder(doc.vault, doc.folder);
    navigate('/boveda');
  };

  const docsCount = vaultController.documents.length;

  return (
    <main className="pb-14" aria-label="Inicio CoParenta">
      {/* BANNER CON DEGRADADO Y DESTELLO COBRATEK */}
      <section
        aria-labelledby="hero-title"
        className="brand-banner-gradient overflow-x-hidden px-5 pb-16 pt-8 text-center text-brand-white sm:px-8 sm:pb-20 sm:pt-10"
      >
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-white p-2.5 shadow-lg">
            <CoParentaBrandMark className="h-full w-full" />
          </div>

          <h1
            id="hero-title"
            className="hero-title-shadow font-title text-[2.15rem] font-extrabold leading-tight tracking-tight text-brand-white sm:text-5xl md:text-6xl"
          >
            CoParenta
          </h1>

          <p className="mt-2.5 text-lg font-medium tracking-wide text-white/95 sm:text-xl">
            Cuentas claras forjan familias
          </p>

          <p className="mt-5 inline-block rounded-full border border-white/25 bg-white/10 px-6 py-2 text-base font-semibold text-brand-white sm:text-lg">
            Hola, {activeActor.name}, ¿qué haremos hoy?
          </p>
        </div>
      </section>

      {/* CONTENIDO PRINCIPAL ELEVADO SOBRE EL BANNER */}
      <div className="mx-auto -mt-10 max-w-7xl px-5 sm:px-8">
        {/* 3 TARJETAS PRINCIPALES: Crear Documento | Hacer Consulta Legal | Mis Documentos */}
        <section
          aria-label="Acciones principales"
          className="grid grid-cols-1 gap-6 md:grid-cols-3"
        >
          {/* CARD 1: CREAR DOCUMENTO (DESPLIEGA EN HOVER Y FIJA CON CLIC SIN CONFLICTO) */}
          <article
            onMouseEnter={() => setIsCreateHovered(true)}
            onMouseLeave={() => setIsCreateHovered(false)}
            className={`modular-card relative flex flex-col justify-between p-6 shadow-md ${
              isCreateMenuOpen
                ? 'border-brand-pine ring-2 ring-brand-emerald/30'
                : 'hover:border-brand-pine hover:shadow-lg'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-pine text-brand-white shadow-sm">
                  <FilePlus2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreatePinned((prev) => !prev)}
                  aria-expanded={isCreateMenuOpen}
                  aria-controls="create-doc-submenu"
                  className="inline-flex items-center gap-1 rounded-lg border border-brand-silver bg-brand-surface px-2.5 py-1 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
                >
                  Elegir
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      isCreateMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <h2 className="mt-4 font-title text-lg font-bold text-neutral-900">
                Crear Documento
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Redacta acuerdos claros con cálculos automáticos, firma electrónica y resguardo en
                tu bóveda.
              </p>
            </div>

            <div
              id="create-doc-submenu"
              className={`overflow-hidden transition-all duration-300 ${
                isCreateMenuOpen ? 'mt-4 max-h-96 opacity-100' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="space-y-2 border-t border-brand-silver pt-3.5">
                {CREATE_DOC_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <Link
                      key={opt.route}
                      to={opt.route}
                      className="group flex items-start gap-2.5 rounded-xl border border-brand-silver bg-brand-soft p-2.5 transition hover:border-brand-pine hover:bg-brand-tint"
                    >
                      <Icon
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand-pine"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-neutral-900 group-hover:text-brand-pine">
                          {opt.title}
                        </p>
                        <p className="text-xs text-neutral-600">{opt.subtitle}</p>
                      </div>
                      <ArrowRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand-pine"
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
              </div>
            </div>

            {!isCreateMenuOpen && (
              <button
                type="button"
                onClick={() => setIsCreatePinned(true)}
                className="mt-6 inline-flex items-center justify-between rounded-xl bg-brand-pine px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-pine-dark"
              >
                <span>Elegir plantilla</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </article>

          {/* CARD 2: HACER CONSULTA LEGAL */}
          <article className="modular-card flex flex-col justify-between p-6 shadow-md hover:border-brand-pine hover:shadow-lg">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-pine text-brand-white shadow-sm">
                <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-title text-lg font-bold text-neutral-900">
                Hacer Consulta Legal
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Conversa con nuestro asistente sobre manutención, viajes con menores o acuerdos de
                patrimonio.
              </p>
            </div>
            <Link
              to="/asistente"
              className="mt-6 inline-flex items-center justify-between rounded-xl bg-brand-pine px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-pine-dark"
            >
              <span>Iniciar consulta</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>

          {/* CARD 3: MIS DOCUMENTOS (INTERCAMBIADA POR ANALIZAR DOCUMENTO) */}
          <article className="modular-card flex flex-col justify-between p-6 shadow-md hover:border-brand-pine hover:shadow-lg">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-pine text-brand-white shadow-sm">
                  <FolderLock className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-pine">
                  {docsCount} {docsCount === 1 ? 'documento' : 'documentos'}
                </span>
              </div>
              <h2 className="mt-4 font-title text-lg font-bold text-neutral-900">
                Mis Documentos
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Accede a tu bóveda cifrada, organiza tus expedientes por carpetas y gestiona
                enlaces compartidos.
              </p>
            </div>
            <Link
              to="/boveda"
              className="mt-6 inline-flex items-center justify-between rounded-xl bg-brand-pine px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-pine-dark"
            >
              <span>Abrir Bóveda Cifrada</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>
        </section>

        {/* LISTADO DINÁMICO DE MIS DOCUMENTOS */}
        <section aria-labelledby="my-documents-heading" className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2
                id="my-documents-heading"
                className="font-title text-lg font-bold text-neutral-900"
              >
                Mis Documentos Recientes
              </h2>
              <p className="text-sm text-neutral-600">
                Borradores y documentos firmados sincronizados con tus bóvedas
              </p>
            </div>
          </div>

          {vaultController.documents.length === 0 ? (
            <div className="modular-card flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-tint text-brand-pine">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-3 text-base font-semibold text-neutral-900">
                No tienes documentos registrados todavía
              </p>
              <p className="mt-1 max-w-md text-sm text-neutral-600">
                Cuando crees, guardes o firmes un documento aparecerá listado aquí con acceso
                rápido para firmarlo, compartirlo o enviarlo por correo.
              </p>
            </div>
          ) : (
            <div className="modular-card overflow-hidden shadow-md">
              <div className="divide-y divide-brand-silver">
                {vaultController.documents.map((doc) => {
                  const isSigned = doc.status === 'Firmado';
                  const formattedDate = new Date(doc.created_at).toLocaleDateString('es-ES', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  });
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText
                            className="h-4 w-4 shrink-0 text-brand-pine"
                            aria-hidden="true"
                          />
                          <p className="truncate text-sm font-bold text-neutral-900">
                            {doc.file_name}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isSigned
                                ? 'bg-brand-pine text-brand-white'
                                : 'border border-brand-silver bg-brand-surface text-neutral-700'
                            }`}
                          >
                            {isSigned ? 'Firmado' : 'Borrador'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-neutral-600">
                          Bóveda: <strong className="text-neutral-900">{doc.vault}</strong> /{' '}
                          {doc.folder} · {formattedDate} · {doc.version}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isSigned && activeActor.canSignDocuments && (
                          <button
                            type="button"
                            onClick={() => handleOpenSign(doc)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-brand-pine-dark"
                          >
                            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                            Firmar ahora
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setViewingDoc(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Ver
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEmailForDoc(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          Enviar correo
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenShare(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Compartir
                        </button>

                        {activeActor.canEditDocuments && (
                          <button
                            type="button"
                            onClick={() => handleEditDocument(doc)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-soft px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-pine hover:text-brand-pine"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Editar
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleViewInVault(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-pine bg-brand-tint px-3 py-1.5 text-xs font-semibold text-brand-pine hover:bg-brand-pine hover:text-brand-white"
                        >
                          <FolderLock className="h-3.5 w-3.5" aria-hidden="true" />
                          Ver en Bóveda
                        </button>

                        {activeActor.canManageVault &&
                          (confirmDeleteDocId === doc.id ? (
                            <div
                              role="alertdialog"
                              aria-label={`Confirmar eliminación de ${doc.file_name}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1"
                            >
                              <span className="text-[11px] font-semibold text-rose-800">
                                ¿Eliminar?
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  await vaultController.deleteDocument(doc);
                                  setConfirmDeleteDocId(null);
                                }}
                                className="rounded-lg bg-rose-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-800"
                              >
                                Sí
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDocId(null)}
                                className="rounded-lg border border-brand-silver bg-brand-white px-2 py-0.5 text-[11px] text-neutral-700"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDocId(doc.id)}
                              aria-label={`Eliminar ${doc.file_name}`}
                              title="Eliminar documento"
                              className="inline-flex items-center gap-1 rounded-xl border border-brand-silver bg-brand-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:border-rose-400 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      <DocumentViewerModal document={viewingDoc} onClose={() => setViewingDoc(null)} />

      <SignatureModal
        isOpen={signature.isSignatureModalOpen}
        documentTitle={signingDoc?.file_name}
        actors={signature.actors}
        selectedSignerId={signature.selectedSignerId}
        signatureMode={signature.signatureMode}
        typedName={signature.typedName}
        error={signature.signatureError}
        isFinalizing={signature.isFinalizing}
        onSelectSigner={signature.selectSignerById}
        onChangeMode={signature.setSignatureMode}
        onChangeTypedName={signature.setTypedName}
        onClose={() => {
          signature.closeSignatureModal();
          setSigningDoc(null);
        }}
        onConfirm={handleConfirmHomeSignature}
      />

      <ShareDocumentModal
        target={shareTarget}
        activeActor={activeActor}
        collaborators={vaultController.collaborators}
        links={shareController.links}
        copiedId={shareController.copiedId}
        isCreatingLink={shareController.isCreating}
        onClose={() => setShareTarget(null)}
        onInviteCollaborator={vaultController.inviteCollaborator}
        onRemoveCollaborator={vaultController.removeCollaborator}
        onGenerateLink={shareController.generateLink}
        onRevokeLink={shareController.revokeLink}
        onCopy={shareController.copyToClipboard}
        buildPublicUrl={shareController.buildPublicUrl}
        onSendLinkByEmail={(link, publicUrl) =>
          setEmailContext({
            defaultSubject: `Enlace verificado CoParenta: ${link.file_name}`,
            defaultBody: [
              `Hola,`,
              ``,
              `${activeActor.name} te ha compartido acceso seguro a "${link.file_name}" mediante CoParenta.`,
              ``,
              `Enlace de verificación: ${publicUrl}`,
              `Código de seguridad (6 caracteres): ${link.security_code}`,
              `Vigencia hasta: ${link.expires_at}`,
            ].join('\n'),
            resourceLabel: link.file_name,
          })
        }
      />

      <SendEmailModal
        context={emailContext}
        senderName={activeActor.name}
        onClose={() => setEmailContext(null)}
        onEmailSent={(info) =>
          vaultController.appendLog('EMAIL_SENT', `${info.to} (${info.resourceLabel})`, 'OK')
        }
      />
    </main>
  );
};
