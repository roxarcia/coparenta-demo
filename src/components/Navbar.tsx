/**
 * CoParenta (CobraTEK) — Componente: Navbar
 * Barra superior minimalista con navegación principal, indicador de conexión
 * y selector rápido de actor / rol (A-01 / A-02).
 *
 * [ESTILO PERSONALIZABLE]: Ajusta paleta, tipografía y espaciado aquí sin
 * modificar los controladores de estado.
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText, ShieldCheck, UserCheck, Database, HardDrive } from 'lucide-react';
import { ActorProfile } from '../models/types';

interface NavbarProps {
  actors: ActorProfile[];
  activeActor: ActorProfile;
  onSelectActor: (actorId: string) => void;
  connectionMode: 'supabase' | 'localStorage';
  vaultUnlocked: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  actors,
  activeActor,
  onSelectActor,
  connectionMode,
  vaultUnlocked,
}) => {
  const location = useLocation();
  const isVaultRoute = location.pathname.startsWith('/vault');

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Identidad CoParenta (CobraTEK) */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 focus:outline-none"
            aria-label="CoParenta Inicio"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  CoParenta
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  CobraTEK
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Gestión Legal Familiar y Custodia Cifrada
              </p>
            </div>
          </Link>

          {/* Indicador compacto de persistencia */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              connectionMode === 'supabase'
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
            }`}
            title={
              connectionMode === 'supabase'
                ? 'Conectado a Supabase PostgreSQL + Realtime'
                : 'Modo resiliente local activo (localStorage)'
            }
          >
            {connectionMode === 'supabase' ? (
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {connectionMode === 'supabase' ? 'Supabase Realtime' : 'Resiliente Local'}
            </span>
          </span>
        </div>

        {/* Navegación principal */}
        <nav aria-label="Navegación principal" className="flex items-center gap-1.5">
          <Link
            to="/"
            aria-current={!isVaultRoute ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              !isVaultRoute
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Gestión Legal IA</span>
          </Link>

          <Link
            to="/vault"
            aria-current={isVaultRoute ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              isVaultRoute
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Bóveda Cifrada</span>
            <span
              className={`h-2 w-2 rounded-full ${
                vaultUnlocked ? 'bg-emerald-400' : 'bg-slate-400'
              }`}
              aria-label={vaultUnlocked ? 'Bóveda desbloqueada' : 'Bóveda bloqueada'}
            />
          </Link>
        </nav>

        {/* Selector rápido de sesión / rol (A-01 / A-02) */}
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <label htmlFor="actor-session-select" className="sr-only">
            Cambiar actor y rol de sesión
          </label>
          <select
            id="actor-session-select"
            value={activeActor.id}
            onChange={(e) => onSelectActor(e.target.value)}
            aria-label="Selector rápido de sesión y rol"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm transition hover:border-slate-400 focus:border-blue-600 sm:w-auto sm:max-w-[330px]"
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
