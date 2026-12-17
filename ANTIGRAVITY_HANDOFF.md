# CoParenta by CobraTEK — Contexto Completo de Proyecto (Handoff para Antigravity)

Este documento resume la arquitectura, decisiones de producto, reglas estrictas, estado de Supabase, identidad visual y mapa completo de archivos de **CoParenta**, para que cualquier nueva instancia de Antigravity pueda continuar exactamente desde el estado actual sin romper requisitos ni repetir trabajo.

---

## 1. Reglas Estrictas del Proyecto (NO romper jamás)

1. **Identidad y Marca Blanca Absoluta:** Todo pertenece únicamente a **CoParenta by CobraTEK** (eslogan: *"Cuentas claras forjan familias"*). Nunca mencionar herramientas legales o bóvedas comerciales de terceros en UI, textos, rutas, comentarios o metadatos.
2. **Cero Emojis Unicode:** Está estrictamente prohibido usar emojis Unicode en cualquier archivo de `src/` o `index.html`. Usar exclusivamente iconos vectoriales de `lucide-react`.
3. **Interfaz Limpia de Jerga Técnica:**
   - **No mostrar la palabra "Supabase"** en la interfaz visible (ni insignias de conexión ni textos de Realtime). Supabase sigue funcionando por debajo, pero de forma invisible al usuario.
   - **No mostrar "Plataforma legal familiar" ni "Herramienta legal familiar"** en la interfaz visible.
4. **Selector de Perfiles Solo con Nombre:** En la barra superior y en el modal de firma, los perfiles deben mostrar **únicamente el nombre** (`Carlos Mendoza`, `Valeria Rivas`, `Dra. Elena Méndez`), sin etiquetas como *Progenitor Obligado*, *Deudor* o roles técnicos. Los permisos se siguen evaluando internamente desde `ActorProfile`.
5. **Modo Refactorización:** No recrear el proyecto con `create-vite` ni sobrescribir el archivo local `.env`.
6. **Sin API Externa de IA (decisión explícita del usuario):** El chatbot debe mantenerse 100% local/offline sin depender de tokens ni APIs externas, con lenguaje cercano y amable.
7. **Entorno Windows PowerShell:** En este equipo, `npm.ps1` / `npx.ps1` están bloqueados por `ExecutionPolicy`. Ejecutar siempre `npm.cmd` y `npx.cmd` (ej. `npm.cmd run build`, `npm.cmd run dev`).

---

## 2. Estado de Repositorio, Infraestructura y Base de Datos

- **Workspace local:** `c:\Users\roxan\Downloads\coparenta-demo`
- **GitHub:** `https://github.com/roxarcia/coparenta-demo` (rama `main`, último commit de código: `d87e5f7`).
  - `.env` está en `.gitignore` y **no** se sube a GitHub.
  - `.env.example` sí está en el repo para referencia del equipo.
- **Proyecto Supabase (ya creado y migrado):**
  - Nombre: `coparenta-demo` · Ref/ID: `ccynwgkfwfzdnzlmdnqq` · Región: `us-east-1` · Org: `Topicos de Programacion`.
  - Credenciales `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` ya escritas en `.env` local.
  - Esquema oficial en `supabase/migrations/001_init.sql` (ya aplicado en remoto y verificado):
    - `coparenta_vaults`: RLS activo + política pública demo; contiene las 2 bóvedas base (`CoParenta_Familia` y `CoParenta_Patrimonio`) y admite bóvedas personalizadas creadas por el usuario.
    - `coparenta_documents`: RLS activo + política pública demo; **inicia con 0 documentos precargados**. Campos: `id`, `vault`, `folder`, `file_name`, `file_type`, `file_size`, `version`, `status`, `template_type`, `form_data (JSONB)`, `html_content`, `signature_data`, `hash_sha256`, `created_at`.
    - `coparenta_shared_links`: RLS activo + política pública demo + incluida en `supabase_realtime`. Campos: `id`, `token`, `scope ('document' | 'vault')`, `vault_name`, `document_id`, `file_name`, `security_code`, `expires_at`, `is_active`, `created_at`.
- **Resiliencia automática:** `src/services/supabaseClient.ts` detecta si `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` existen. Si faltan (por ejemplo, cuando un compañero clona el repo sin `.env`), `vaultApiService.ts` cambia automáticamente a `localStorage` + `BroadcastChannel` sin bloquear la UI.

---

## 3. Identidad Visual CobraTEK (Alto Contraste Actual)

- **Logo y Favicon oficiales (imagen subida por el usuario, recortada con fondo transparente):**
  - `public/coparenta-logo.png` (508×508 PNG transparente: corazón rojo con silueta blanca de niño)
  - `public/favicon.png` (64×64 PNG enlazado en `index.html`)
