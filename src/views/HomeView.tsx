/**
 * CoParenta by CobraTEK — Vista: HomeView (Ruta `/`)
 * Pantalla principal modular con Hero centrado, barra rápida de 4 accesos,
 * 3 tarjetas principales (Card 1 con menú desplegable en hover/clic) y
 * sección dinámica "Mis Documentos" que inicia en estado vacío (0 documentos).
 *
 * [ESTILO PERSONALIZABLE]: Paleta oficial CobraTEK (#4F9975, #6CB892, #8ACDAB,
 * #969696, #DCDCDC, #FEFFFE). Cero emojis Unicode.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Edit3,
  FilePlus2,
  FileSearch,
  FileText,
  FolderLock,
  MessageSquareText,
  PenTool,
  Plane,
  Scale,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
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
    subtitle: 'Cálculo proporcional de ingresos, escolaridad y seguro médico',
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
    subtitle: 'Balance de activos, pasivos, patrimonio neto común y adjudicación',
    route: '/crear-documento/distribucion-bienes',
    icon: Scale,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  activeActor,
  vaultController,
}) => {
  const navigate = useNavigate();
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [signingDoc, setSigningDoc] = useState<DocumentItem | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);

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

  const handleEditDocument = (doc: DocumentItem) => {
    const tipo = doc.template_type || 'manutencion';
    navigate(`/crear-documento/${tipo}?docId=${doc.id}`);
  };

  const handleViewInVault = (doc: DocumentItem) => {
    vaultController.selectVaultAndFolder(doc.vault, doc.folder);
    navigate('/boveda');
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14" aria-label="Inicio CoParenta">
      {/* HERO CENTRADO */}
      <section className="mx-auto max-w-3xl text-center" aria-labelledby="hero-title">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-silver bg-brand-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-pine">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-emerald" aria-hidden="true" />
          Plataforma Legal Familiar · CobraTEK
        </div>

        <h1
          id="hero-title"
          className="font-title text-4xl font-extrabold tracking-tight text-brand-pine sm:text-5xl"
        >
          CoParenta
        </h1>
        <p className="mt-2 text-base font-medium tracking-wide text-brand-steel sm:text-lg">
          Cuentas claras forjan familias
        </p>

        <p className="mt-6 text-lg font-semibold text-neutral-800 sm:text-xl">
          Hola, <span className="text-brand-pine">{activeActor.name}</span>, ¿qué haremos hoy?
        </p>
      </section>

      {/* BARRA DE NAVEGACIÓN RÁPIDA DE 4 ACCESOS */}
      <nav
        aria-label="Accesos rápidos principales"
        className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        <Link
          to="/crear-documento/manutencion"
          className="flex items-center justify-center gap-2 rounded-xl border border-brand-silver bg-brand-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800 transition hover:border-brand-emerald hover:bg-brand-mint/15 hover:text-brand-pine"
        >
          <FilePlus2 className="h-4 w-4 text-brand-emerald" aria-hidden="true" />
          <span>Crear Documento</span>
        </Link>

        <Link
          to="/asistente?modo=consulta"
          className="flex items-center justify-center gap-2 rounded-xl border border-brand-silver bg-brand-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800 transition hover:border-brand-emerald hover:bg-brand-mint/15 hover:text-brand-pine"
        >
          <MessageSquareText className="h-4 w-4 text-brand-emerald" aria-hidden="true" />
          <span>Hacer Consulta Legal</span>
        </Link>

        <Link
          to="/asistente?modo=analizar"
          className="flex items-center justify-center gap-2 rounded-xl border border-brand-silver bg-brand-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800 transition hover:border-brand-emerald hover:bg-brand-mint/15 hover:text-brand-pine"
        >
          <FileSearch className="h-4 w-4 text-brand-emerald" aria-hidden="true" />
          <span>Analizar Documento</span>
        </Link>

        <Link
          to="/boveda"
          className="flex items-center justify-center gap-2 rounded-xl border border-brand-silver bg-brand-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800 transition hover:border-brand-emerald hover:bg-brand-mint/15 hover:text-brand-pine"
        >
          <FolderLock className="h-4 w-4 text-brand-emerald" aria-hidden="true" />
          <span>Bóveda Cifrada</span>
        </Link>
      </nav>

      {/* 3 TARJETAS PRINCIPALES */}
      <section aria-label="Acciones principales" className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* CARD 1: CREAR DOCUMENTO (MENÚ DESPLEGABLE EN HOVER Y CLIC) */}
        <article
          onMouseEnter={() => setIsCreateMenuOpen(true)}
          onMouseLeave={() => setIsCreateMenuOpen(false)}
          className={`modular-card relative flex flex-col justify-between p-6 ${
            isCreateMenuOpen ? 'border-brand-emerald shadow-md' : 'hover:border-brand-emerald'
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
                <FilePlus2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setIsCreateMenuOpen((prev) => !prev)}
                aria-expanded={isCreateMenuOpen}
                aria-controls="create-doc-submenu"
                className="inline-flex items-center gap-1 rounded-lg border border-brand-silver px-2.5 py-1 text-[11px] font-semibold text-brand-pine hover:border-brand-emerald"
              >
                Opciones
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
            <p className="mt-1.5 text-xs leading-relaxed text-brand-steel">
              Redacta acuerdos legales familiares con cálculos automáticos, firma electrónica y
              resguardo en bóveda.
            </p>
          </div>

          {/* Menú integrado desplegable suavemente */}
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
                    className="group flex items-start gap-2.5 rounded-xl border border-brand-silver bg-brand-white p-2.5 transition hover:border-brand-emerald hover:bg-brand-mint/15"
                  >
                    <Icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-emerald group-hover:text-brand-pine"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-neutral-900 group-hover:text-brand-pine">
                        {opt.title}
                      </p>
                      <p className="text-[11px] text-brand-steel">{opt.subtitle}</p>
                    </div>
                    <ArrowRight
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-steel group-hover:text-brand-pine"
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
              onClick={() => setIsCreateMenuOpen(true)}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-pine hover:text-brand-emerald"
            >
              <span>Ver 3 plantillas disponibles</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </article>

        {/* CARD 2: HACER CONSULTA LEGAL */}
        <article className="modular-card flex flex-col justify-between p-6 hover:border-brand-emerald hover:shadow-md">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <MessageSquareText className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-title text-lg font-bold text-neutral-900">
              Hacer Consulta Legal
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-brand-steel">
              Conversa con el Asistente IA de CoParenta sobre obligaciones alimentarias, permisos
              de viaje o patrimonio familiar.
            </p>
          </div>
          <Link
            to="/asistente?modo=consulta"
            className="mt-6 inline-flex items-center justify-between rounded-xl border border-brand-pine bg-brand-pine px-4 py-2.5 text-xs font-semibold text-brand-white transition hover:border-brand-emerald hover:bg-brand-emerald"
          >
            <span>Iniciar consulta</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </article>

        {/* CARD 3: ANALIZAR DOCUMENTO */}
        <article className="modular-card flex flex-col justify-between p-6 hover:border-brand-emerald hover:shadow-md">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-emerald/40 bg-brand-emerald/10 text-brand-pine">
              <FileSearch className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-title text-lg font-bold text-neutral-900">
              Analizar Documento
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-brand-steel">
              Adjunta hasta 5 archivos (comprobantes, convenios o borradores) para recibir una
              revisión guiada y recomendaciones.
            </p>
          </div>
          <Link
            to="/asistente?modo=analizar"
            className="mt-6 inline-flex items-center justify-between rounded-xl border border-brand-silver bg-brand-white px-4 py-2.5 text-xs font-semibold text-brand-pine transition hover:border-brand-emerald hover:bg-brand-mint/20"
          >
            <span>Subir y analizar</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </article>
      </section>

      {/* APARTADO "MIS DOCUMENTOS" EN EL HOME */}
      <section aria-labelledby="my-documents-heading" className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="my-documents-heading"
              className="font-title text-lg font-bold text-brand-pine"
            >
              Mis Documentos
            </h2>
            <p className="text-xs text-brand-steel">
              Registro en vivo de borradores y documentos firmados sincronizados con tus bóvedas
            </p>
          </div>
          {vaultController.documents.length > 0 && (
            <Link
              to="/boveda"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-pine hover:border-brand-emerald"
            >
              <FolderLock className="h-3.5 w-3.5" aria-hidden="true" />
              Ir a la Bóveda Cifrada
            </Link>
          )}
        </div>

        {vaultController.documents.length === 0 ? (
          /* ESTADO INICIAL VACÍO (0 DOCUMENTOS PRECARGADOS) */
          <div className="modular-card flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-silver bg-neutral-50 text-brand-emerald">
              <FileText className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-4 text-sm font-semibold text-neutral-800">
              No tienes documentos registrados todavía
            </p>
            <p className="mt-1 max-w-md text-xs text-brand-steel">
              Cuando redactes, guardes o firmes un acuerdo, aparecerá aquí con acciones directas
              para firmarlo, compartirlo o revisarlo en tu bóveda cifrada.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/crear-documento/manutencion"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-pine px-4 py-2.5 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Crear primer documento
              </Link>
              <Link
                to="/boveda"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-silver bg-brand-white px-4 py-2.5 text-xs font-semibold text-brand-pine transition hover:border-brand-emerald hover:bg-brand-mint/15"
              >
                <FolderLock className="h-4 w-4" aria-hidden="true" />
                Ir a la Bóveda Cifrada
              </Link>
            </div>
          </div>
        ) : (
          /* LISTADO DINÁMICO DE DOCUMENTOS */
          <div className="modular-card overflow-hidden">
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
                          className="h-4 w-4 shrink-0 text-brand-emerald"
                          aria-hidden="true"
                        />
                        <p className="truncate text-sm font-bold text-neutral-900">
                          {doc.file_name}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isSigned
                              ? 'bg-brand-emerald/15 text-brand-pine'
                              : 'border border-brand-silver bg-neutral-50 text-brand-steel'
                          }`}
                        >
                          {isSigned ? 'Firmado' : 'Borrador'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-brand-steel">
                        Bóveda: <strong className="text-neutral-700">{doc.vault}</strong> /{' '}
                        {doc.folder} · {formattedDate} · {doc.version}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isSigned && activeActor.canSignDocuments && (
                        <button
                          type="button"
                          onClick={() => handleOpenSign(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pine px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-brand-emerald"
                        >
                          <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                          Firmar ahora
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenShare(doc)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-emerald hover:text-brand-pine"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Compartir enlace
                      </button>

                      {activeActor.canEditDocuments && (
                        <button
                          type="button"
                          onClick={() => handleEditDocument(doc)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:border-brand-emerald hover:text-brand-pine"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Editar
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleViewInVault(doc)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-brand-emerald/50 bg-brand-emerald/10 px-3 py-1.5 text-xs font-semibold text-brand-pine hover:bg-brand-mint/30"
                      >
                        <FolderLock className="h-3.5 w-3.5" aria-hidden="true" />
                        Ver en Bóveda
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Modal de Firma directa desde Home */}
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

      {/* Modal de Compartición directa desde Home */}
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
      />
    </main>
  );
};
