/**
 * CoParenta by CobraTEK — Enrutador Principal Multipágina (HashRouter)
 * Gestiona el perfil activo y la guardia de confirmación al salir de cuestionarios
 * con cambios sin guardar.
 */

import React, { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ConfirmLeaveModal } from './components/ConfirmLeaveModal';
import { Navbar } from './components/Navbar';
import { useVaultStorage } from './controllers/useVaultStorage';
import { ACTORS } from './models/pilotData';
import { AssistantView } from './views/AssistantView';
import { DocumentBuilderView } from './views/DocumentBuilderView';
import { HomeView } from './views/HomeView';
import { PublicSharedView } from './views/PublicSharedView';
import { VaultView } from './views/VaultView';

const AuthenticatedShell: React.FC = () => {
  const navigate = useNavigate();
  const [activeActorId, setActiveActorId] = useState<string>(ACTORS[0].id);
  const [hasUnsavedFormChanges, setHasUnsavedFormChanges] = useState(false);
  const [pendingNavTo, setPendingNavTo] = useState<string | null>(null);

  const activeActor = ACTORS.find((a) => a.id === activeActorId) || ACTORS[0];
  const vaultController = useVaultStorage(activeActor.name);

  useEffect(() => {
    document.documentElement.removeAttribute('data-theme');
    try {
      localStorage.removeItem('coparenta_theme_palette_v1');
    } catch {
      // Ignorar
    }
  }, []);

  const handleAttemptNavigate = (to: string) => {
    if (hasUnsavedFormChanges) {
      setPendingNavTo(to);
    } else {
      navigate(to);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface">
      <Navbar
        actors={ACTORS}
        activeActor={activeActor}
        onSelectActor={setActiveActorId}
        vaultUnlocked={vaultController.isUnlocked}
        onAttemptNavigate={handleAttemptNavigate}
      />

      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <HomeView
                activeActor={activeActor}
                vaultController={vaultController}
              />
            }
          />
          <Route
            path="/asistente"
            element={<AssistantView activeActor={activeActor} />}
          />
          <Route
            path="/crear-documento/:tipo"
            element={
              <DocumentBuilderView
                activeActor={activeActor}
                vaultController={vaultController}
                onDirtyChange={setHasUnsavedFormChanges}
              />
            }
          />
          <Route
            path="/boveda"
            element={
              <VaultView
                activeActor={activeActor}
                vaultController={vaultController}
              />
            }
          />
          <Route path="/vault" element={<Navigate to="/boveda" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <footer className="border-t border-brand-silver bg-brand-white py-4 text-center text-xs text-brand-steel">
        CoParenta by <strong className="text-brand-pine">CobraTEK</strong> · Cuentas claras
        forjan familias
      </footer>

      <ConfirmLeaveModal
        isOpen={Boolean(pendingNavTo)}
        onCancel={() => setPendingNavTo(null)}
        onConfirmLeave={() => {
          const target = pendingNavTo;
          setPendingNavTo(null);
          setHasUnsavedFormChanges(false);
          if (target) navigate(target);
        }}
      />
    </div>
  );
};

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/shared/:token" element={<PublicSharedView />} />
        <Route path="/*" element={<AuthenticatedShell />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