- **Paleta y Contraste (`tailwind.config.js` + `src/index.css`):**
  - `brand-pine`: `#4F9975` (Banner unicolor en Navbar/Hero/Chat, botones principales, iconos destacados; hover oscuro `#3B7A5B`)
  - `brand-emerald`: `#6CB892` (Acentos activos)
  - `brand-mint`: `#8ACDAB` (Estados suaves)
  - Superficie general: `#F2F6F4` (fondo gris-menta suave para que las tarjetas `#FEFFFE` con `shadow-md` y bordes `#CBD5CF` destaquen con alto contraste)
  - Título del Hero: texto blanco con sombra `.hero-title-shadow` sobre banner sólido `#4F9975`.
- **Tipografía (`index.html` + `tailwind.config.js`):**
  - `font-title`: `'Helios Extended', 'Syne', 'Montserrat', sans-serif`
  - `font-body`: `'Cocomat Pro', 'Plus Jakarta Sans', 'DM Sans', sans-serif`
  - `font-signature`: `'Dancing Script', 'Brush Script MT', cursive`

---

## 4. Arquitectura MVC Desacoplada (Mapa de Archivos)

La lógica de negocio vive estrictamente en `models`, `services`, `controllers` y `utils` para que el equipo pueda rediseñar `views` y `components` libremente:

### Modelos (`src/models/`)
- `src/models/types.ts`: Interfaces `ActorProfile`, `UserRole`, `LegalTemplateType` (`'manutencion' | 'permiso-viaje' | 'distribucion-bienes'`), `LegalTemplate`, `VaultItem`, `DocumentItem`, `SharedLink`, `ShareScope`, `Collaborator`, `ActivityLogEntry`, `SignaturePayload`, `ChildSupportFormData`, `TravelAuthFormData`, `AssetDistributionFormData`, `AssistantMessage`.
- `src/models/pilotData.ts`: Los 3 perfiles (`ACTORS`), las 3 plantillas (`LEGAL_TEMPLATES`), bóvedas por defecto (`DEFAULT_VAULTS`), formularios 100% vacíos (`EMPTY_*_FORM`), colaboradores iniciales y banco de preguntas para *"Ayúdame a responder"* (`AI_HELPER_QUESTIONS_BY_TYPE`).

### Servicios y Utilidades (`src/services/` y `src/utils/`)
- `src/services/supabaseClient.ts`: Inicialización resiliente del cliente Supabase.
- `src/services/vaultApiService.ts`: Capa tipo REST con metadatos `TLS 1.3` y `AES-256 Zero-Knowledge` para CRUD de bóvedas, documentos, enlaces probatorios (por documento o bóveda completa) y suscripción Realtime (`postgres_changes` / `BroadcastChannel`). **No precarga documentos falsos** (arranca vacío).
- `src/utils/documentExport.ts`: Cálculos en vivo de Manutención Infantil y Distribución de Bienes (activos, pasivos, patrimonio neto común), generadores HTML con espacios subrayados `[____________]` cuando los campos están vacíos, hash `SHA-256` real (Web Crypto API), validación Protocolo CobraTEK (`^\d{4}-\d{2}_`), exportación `.pdf` real (`html2canvas` + `jsPDF`) y `.docx`.

### Controladores (`src/controllers/`)
- `useLegalAssistant.ts`: Motor conversacional local en tono cercano y humano (sin API externa). Detecta saludos (`"hola"`, `"buenos días"`, etc.) e invita amablemente a consultar o abrir un formulario; soporta adjuntar hasta 5 archivos, razonamiento progresivo, streaming simulado y tarjetas clicables hacia formularios. También gestiona el modal *"Ayúdame a responder"*.
- `useDocumentEditor.ts`: Estado de los 3 constructores de documentos (campos 100% vacíos al iniciar o precargados vía `?docId=` al editar), toggle de vista previa, editor enriquecido (`contentEditable`), firma adjunta y exportación PDF/DOCX.
- `useSignature.ts`: Modal de firma electrónica (dibujo en `react-signature-canvas` o escritura manuscrita renderizada a PNG en canvas) + marca UTC + hash `SHA-256`. Reutilizado en Constructor, Home y Bóveda.
- `useVaultStorage.ts`: Estado de bóvedas dinámicas, documentos, desbloqueo Zero-Knowledge (`CobraTek2026*` + cualquier MFA de 6 dígitos), Autolock de 30 min, creación de nuevas bóvedas, subida de archivos, firma directa de borradores existentes, renombrado `AAAA-MM_...`, colaboradores (`Viewer`/`Editor`) y descarga CSV de `Activity Log`.
- `useShareLinks.ts`: Generación, copia y revocación (`is_active = false`) de enlaces `/#/shared/:token` con código de 6 caracteres (para documento individual o bóveda completa), más hook `usePublicSharedVerification(token)`.

