/**
 * CoParenta (CobraTEK) — Enrutador Principal (HashRouter)
 * Usa HashRouter para compatibilidad total en Vercel/Netlify sin errores 404.
 * Incluye la ruta pública de verificación externa `/#/shared/:token`.
 */

import React, { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { useVaultStorage } from './controllers/useVaultStorage';
import { ACTORS } from './models/pilotData';
import { CONNECTION_MODE } from './services/supabaseClient';
import { EncryptedVaultView } from './views/EncryptedVaultView';
import { LegalWorkspaceView } from './views/LegalWorkspaceView';
import { PublicSharedView } from './views/PublicSharedView';

const AuthenticatedShell: React.FC = () => {
  const [activeActorId, setActiveActorId] = useState<string>(ACTORS[0].id);
  const activeActor = ACTORS.find((a) => a.id === activeActorId) || ACTORS[0];

  const vaultController = useVaultStorage(activeActor.name);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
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
              <LegalWorkspaceView
                activeActor={activeActor}
                onSaveToVault={vaultController.saveSignedDocumentToVault}
              />
            }
          />
          <Route
            path="/vault"
            element={
              <EncryptedVaultView
                activeActor={activeActor}
                vaultController={vaultController}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        CoParenta · Desarrollado por <strong>CobraTEK</strong> · Custodia Documental Cifrada
        AES-256 / TLS 1.3 · Accesibilidad WCAG 2.1 AA
      </footer>
    </div>
  );
};

export function App() {
  return (
    <HashRouter>
      <Routes>
        {/* Ruta pública sin inicio de sesión para terceros / autoridades */}
        <Route path="/shared/:token" element={<PublicSharedView />} />
        {/* Aplicación principal */}
        <Route path="/*" element={<AuthenticatedShell />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
