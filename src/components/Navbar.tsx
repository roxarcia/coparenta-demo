/**
 * CoParenta by CobraTEK — Componente: Navbar
 * - En Home: sin texto redundante arriba a la izquierda (el Hero ya muestra CoParenta)
 * - En subpáginas: logo compacto + botón discreto de retorno a Inicio
 * - Derecha: únicamente icono de perfil con menú desplegable para cambiar de usuario
 */

import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, User } from 'lucide-react';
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

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isProfileOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileOpen]);

  const handleNav = (to: string) => {
    if (onAttemptNavigate) {
      onAttemptNavigate(to);
    } else {
      navigate(to);
    }
  };

  return (
    <header className="brand-navbar-gradient sticky top-0 z-30 border-b border-white/15 text-brand-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2.5 sm:px-8">
        {/* Izquierda: vacío en Home (sin redundancia); en subpáginas, logo + botón Inicio */}
        <div className="flex min-h-[38px] items-center gap-3">
          {!isHome && (
            <>
              <button
                type="button"
                onClick={() => handleNav('/')}
                className="flex items-center gap-2.5 text-left focus:outline-none"
                aria-label="Ir al Inicio de CoParenta"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-white p-1 shadow-sm">
                  <CoParentaBrandMark className="h-full w-full" />
                </div>
                <span className="font-title text-sm font-bold tracking-wide text-brand-white">
                  CoParenta
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNav('/')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inicio</span>
              </button>
            </>
          )}
        </div>

        {/* Derecha: únicamente icono de perfil con menú desplegable */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={isProfileOpen}
            aria-label="Cambiar perfil activo"
            title="Perfil"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/15 text-brand-white shadow-sm transition hover:bg-white/25 focus:outline-none"
          >
            <User className="h-4.5 w-4.5" aria-hidden="true" />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              aria-label="Perfiles disponibles"
              className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-brand-silver bg-brand-white py-1.5 text-neutral-900 shadow-lg"
            >
              <p className="border-b border-brand-silver/60 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-steel">
                Perfil activo
              </p>
              {actors.map((actor) => {
                const isSelected = actor.id === activeActor.id;
                return (
                  <button
                    key={actor.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      onSelectActor(actor.id);
                      setIsProfileOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm transition ${
                      isSelected
                        ? 'bg-brand-tint font-semibold text-brand-pine'
                        : 'text-neutral-800 hover:bg-brand-soft'
                    }`}
                  >
                    <span>{actor.name}</span>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-brand-pine" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