### Componentes (`src/components/`)
- `Navbar.tsx`: Banner superior unicolor `#4F9975` minimalista (sin barra central de pestañas): logo en pill blanco + botón `← Inicio` solo en subpáginas + selector de perfil solo con el nombre. Intercepta navegación cuando hay cambios sin guardar en un cuestionario.
- `ConfirmLeaveModal.tsx`: Modal *"¿Seguro que deseas salir?"* al intentar abandonar un cuestionario con avances sin guardar.
- `SendEmailModal.tsx`: Modal para enviar documentos o enlaces probatorios por correo (validación de email, chips rápidos de perfiles, comprobante con ID, registro `EMAIL_SENT` en `Activity Log` y enlace `mailto:` para abrir en la app de correo del dispositivo).
- `SaveToVaultModal.tsx`: Modal al guardar un documento que permite elegir una bóveda/carpeta existente o crear una nueva bóveda en ese mismo instante.
- `SignatureModal.tsx`: Modal de firma electrónica (solo nombres en el selector de firmante).
- `AiFieldHelperModal.tsx`: Modal de *"Ayúdame a responder"* con icono `Sparkles` (sin emojis).
- `DocumentViewerModal.tsx`: Visor modal de documentos con descarga `.pdf`.
- `ShareDocumentModal.tsx`: Modal con pestañas de Colaboradores internos y Enlace Probatorio (soporta documento o bóveda completa + botón **Enviar correo** en cada enlace activo).

### Vistas y Rutas (`HashRouter` en `src/App.tsx`)
- `/#/` — `src/views/HomeView.tsx`: Banner Hero unicolor `#4F9975` con logo, título **CoParenta** con sombra, eslogan y saludo dinámico; 3 tarjetas principales elevadas (**Crear Documento** con menú desplegable en hover/clic hacia `manutencion`, `permiso-viaje` y `distribucion-bienes`; **Hacer Consulta Legal**; **Mis Documentos** con contador y acceso a `/boveda` — *Analizar Documento* fue eliminado por petición del usuario); debajo, lista dinámica **Mis Documentos Recientes** (inicia vacía y ofrece *Firmar ahora*, *Enviar correo*, *Compartir*, *Editar* y *Ver en Bóveda*).
- `/#/asistente` — `src/views/AssistantView.tsx`: Banner unicolor `#4F9975` y chat enfocado únicamente en consultas legales (se eliminaron las pestañas de modos extra de la cabecera). Permite adjuntar hasta 5 archivos y muestra tarjetas directas a formularios dentro de las respuestas.
- `/#/crear-documento/:tipo` — `src/views/DocumentBuilderView.tsx`: Soporta `manutencion`, `permiso-viaje` y `distribucion-bienes`. Inputs 100% vacíos, toggle de vista previa con pequeñas flechas (`ChevronsRight`/`ChevronsLeft`), validaciones de fechas/porcentajes/campos vacíos, guardia de salida (`ConfirmLeaveModal` + `beforeunload`), *"Ayúdame a responder"*, editor avanzado, `.pdf`/`.docx`, firma electrónica, **Enviar correo** y **Guardar en Bóveda**.
- `/#/boveda` — `src/views/VaultView.tsx`: Desbloqueo Zero-Knowledge (`CobraTek2026*` + MFA 6 dígitos), `+ Crear Nueva Bóveda`, subida, renombrado `AAAA-MM_...`, visor PDF, firma interna de borradores, envío por correo, Activity Log CSV y compartición de documento individual o bóveda completa.
- `/#/shared/:token` — `src/views/PublicSharedView.tsx`: Portal público sin inicio de sesión; pide el código de 6 caracteres, muestra el documento o todos los documentos de la bóveda con descarga PDF y bloquea la vista en vivo al revocar el enlace.

---

## 5. Comandos Útiles y Verificación

- **Servidor local:** `npm.cmd run dev` (puerto por defecto `http://localhost:5173/`).
- **Compilación y chequeo de tipos:** `npm.cmd run build` (`tsc --noEmit && vite build`).
- **Credenciales de demostración de Bóveda:** Clave Maestra `CobraTek2026*`, código MFA: cualquier secuencia numérica de 6 dígitos (ej. `482910`).
- **Guía para compañeros en PDF:** `CoParenta_Guia_Tecnica_y_Ejecucion.pdf` (nota: fue generado en el commit `74ad9f5` antes de los ajustes finales de alto contraste/logo/email de `42ee56d` y `d87e5f7`; si el usuario pide actualizar el PDF para su compañero, regenerarlo desde los cambios actuales).

