/**
 * CoParenta by CobraTEK — Componente: Navbar
 * Barra superior unicolor en verde pino CobraTEK (#4F9975) con logo oficial,
 * retorno discreto en subpáginas y selector de perfil (únicamente el nombre).
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserCheck } from 'lucide-react';
import { ActorProfile } from '../models/types';

interface NavbarProps {
  actors: ActorProfile[];
  activeActor: ActorProfile;
  onSelectActor: (actorId: string) => void;
  vaultUnlocked: boolean;
  onAttemptNavigate?: (to: string) => void;
}

export const CoParentaBrandMark: React.FC<{ className?: string }> = ({
  className = 'h-10 w-10',
}) => (
  <img
    src="./coparenta-logo.png"
    alt="Logo CoParenta"
    className={`${className} object-contain`}
  />
);

export const Navbar: React.FC<NavbarProps> = ({
  actors,
  activeActor,
  onSelectActor,
  onAttemptNavigate,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';

  const handleNav = (to: string) => {
    if (onAttemptNavigate) {
      onAttemptNavigate(to);
    } else {
      navigate(to);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-brand-pine-dark bg-brand-pine text-brand-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        {/* Identidad CoParenta + retorno discreto en subpáginas */}
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-3 text-left focus:outline-none"
            aria-label="Ir al Inicio de CoParenta"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-white p-1.5 shadow-sm">
              <CoParentaBrandMark className="h-full w-full" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-title text-lg font-bold tracking-wide text-brand-white">
                CoParenta
              </span>
              <span className="hidden text-xs font-semibold uppercase tracking-widest text-white/80 sm:inline">
                by CobraTEK
              </span>
            </div>
          </button>

          {!isHome && (
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-sm font-semibold text-brand-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Inicio</span>
            </button>
          )}
        </div>

        {/* Selector de perfil: únicamente el nombre */}
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 shrink-0 text-white/90" aria-hidden="true" />
          <label htmlFor="actor-session-select" className="sr-only">
            Seleccionar perfil activo
          </label>
          <select
            id="actor-session-select"
            value={activeActor.id}
            onChange={(e) => onSelectActor(e.target.value)}
            aria-label="Seleccionar perfil activo"
            className="rounded-xl border border-white/30 bg-brand-white px-3.5 py-2 text-sm font-semibold text-neutral-900 shadow-sm transition hover:border-brand-mint focus:outline-none sm:min-w-[190px]"
          >
            {actors.map((actor) => (
              <option key={actor.id} value={actor.id}>
                {actor.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
};
