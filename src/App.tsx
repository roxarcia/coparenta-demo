/**
 * CoParenta by CobraTEK — Enrutador Principal Multipágina (HashRouter)
 * Rutas:
 *  - `/`                         -> HomeView
 *  - `/asistente`                -> AssistantView (?modo=crear|consulta|analizar)
 *  - `/crear-documento/:tipo`    -> DocumentBuilderView (manutencion | permiso-viaje | distribucion-bienes)
 *  - `/boveda`                   -> VaultView
 *  - `/shared/:token`            -> PublicSharedView (sin inicio de sesión)
 */

import React, { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { useVaultStorage } from './controllers/useVaultStorage';
import { ACTORS } from './models/pilotData';
import { CONNECTION_MODE } from './services/supabaseClient';
import { AssistantView } from './views/AssistantView';
import { DocumentBuilderView } from './views/DocumentBuilderView';
import { HomeView } from './views/HomeView';
import { PublicSharedView } from './views/PublicSharedView';
import { VaultView } from './views/VaultView';

const AuthenticatedShell: React.FC = () => {
  const [activeActorId, setActiveActorId] = useState<string>(ACTORS[0].id);
  const activeActor = ACTORS.find((a) => a.id === activeActorId) || ACTORS[0];

  const vaultController = useVaultStorage(activeActor.name);

  return (
    <div className="flex min-h-screen flex-col bg-brand-white">
      <Navbar
        actors={ACTORS}
        activeActor={activeActor}
        onSelectActor={setActiveActorId}
        connectionMode={vaultController.dataSource || CONNECTION_MODE}
        vaultUnlocked={vaultController.isUnlocked}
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
        forjan familias · Custodia Cifrada AES-256 / TLS 1.3 · WCAG 2.1 AA
      </footer>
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
