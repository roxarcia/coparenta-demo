/**
 * CoParenta by CobraTEK — Componente: Navbar
 * Barra superior unicolor con logo oficial, retorno discreto en subpáginas,
 * botón conmutador de paleta de colores (Actual vs Bosque Cálido) y selector
 * de perfil mostrando únicamente el nombre.
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Palette, UserCheck } from 'lucide-react';
import { ActorProfile } from '../models/types';

export type ThemePalette = 'actual' | 'propuesta';

interface NavbarProps {
  actors: ActorProfile[];
  activeActor: ActorProfile;
  onSelectActor: (actorId: string) => void;
  vaultUnlocked: boolean;
  theme: ThemePalette;
  onToggleTheme: () => void;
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
  theme,
  onToggleTheme,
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
    <header className="sticky top-0 z-30 border-b border-brand-pine-dark bg-brand-pine text-brand-white shadow-sm transition-colors duration-200">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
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
              className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inicio</span>
            </button>
          )}
        </div>

        {/* Controles derechos: Botón de paleta + Selector de perfil */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            title="Cambiar entre la paleta actual y la propuesta Bosque & Arena Cálida"
            aria-label="Cambiar propuesta de colores"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-white/20"
          >
            <Palette className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">
              {theme === 'actual' ? 'Probar paleta Bosque' : 'Volver a paleta Pino'}
            </span>
            <span className="sm:hidden">Color</span>
          </button>

          <div className="flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 shrink-0 text-white/90" aria-hidden="true" />
            <label htmlFor="actor-session-select" className="sr-only">
              Seleccionar perfil activo
            </label>
            <select
              id="actor-session-select"
              value={activeActor.id}
              onChange={(e) => onSelectActor(e.target.value)}
              aria-label="Seleccionar perfil activo"
              className="rounded-xl border border-white/30 bg-brand-white px-3 py-1.5 text-xs font-semibold text-neutral-900 shadow-sm transition hover:border-brand-mint focus:outline-none sm:min-w-[160px]"
            >
              {actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
};
