# CoParenta by CobraTEK

**Cuentas claras forjan familias** — Plataforma integral de gestión legal familiar y custodia documental cifrada conectada a **Supabase** (PostgreSQL + Realtime), con modo resiliente automático en `localStorage` cuando no existen variables de entorno configuradas.

## Identidad Visual CobraTEK
- **Paleta:** `brand-emerald` (`#6CB892`), `brand-pine` (`#4F9975`), `brand-mint` (`#8ACDAB`), `brand-steel` (`#969696`), `brand-silver` (`#DCDCDC`), `brand-white` (`#FEFFFE`).
- **Tipografía:** `font-title` (`Helios Extended`, `Syne`, `Montserrat`) y `font-body` (`Cocomat Pro`, `Plus Jakarta Sans`, `DM Sans`).
- **Iconografía:** 100% iconos vectoriales `lucide-react` (cero emojis Unicode) y marca blanca estricta **CoParenta by CobraTEK**.

## Rutas Multipágina (`HashRouter`)
- `/`: **Inicio (`HomeView`)** — Hero centrado, accesos rápidos, 3 tarjetas principales (menú desplegable en hover/clic para *Manutención Infantil*, *Permiso de Viaje* y *Distribución de Bienes*) y apartado dinámico **Mis Documentos** (inicia vacío con 0 documentos precargados).
- `/asistente`: **Asistente IA (`AssistantView`)** — Modos `Crear Documento`, `Hacer Consulta Legal` y `Analizar Documento` con prompt libre, carga de hasta 5 archivos, razonamiento progresivo y tarjetas interactivas.
- `/crear-documento/:tipo`: **Constructor (`DocumentBuilderView`)** — Soporta `manutencion`, `permiso-viaje` y `distribucion-bienes` con campos 100% vacíos al iniciar, espacios subrayados `[____________]` en vista previa, Toggle lateral, asistente **Ayúdame a responder**, editor avanzado, descarga `.pdf` real, firma electrónica SHA-256 y modal **Guardar en Bóveda** (existente o nueva).
- `/boveda`: **Bóveda Cifrada (`VaultView`)** — Desbloqueo Zero-Knowledge (`CobraTek2026*` + MFA 6 dígitos), creación de nuevas bóvedas, firma interna de borradores, validación Protocolo CobraTEK (`AAAA-MM_...`), Activity Log y compartición de documento individual o bóveda completa.
- `/shared/:token`: **Portal Público (`PublicSharedView`)** — Acceso sin sesión con código de seguridad de 6 caracteres y revocación en tiempo real vía Supabase Realtime.

## Arquitectura MVC Desacoplada (Edición Libre de UI)
- `src/models/`: Contratos TypeScript y plantillas legales (`types.ts`, `pilotData.ts`).
- `src/services/`: Cliente resiliente de Supabase (`supabaseClient.ts`) y API REST de bóveda (`vaultApiService.ts`).
- `src/controllers/`: Custom Hooks con toda la lógica (`useLegalAssistant`, `useDocumentEditor`, `useSignature`, `useVaultStorage`, `useShareLinks`).
- `src/views/` y `src/components/`: Capa visual desacoplada con Tailwind CSS y accesibilidad WCAG 2.1 AA.
- `supabase/migrations/001_init.sql`: Esquema de `coparenta_vaults`, `coparenta_documents` y `coparenta_shared_links` con RLS y publicación `supabase_realtime`.

## Cómo Correr el Proyecto Localmente
```bash
git clone https://github.com/roxarcia/coparenta-demo.git
cd coparenta-demo
npm install
npm run dev
```
*(En Windows PowerShell, si el sistema bloquea `npm.ps1`, ejecuta `npm.cmd install` y `npm.cmd run dev`, o habilita scripts una vez con `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.)*

### Conexión a Supabase vs Modo Resiliente Local
- Sin archivo `.env`: la aplicación funciona al instante en **Modo Resiliente Local** (`localStorage` + `BroadcastChannel`).
- Con Supabase: copia `.env.example` a `.env` y completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

### Credenciales de Demostración (Bóveda Zero-Knowledge)
- **Clave Maestra:** `CobraTek2026*`
- **Código MFA:** cualquier secuencia numérica de 6 dígitos (ejemplo: `482910`)
