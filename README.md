# CoParenta (CobraTEK)

Plataforma integral de gestión legal familiar y custodia documental cifrada conectada a **Supabase** (PostgreSQL + Realtime), con modo resiliente automático en `localStorage` cuando no hay variables de entorno configuradas.

## Stack Tecnológico
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS
- **Enrutamiento:** `react-router-dom` (`HashRouter` para compatibilidad sin errores 404 en Vercel / Netlify)
- **Backend / Realtime:** `@supabase/supabase-js`
- **Documentos y Firma:** `react-signature-canvas`, `jspdf`, `html2canvas`, `lucide-react`

## Arquitectura MVC (Edición libre de interfaces)
- `src/models/`: Interfaces TypeScript (`DocumentItem`, `SharedLink`, `UserRole`, `LegalTemplate`) y datos del caso piloto.
- `src/services/`: Cliente resiliente de Supabase (`supabaseClient.ts`) y API interna de bóveda cifrada (`vaultApiService.ts`).
- `src/controllers/`: Custom Hooks con toda la lógica de negocio (`useLegalAssistant`, `useDocumentEditor`, `useSignature`, `useVaultStorage`, `useShareLinks`).
- `src/views/` y `src/components/`: Capa visual desacoplada, semántica (WCAG 2.1 AA) y lista para rediseño con Tailwind CSS.
- `supabase/migrations/001_init.sql`: Esquema SQL de `coparenta_documents`, `coparenta_shared_links`, políticas RLS y publicación `supabase_realtime`.

## Ejecución Local
1. Instala dependencias:
   ```bash
   npm install
   ```
2. Copia `.env.example` a `.env` y completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (si las dejas vacías, la aplicación opera automáticamente con `localStorage`):
   ```bash
   cp .env.example .env
   ```
3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

## Credenciales de Demostración (Bóveda Zero-Knowledge)
- **Clave Maestra de Bóveda:** `CobraTek2026*`
- **Código MFA:** cualquier secuencia numérica de 6 dígitos (ej. `482910`)