---

## 6. Historial de Commits Relevantes (`main`)

1. `ec7b126` — Implementación inicial MVC de CoParenta con Supabase y Bóveda.
2. `74ad9f5` — Refactorización con identidad CobraTEK, navegación multipágina `HashRouter`, 3 constructores vacíos, bóvedas personalizadas, compartición de bóveda completa y guía PDF.
3. `42ee56d` — Logo personalizado y favicon, Home limpio sin menciones a Supabase, selector de perfiles solo por nombre, chat IA cercano sin API externa, toggle con flechas, validaciones, confirmación al salir y modal de envío de correo.
4. `d87e5f7` — Rediseño de alto contraste con banner unicolor `#4F9975`, título **CoParenta** con sombra, Navbar simplificado sin barra central, reemplazo de *Analizar Documento* por *Mis Documentos* y chatbot enfocado sin pestañas extra.
5. `436af3c` — Eliminación de textos de demo/autocompletar en el desbloqueo de la Bóveda (mantiene internamente `CobraTek2026*` + cualquier MFA de 6 dígitos) y estabilización del Chat IA con contenedor de altura fija y scroll interno suave.
6. `f785f58` — Eliminación del selector de paletas y ampliación del layout (`max-w-7xl` / `max-w-5xl`).
7. `756650f` — Escala tipográfica web estándar (`16px`), verde pino más saturado (`#2E935D` / `#227348` / `#46B97A`) con degradado y destello luminoso (`.brand-banner-gradient`) unificado en Home, Asistente, Constructor, Bóveda y Portal Público; Navbar sin texto redundante en Home y selector de perfil reducido únicamente a icono de perfil con menú desplegable.
8. `a7d9426` — Tipografía ampliada exclusivamente en los banners; bloqueo de cambio de plantilla dentro de `DocumentBuilderView`; cuestionarios guiados paso a paso (3 pasos) para las 3 plantillas sin placeholders "Ej."; `CurrencyInput` con 2 decimales y selector opcional de moneda sin asumir dólares; carga integrada de comprobantes de ingresos/gastos en Manutención Infantil + 4 PDFs dummies en `dummy-comprobantes/`; edición avanzada, descargas, correo, firma y guardado bloqueados hasta finalizar el cuestionario; enlaces compartidos con nivel de permiso `viewer` (Solo lectura) o `editor` (Edición y firma en tiempo real).
9. `2ee8f5a` — Correcciones post-auditoría QA (copia síncrona de `FileList`, contraste WCAG 2.1 AA con 0 violaciones en `@axe-core/playwright`, corrección overflow móvil `390px`, `CurrencyInput` sin sobreescritura en foco, compresión JPEG de PDF ~176 KB, borrado seguro en Bóveda, `canRevokeLinks`, persistencia local de `collaborators` y `activityLog`) + panel vertical redimensionable en `DocumentBuilderView`.
10. `4e8db81` — Enriquecimiento del chatbot IA local (viaje a Colombia / Ley 1098 / Migración Colombia, nuevo matrimonio y separación de bienes, adendas posteriores), 3 nuevos PDFs dummies en `dummy-comprobantes/` y `Guion_Defensa_CoParenta_4_Oradores.pdf`.
11. Última actualización — Barra de progreso minimalista sin sobre-explicaciones en `DocumentBuilderView`; reorganización de las 3 plantillas en 5 secciones limpias y separadas (Primer progenitor/Parte A con Documento de identidad, Segundo progenitor/Parte B con Documento de identidad, Menor/Jurisdicción, Cálculo/Itinerario y Condiciones); bloqueo automático (`disabled`) de `Continuar`/`Finalizar documento` hasta completar y validar los campos de la sección; validación inline en tiempo real (`src/utils/fieldValidation.ts` + `CurrencyInput.tsx`) con borde rojo y explicación en rojo debajo de campos numéricos, monetarios, fechas y teléfonos cuando contienen caracteres inválidos o fuera de rango; actualización de `Guion_Defensa_CoParenta_4_Oradores.pdf` con los nuevos campos y demostraciones de error.

---

## 7. Posibles Siguientes Pasos (si el usuario los solicita)

- Persistir el desbloqueo de la Bóveda en `sessionStorage` para el propietario (el usuario preguntó por qué debía ingresar clave/código siendo el propietario; aún no pidió cambiarlo explícitamente).
- Conectar `SendEmailModal` a un envío SMTP/Resend real mediante una Supabase Edge Function si desean entrega automática sin usar `mailto:`.
- Regenerar `CoParenta_Guia_Tecnica_y_Ejecucion.pdf` para reflejar los cambios visuales finales (logo de corazón, banner unicolor, tarjeta *Mis Documentos* y envío de correo).
