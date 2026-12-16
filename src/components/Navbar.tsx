/**
 * CoParenta by CobraTEK — Componente: Navbar
 * Barra superior modular con logotipo geométrico SVG de CoParenta by CobraTek,
 * navegación entre vistas (Inicio, Asistente IA, Bóveda Cifrada) y selector de usuario.
 *
 * [ESTILO PERSONALIZABLE]: Paleta oficial CobraTEK (#4F9975, #6CB892, #DCDCDC, #FEFFFE).
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bot,
  Database,
  HardDrive,
  Home,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ActorProfile } from '../models/types';

interface NavbarProps {
  actors: ActorProfile[];
  activeActor: ActorProfile;
  onSelectActor: (actorId: string) => void;
  connectionMode: 'supabase' | 'localStorage';
  vaultUnlocked: boolean;
}

export const CoParentaLogoSvg: React.FC<{ className?: string }> = ({
  className = 'h-9 w-9',
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="1.5"
      y="1.5"
      width="37"
      height="37"
      rx="9"
      fill="#FEFFFE"
      stroke="#6CB892"
      strokeWidth="2"
    />
    <path
      d="M20 7L31 13.3V24.5C31 28.9 26.4 32.1 20 34C13.6 32.1 9 28.9 9 24.5V13.3L20 7Z"
      stroke="#4F9975"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M14.5 21.5L18.5 17.5L22 21L26 16.5"
      stroke="#6CB892"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="13.5" r="2" fill="#4F9975" />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  actors,
  activeActor,
  onSelectActor,
  connectionMode,
  vaultUnlocked,
}) => {
  const location = useLocation();
  const path = location.pathname;

  const isHome = path === '/' || path.startsWith('/crear-documento');
  const isAssistant = path.startsWith('/asistente');
  const isVault = path.startsWith('/boveda') || path.startsWith('/vault');

  return (
    <header className="sticky top-0 z-30 border-b border-brand-silver bg-brand-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Identidad CoParenta by CobraTek */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-3 focus:outline-none"
            aria-label="CoParenta by CobraTek Inicio"
          >
            <CoParentaLogoSvg className="h-9 w-9 shrink-0" />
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
          </Link>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              connectionMode === 'supabase'
                ? 'border-brand-emerald/50 bg-brand-emerald/10 text-brand-pine'
                : 'border-brand-silver bg-brand-white text-brand-steel'
            }`}
            title={
              connectionMode === 'supabase'
                ? 'Conectado a Supabase PostgreSQL y Realtime'
                : 'Modo resiliente local activo (localStorage)'
            }
          >
            {connectionMode === 'supabase' ? (
              <Database className="h-3.5 w-3.5 text-brand-emerald" aria-hidden="true" />
            ) : (
              <HardDrive className="h-3.5 w-3.5 text-brand-steel" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {connectionMode === 'supabase' ? 'Supabase Realtime' : 'Resiliente Local'}
            </span>
          </span>
        </div>

        {/* Navegación entre vistas */}
        <nav aria-label="Navegación principal" className="flex items-center gap-1.5">
          <Link
            to="/"
            aria-current={isHome ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              isHome
                ? 'bg-brand-pine text-brand-white'
                : 'text-neutral-700 hover:bg-brand-mint/20 hover:text-brand-pine'
            }`}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Inicio</span>
          </Link>

          <Link
            to="/asistente"
            aria-current={isAssistant ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              isAssistant
                ? 'bg-brand-pine text-brand-white'
                : 'text-neutral-700 hover:bg-brand-mint/20 hover:text-brand-pine'
            }`}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>Asistente IA</span>
          </Link>

          <Link
            to="/boveda"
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
          </Link>
        </nav>

        {/* Selector rápido de usuario activo */}
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 shrink-0 text-brand-emerald" aria-hidden="true" />
          <label htmlFor="actor-session-select" className="sr-only">
            Seleccionar usuario activo
          </label>
          <select
            id="actor-session-select"
            value={activeActor.id}
            onChange={(e) => onSelectActor(e.target.value)}
            aria-label="Selector rápido de usuario activo"
            className="w-full rounded-xl border border-brand-silver bg-brand-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:border-brand-emerald focus:border-brand-pine sm:w-auto sm:max-w-[310px]"
          >
            {actors.map((actor) => (
              <option key={actor.id} value={actor.id}>
                {actor.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
};
