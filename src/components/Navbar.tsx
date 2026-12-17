/**
 * CoParenta by CobraTEK — Componente: Navbar
 * Barra superior unicolor en verde pino CobraTEK (#4F9975) de alto contraste,
 * sin menú central recargado: logo oficial a la izquierda, enlace discreto de
 * retorno cuando estás en una subvista y selector de perfil (solo nombre) a la derecha.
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
  className = 'h-9 w-9',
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
    <header className="sticky top-0 z-30 border-b border-[#3D7D5E] bg-brand-pine text-brand-white shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Identidad CoParenta + retorno discreto en subpáginas */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
            aria-label="Ir al Inicio de CoParenta"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-white p-1.5 shadow-sm">
              <CoParentaBrandMark className="h-full w-full" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-title text-base font-bold tracking-wide text-brand-white">
                  CoParenta
                </span>
                <span className="hidden text-[10px] font-semibold uppercase tracking-widest text-white/75 sm:inline">
                  by CobraTEK
                </span>
              </div>
            </div>
          </button>

          {!isHome && (
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inicio</span>
            </button>
          )}
        </div>

        {/* Selector de perfil: únicamente el nombre, alto contraste */}
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 shrink-0 text-white/90" aria-hidden="true" />
          <label htmlFor="actor-session-select" className="sr-only">
            Seleccionar perfil activo
          </label>
          <select
            id="actor-session-select"
            value={activeActor.id}
            onChange={(e) => onSelectActor(e.target.value)}
            aria-label="Seleccionar perfil activo"
            className="rounded-xl border border-white/30 bg-brand-white px-3 py-1.5 text-xs font-semibold text-neutral-900 shadow-sm transition hover:border-brand-mint focus:outline-none sm:min-w-[170px]"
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
