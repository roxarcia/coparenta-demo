/**
 * CoParenta by CobraTEK — Componente: Navbar
 * Barra superior limpia con el logo oficial de CoParenta, navegación entre vistas
 * (con soporte de confirmación al salir de cuestionarios) y selector de perfil
 * mostrando únicamente el nombre del usuario.
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bot, Home, ShieldCheck, UserCheck } from 'lucide-react';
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
  vaultUnlocked,
  onAttemptNavigate,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  const isHome = path === '/' || path.startsWith('/crear-documento');
  const isAssistant = path.startsWith('/asistente');
  const isVault = path.startsWith('/boveda') || path.startsWith('/vault');

  const handleNav = (to: string) => {
    if (onAttemptNavigate) {
      onAttemptNavigate(to);
    } else {
      navigate(to);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-brand-silver bg-brand-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Identidad CoParenta con logo oficial */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex items-center gap-3 text-left focus:outline-none"
          aria-label="CoParenta Inicio"
        >
          <CoParentaBrandMark className="h-9 w-9 shrink-0" />
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-title text-base font-bold tracking-wide text-brand-pine">
                CoParenta
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-brand-steel">
                by CobraTEK
              </span>
            </div>
            <p className="text-[11px] text-brand-steel">
              Cuentas claras forjan familias
            </p>
          </div>
        </button>

        {/* Navegación entre vistas */}
        <nav aria-label="Navegación principal" className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleNav('/')}
            aria-current={isHome ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              isHome
                ? 'bg-brand-pine text-brand-white'
                : 'text-neutral-700 hover:bg-brand-mint/20 hover:text-brand-pine'
            }`}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Inicio</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('/asistente')}
            aria-current={isAssistant ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              isAssistant
                ? 'bg-brand-pine text-brand-white'
                : 'text-neutral-700 hover:bg-brand-mint/20 hover:text-brand-pine'
            }`}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>Asistente IA</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('/boveda')}
            aria-current={isVault ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              isVault
                ? 'bg-brand-pine text-brand-white'
                : 'text-neutral-700 hover:bg-brand-mint/20 hover:text-brand-pine'
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Bóveda Cifrada</span>
            <span
              className={`h-2 w-2 rounded-full ${
                vaultUnlocked ? 'bg-brand-mint' : 'bg-brand-silver'
              }`}
              aria-label={vaultUnlocked ? 'Bóveda desbloqueada' : 'Bóveda bloqueada'}
            />
          </button>
        </nav>

        {/* Selector de perfil: solo nombre */}
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 shrink-0 text-brand-emerald" aria-hidden="true" />
          <label htmlFor="actor-session-select" className="sr-only">
            Seleccionar perfil activo
          </label>
          <select
            id="actor-session-select"
            value={activeActor.id}
            onChange={(e) => onSelectActor(e.target.value)}
            aria-label="Seleccionar perfil activo"
            className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:border-brand-emerald focus:border-brand-pine sm:w-auto sm:min-w-[180px]"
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
