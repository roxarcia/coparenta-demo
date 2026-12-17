import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');
const RESULTS_PATH = path.join(__dirname, 'results.json');
const REPORT_HTML_PATH = path.join(__dirname, 'report.html');
const REPORT_PDF_PATH = path.join(__dirname, 'Informe_QA_y_Evaluacion_CoParenta.pdf');

const data = JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf8'));

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function imgToDataUri(filePath) {
  if (!fs.existsSync(filePath)) return '';
  const buf = fs.readFileSync(filePath);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

const logoDataUri = imgToDataUri(path.join(ROOT_DIR, 'public', 'coparenta-logo.png'));

const CAPTION_MAP = {
  'cp-01-initial-load.png': 'Carga inicial de CoParenta en / con respuesta HTTP 200 y 0 errores de consola o red.',
  'cp-02-whitelabel.png': 'Verificación de marca blanca: 0 referencias a marcas de terceros en DOM y metadatos.',
  'cp-03-no-emojis.png': 'Escaneo Unicode de UI visible: 0 emojis detectados; uso exclusivo de iconos vectoriales.',
  'cp-04-brand-style.png': 'Auditoría de identidad CobraTek: paleta verde saturado (#2E935D) vs especificación original (#4F9975), fuentes Syne/Plus Jakarta Sans.',
  'cp-05-home-hero.png': 'Encabezado Hero en Home con título CoParenta, eslogan y saludo dinámico.',
  'cp-06a-role-menu.png': 'Menú desplegable de perfiles en cabecera (Carlos Mendoza, Valeria Rivas, Dra. Elena Méndez).',
  'cp-06b-elena-readonly.png': 'Aviso de modo solo lectura activo al navegar con el perfil Dra. Elena Méndez.',
  'cp-07-empty-docs.png': 'Apartado Mis Documentos Recientes en estado inicial vacío (0 registros; sin botones internos de CTA).',
  'cp-08a-create-doc-hover.png': 'Despliegue correcto en hover de la tarjeta Crear Documento mostrando las 3 plantillas.',
  'cp-08b-click-toggle-conflict.png': 'Defecto de interacción en CP-08: onMouseEnter abre el menú y onClick en Elegir lo vuelve a cerrar inmediatamente.',
  'cp-09-nav-cards.png': 'Navegación funcional hacia Bóveda desde tarjeta Mis Documentos (Analizar Documento y barra rápida no presentes).',
  'cp-10-assistant-modes.png': 'Vista /asistente sin pestañas de cambio de modo (opera únicamente en modo Consulta Legal).',
  'cp-11-empty-prompt.png': 'Caso negativo CP-11: botón Enviar deshabilitado ante prompt compuesto solo por espacios.',
  'cp-12-attachments-bug.png': 'Fallo real en CP-12: tras seleccionar 5 archivos, el contador permanece en 0/5 por vaciado síncrono de FileList (e.target.value = "").',
  'cp-13-attachment-limit.png': 'Fallo derivado en CP-13: al subir 6 archivos no dispara alerta de límite máximo por el mismo bug de FileList.',
  'cp-14a-reasoning.png': 'Animación de razonamiento progresivo del Asistente IA durante el procesamiento de consulta.',
  'cp-14b-response.png': 'Respuesta progresiva sobre manutención infantil con tarjeta interactiva hacia /crear-documento/manutencion.',
  'cp-15-multiturn.png': 'Conversación multiturno estable conservando el historial previo y mostrando tarjeta de Permiso de Viaje.',
  'cp-16-empty-builders.png': 'Constructor de documentos con campos 100% vacíos y marcadores subrayados [____________] en vista previa.',
  'cp-17a-preview-hidden.png': 'Toggle de vista previa desactivado: panel derecho oculto y cuestionario centrado.',
  'cp-17b-preview-shown.png': 'Toggle de vista previa reactivado: restauración de la vista dividida cuestionario + documento.',
  'cp-18a-manutencion-empty.png': 'Validación negativa Paso 1 de Manutención: alerta bloqueando avance con campos obligatorios vacíos.',
  'cp-18b-currency-proof-validation.png': 'Validación Paso 2 de Manutención: saneamiento de "-3200abc" a "3,200.00" y bloqueo sin comprobantes adjuntos.',
  'cp-18c-travel-date-validation.png': 'Validación negativa en Permiso de Viaje: bloqueo cuando fecha de regreso es anterior a fecha de salida.',
  'cp-18d-assets-pct-validation.png': 'Validación negativa en Distribución de Bienes: rechazo de porcentaje 150% fuera del rango 0-100%.',
  'cp-19a-manutencion-calc-bug.png': 'Manutención Infantil en vivo: cálculo exacto (5,300.00 / 1,430.00 / 567.00 USD), 4 PDFs adjuntos y avance exitoso al Paso 3.',
  'cp-19b-assets-calc.png': 'Distribución de Bienes: hallazgo en CurrencyInput al sobrescribir 100,000.00 (handleFocus restauró valor previo); cálculo neto exacto sobre ese monto.',
  'cp-20a-helper-modal.png': 'Modal "Ayúdame a responder" con preguntas guiadas y sugerencias seleccionables.',
  'cp-20b-helper-applied.png': 'Cláusula redactada e insertada automáticamente en el textarea y en la vista previa tras confirmar.',
  'cp-21-advanced-editor.png': 'Persistencia de edición manual realizada mediante el Editor Avanzado tras finalizar el cuestionario.',
  'cp-22-pdf-download.png': 'Descarga validada de archivo PDF real (cabecera %PDF-, tamaño 11.8 MB).',
  'cp-23a-confirm-leave-modal.png': 'Modal ConfirmLeaveModal interceptando salida del cuestionario con cambios sin guardar.',
  'cp-23b-after-reload.png': 'Estado tras aceptar diálogo nativo beforeunload en recarga F5 (datos no guardados descartados).',
  'cp-24a-sig-empty-error.png': 'Caso negativo en Firma Electrónica: rechazo al intentar confirmar con lienzo vacío.',
  'cp-24b-sig-stamped.png': 'Firma manuscrita trazada en canvas y estampada con fecha UTC y huella criptográfica SHA-256.',
  'cp-25a-vault-modal-negative.png': 'Validaciones negativas en SaveToVaultModal: nombre corto (<3 chars) y bóveda duplicada.',
  'cp-25b-save-new-vault.png': 'Recibo de sincronización tras crear QA_TEST_Boveda desde el modal y guardar documento firmado.',
  'cp-25c-save-existing.png': 'Recibo de guardado de Permiso de Viaje borrador en CoParenta_Familia/Ordinarios.',
  'cp-26-home-populated.png': 'Home con Mis Documentos Recientes poblado dinámicamente (Firmado y Borrador con sus bóvedas).',
  'cp-27a-home-sign.png': 'Firma directa desde Home (botón Firmar ahora) cambiando estado del borrador a Firmado.',
  'cp-27b-home-share.png': 'Modal de compartición invocado directamente desde una fila en Mis Documentos del Home.',
  'cp-27c-home-to-vault.png': 'Redirección directa a /boveda mediante el botón Ver en Bóveda desde Home.',
  'cp-28a-wrong-masterkey.png': 'Caso negativo de bóveda: rechazo por Clave Maestra incorrecta.',
  'cp-28b-invalid-mfa.png': 'Caso negativo de bóveda: filtrado de letras y rechazo por código MFA incompleto (<6 dígitos).',
  'cp-29-vault-unlocked.png': 'Bóveda desbloqueada con insignias AES-256/TLS 1.3, Autolock 30 min y descarga de Activity Log CSV.',
  'cp-30a-rename-invalid.png': 'Validación negativa de renombrado: alerta al incumplir prefijo cronológico AAAA-MM_.',
  'cp-30b-vault-ops.png': 'Operaciones exitosas en Bóveda: nueva bóveda QA_TEST_Boveda_2, archivo subido y renombrado conforme al protocolo.',
  'cp-31a-pdf-viewer.png': 'Visor interno DocumentViewerModal mostrando documento descifrado y huella SHA-256.',
  'cp-31b-vault-sign.png': 'Firma electrónica directa de documento pendiente dentro de la Bóveda Cifrada.',
  'cp-32-vault-relocked.png': 'Bloqueo manual inmediato restaurando la pantalla de autenticación Zero-Knowledge.',
  'cp-33a-collaborators.png': 'Pestaña Colaboradores internos con invitados Viewer y Editor registrados en sesión.',
  'cp-33b-elena-vault-perms.png': 'Restricción de permisos en Bóveda bajo perfil Dra. Elena Méndez (subir deshabilitado; crear/renombrar ocultos).',
  'cp-34a-links-generated.png': 'Generación de enlace probatorio con nivel de permiso Editor, fecha de expiración y código de 6 caracteres.',
  'cp-34b-wrong-code.png': 'Portal público /shared/:token en contexto incógnito rechazando código de seguridad incorrecto.',
  'cp-34c-doc-link-unlocked.png': 'Documento desbloqueado en contexto incógnito con Modo Edición (Editor) y descarga PDF validada.',
  'cp-34d-realtime-revoked.png': 'Revocación en vivo vía Supabase Realtime sin recargar (bloqueo automático en 341 ms).',
  'cp-34e-vault-link-unlocked.png': 'Bóveda completa compartida verificada en contexto incógnito en Modo Solo Lectura (Viewer).',
  'cp-34f-invalid-token.png': 'Respuesta de acceso denegado ante token inexistente (/shared/token-invalido-000).',
  'cp-35a-desktop-home.png': 'Prueba de responsividad Desktop (1440x900): Home sin desbordamiento horizontal.',
  'cp-35b-mobile-home.png': 'Hallazgo visual en Móvil (390x844): el título Hero "CoParenta" desborda horizontalmente 42 px (432/390px).',
  'cp-35c-mobile-builder.png': 'Constructor de documentos en Móvil (390x844): 0 desbordamiento horizontal.',
  'cp-35d-mobile-vault.png': 'Bóveda Cifrada en Móvil (390x844): diseño apilado legible con 0 desbordamiento horizontal.',
  'cp-36-a11y-focus.png': 'Auditoría WCAG 2.1 AA con @axe-core/playwright y verificación de foco por teclado (Tab).',
};

function statusBadge(status) {
  if (status === 'APROBADO') return '<span class="badge badge-pass">APROBADO</span>';
  if (status === 'PARCIAL') return '<span class="badge badge-partial">PARCIAL</span>';
  return '<span class="badge badge-fail">FALLIDO</span>';
}

function severityBadge(sev) {
  if (!sev) return '<span class="sev sev-none">Sin hallazgo</span>';
  if (sev === 'Alta') return '<span class="sev sev-high">Alta</span>';
  if (sev === 'Media') return '<span class="sev sev-med">Media</span>';
  return '<span class="sev sev-low">Baja</span>';
}

function gradeBadge(grade) {
  if (grade === 'Cumple') return '<span class="badge badge-pass">Cumple</span>';
  if (grade === 'Cumple parcialmente') return '<span class="badge badge-partial">Cumple parcialmente</span>';
  return '<span class="badge badge-fail">No cumple</span>';
}

// Group test results by section
const sectionsMap = new Map();
for (const r of data.results) {
  if (!sectionsMap.has(r.section)) sectionsMap.set(r.section, []);
  sectionsMap.get(r.section).push(r);
}

const passPct = ((data.counts.aprobado / data.counts.total) * 100).toFixed(1);
const partialPct = ((data.counts.parcial / data.counts.total) * 100).toFixed(1);
const failPct = ((data.counts.fallido / data.counts.total) * 100).toFixed(1);

const highFindingsCount = data.results.filter((r) => r.severity === 'Alta').length;
const medFindingsCount = data.results.filter((r) => r.severity === 'Media').length;
const lowFindingsCount = data.results.filter((r) => r.severity === 'Baja').length;

// Render detailed test case cards
let casesHtml = '';
for (const [sectionTitle, cases] of sectionsMap.entries()) {
  casesHtml += `<h3 class="section-subtitle">${esc(sectionTitle)}</h3>`;
  for (const c of cases) {
    const borderClass =
      c.status === 'FALLIDO' ? 'case-fail' : c.status === 'PARCIAL' ? 'case-partial' : 'case-pass';

    let logsHtml = '';
    const errCount = c.logs.consoleErrors.length + c.logs.pageErrors.length + c.logs.failedRequests.length;
    if (errCount > 0 || c.logs.consoleWarnings.length > 0) {
      const lines = [
        ...c.logs.consoleErrors.map((e) => `[CONSOLE.ERROR] (${e.ctx}) ${e.text}`),
        ...c.logs.pageErrors.map((e) => `[PAGEERROR] (${e.ctx}) ${e.text}`),
        ...c.logs.failedRequests.map((e) => `[HTTP ${e.status}] (${e.ctx}) ${e.url}`),
        ...c.logs.consoleWarnings.map((e) => `[CONSOLE.WARN] (${e.ctx}) ${e.text}`),
      ];
      logsHtml = `
        <div class="log-box">
          <div class="log-title">Telemetría de Consola y Red capturada en ${esc(c.id)}</div>
          <pre>${esc(lines.join('\n'))}</pre>
        </div>
      `;
    }

    let shotsHtml = '';
    if (c.screenshots && c.screenshots.length > 0) {
      const gridClass = c.screenshots.length === 1 ? 'shots-single' : 'shots-grid';
      shotsHtml = `<div class="${gridClass}">`;
      for (const s of c.screenshots) {
        const uri = imgToDataUri(path.join(SCREENSHOTS_DIR, s));
        if (!uri) continue;
        const caption = CAPTION_MAP[s] || `Evidencia visual ${s} (${c.id})`;
        shotsHtml += `
          <figure class="shot-card">
            <img src="${uri}" alt="${esc(caption)}" />
            <figcaption><strong>Fig. ${esc(s)}:</strong> ${esc(caption)}</figcaption>
          </figure>
        `;
      }
      shotsHtml += '</div>';
    }

    casesHtml += `
      <article class="case-card ${borderClass}">
        <div class="case-header">
          <div>
            <span class="case-id">${esc(c.id)}</span>
            <span class="case-title">${esc(c.title)}</span>
          </div>
          <div class="case-badges">
            ${statusBadge(c.status)}
            ${c.severity ? severityBadge(c.severity) : ''}
          </div>
        </div>
        <div class="case-body">
          <p><strong>Pasos ejecutados:</strong> ${esc(c.steps)}</p>
          <p><strong>Resultado esperado:</strong> ${esc(c.expected)}</p>
          <p><strong>Resultado obtenido:</strong> ${esc(c.actual)}</p>
          ${logsHtml}
          ${shotsHtml}
        </div>
      </article>
    `;
  }
}

// Summary table of all 36 cases
const summaryTableRows = data.results
  .map(
    (c) => `
    <tr>
      <td class="mono bold">${esc(c.id)}</td>
      <td>${esc(c.title)}</td>
      <td class="center">${statusBadge(c.status)}</td>
      <td class="center">${severityBadge(c.severity)}</td>
      <td class="center">${c.screenshots.length}</td>
    </tr>
  `
  )
  .join('');

const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Informe QA y Evaluación de Diseño de Interfaces — CoParenta by CobraTek</title>
  <style>
    @page {
      size: A4;
      margin: 18mm 14mm 18mm 14mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: "Segoe UI", "Plus Jakarta Sans", Arial, sans-serif;
      font-size: 9.5pt;
      line-height: 1.48;
      color: #1f2933;
      background: #FEFFFE;
    }
    /* Paleta oficial CobraTek: #4F9975, #6CB892, #8ACDAB, #969696, #DCDCDC, #FEFFFE */
    .cover {
      min-height: 248mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border: 1.5px solid #DCDCDC;
      border-top: 10px solid #4F9975;
      border-radius: 10px;
      padding: 26mm 18mm 18mm 18mm;
      background: #FEFFFE;
      page-break-after: always;
    }
    .cover-brand {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 18px;
    }
    .cover-logo {
      width: 64px;
      height: 64px;
      border: 1px solid #DCDCDC;
      border-radius: 14px;
      padding: 8px;
      background: #FEFFFE;
      object-fit: contain;
    }
    .cover-eyebrow {
      font-size: 9pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.14em;
      color: #4F9975;
    }
    .cover-title {
      font-size: 25pt;
      font-weight: 800;
      color: #1f2933;
      line-height: 1.15;
      margin: 8px 0 10px 0;
    }
    .cover-subtitle {
      font-size: 12pt;
      color: #52606d;
      margin: 0 0 22px 0;
    }
    .cover-accent-bar {
      height: 5px;
      width: 96px;
      background: linear-gradient(90deg, #4F9975 0%, #6CB892 60%, #8ACDAB 100%);
      border-radius: 99px;
      margin-bottom: 24px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-top: 10px;
    }
    .meta-box {
      border: 1px solid #DCDCDC;
      border-left: 4px solid #6CB892;
      border-radius: 8px;
      padding: 10px 12px;
      background: #fafcfb;
    }
    .meta-label {
      font-size: 7.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #969696;
    }
    .meta-val {
      font-size: 9.5pt;
      font-weight: 700;
      color: #1f2933;
      margin-top: 2px;
    }
    .cover-footer {
      border-top: 1px solid #DCDCDC;
      padding-top: 12px;
      font-size: 8.5pt;
      color: #969696;
      display: flex;
      justify-content: space-between;
    }

    h1.chapter {
      font-size: 15pt;
      font-weight: 800;
      color: #4F9975;
      border-bottom: 2px solid #6CB892;
      padding-bottom: 5px;
      margin: 0 0 12px 0;
      page-break-after: avoid;
    }
    h2.subchapter {
      font-size: 11.5pt;
      font-weight: 700;
      color: #1f2933;
      border-left: 4px solid #4F9975;
      padding-left: 8px;
      margin: 16px 0 8px 0;
      page-break-after: avoid;
    }
    h3.section-subtitle {
      font-size: 10.5pt;
      font-weight: 700;
      color: #4F9975;
      background: #f2f8f5;
      border: 1px solid #DCDCDC;
      border-left: 4px solid #4F9975;
      border-radius: 6px;
      padding: 6px 10px;
      margin: 14px 0 10px 0;
      page-break-after: avoid;
    }
    .page-break { page-break-before: always; }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin: 12px 0 16px 0;
    }
    .kpi-card {
      border: 1px solid #DCDCDC;
      border-radius: 8px;
      padding: 10px 12px;
      background: #FEFFFE;
      text-align: center;
      break-inside: avoid;
    }
    .kpi-num {
      font-size: 18pt;
      font-weight: 800;
      color: #4F9975;
    }
    .kpi-num.warn { color: #b45309; }
    .kpi-num.danger { color: #be123c; }
    .kpi-label {
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      color: #969696;
      margin-top: 2px;
    }
    .kpi-sub { font-size: 8pt; color: #52606d; }

    .callout {
      border: 1px solid #DCDCDC;
      border-left: 4px solid #4F9975;
      border-radius: 8px;
      background: #f6fbf8;
      padding: 10px 12px;
      margin: 10px 0 14px 0;
      break-inside: avoid;
    }
    .callout.warn {
      border-left-color: #d97706;
      background: #fffbeb;
    }
    .callout.danger {
      border-left-color: #be123c;
      background: #fff1f2;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0 14px 0;
      font-size: 8.2pt;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    th {
      background: #4F9975;
      color: #FEFFFE;
      font-weight: 700;
      text-align: left;
      padding: 6px 7px;
      border: 1px solid #4F9975;
    }
    td {
      padding: 5px 7px;
      border: 1px solid #DCDCDC;
      vertical-align: top;
    }
    tbody tr:nth-child(even) { background: #f9fbfa; }
    .center { text-align: center; }
    .mono { font-family: Consolas, "Courier New", monospace; }
    .bold { font-weight: 700; }

    .badge {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 99px;
      font-size: 7.2pt;
      font-weight: 800;
      letter-spacing: 0.04em;
      white-space: nowrap;
    }
    .badge-pass { background: #e3f5ec; color: #2b6e4e; border: 1px solid #8ACDAB; }
    .badge-partial { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
    .badge-fail { background: #ffe4e6; color: #9f1239; border: 1px solid #fda4af; }

    .sev {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 5px;
      font-size: 7pt;
      font-weight: 700;
      white-space: nowrap;
    }
    .sev-high { background: #be123c; color: #fff; }
    .sev-med { background: #d97706; color: #fff; }
    .sev-low { background: #64748b; color: #fff; }
    .sev-none { color: #969696; font-weight: 400; }

    .case-card {
      border: 1px solid #DCDCDC;
      border-radius: 8px;
      margin-bottom: 12px;
      overflow: hidden;
      background: #FEFFFE;
      break-inside: avoid;
    }
    .case-pass { border-left: 4px solid #6CB892; }
    .case-partial { border-left: 4px solid #d97706; }
    .case-fail { border-left: 4px solid #be123c; }
    .case-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 7px 11px;
      background: #f8faf9;
      border-bottom: 1px solid #DCDCDC;
    }
    .case-id {
      font-family: Consolas, monospace;
      font-weight: 800;
      color: #4F9975;
      margin-right: 6px;
      font-size: 9pt;
    }
    .case-title { font-weight: 700; color: #1f2933; font-size: 9pt; }
    .case-badges { display: flex; gap: 5px; align-items: center; shrink: 0; }
    .case-body { padding: 8px 11px; }
    .case-body p { margin: 0 0 5px 0; font-size: 8.6pt; }

    .log-box {
      margin: 6px 0;
      border: 1px solid #fda4af;
      border-radius: 6px;
      background: #fff5f5;
      padding: 6px 8px;
    }
    .log-title {
      font-size: 7.5pt;
      font-weight: 700;
      color: #9f1239;
      margin-bottom: 3px;
    }
    .log-box pre {
      margin: 0;
      font-family: Consolas, monospace;
      font-size: 7.2pt;
      white-space: pre-wrap;
      word-break: break-all;
      color: #7f1d1d;
    }

    .shots-single {
      margin-top: 7px;
      display: flex;
      justify-content: center;
    }
    .shots-grid {
      margin-top: 7px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .shot-card {
      margin: 0;
      border: 1px solid #DCDCDC;
      border-radius: 6px;
      padding: 5px;
      background: #fafcfb;
      break-inside: avoid;
      width: 100%;
    }
    .shots-single .shot-card { max-width: 82%; }
    .shot-card img {
      width: 100%;
      max-height: 220px;
      object-fit: contain;
      display: block;
      border-radius: 4px;
      border: 1px solid #e5e7eb;
      background: #fff;
    }
    .shot-card figcaption {
      font-size: 7.3pt;
      color: #52606d;
      margin-top: 4px;
      line-height: 1.3;
    }

    .eval-card {
      border: 1px solid #DCDCDC;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 10px;
      background: #FEFFFE;
      break-inside: avoid;
    }
    .eval-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #DCDCDC;
      padding-bottom: 5px;
      margin-bottom: 6px;
    }
    .eval-title { font-weight: 800; color: #1f2933; font-size: 9.5pt; }
    ul.clean { margin: 4px 0 8px 0; padding-left: 18px; }
    ul.clean li { margin-bottom: 3px; font-size: 8.6pt; }
  </style>
</head>
<body>

<!-- ==================== PORTADA ==================== -->
<section class="cover">
  <div>
    <div class="cover-brand">
      ${logoDataUri ? `<img class="cover-logo" src="${logoDataUri}" alt="Logo CoParenta" />` : ''}
      <div>
        <div class="cover-eyebrow">CobraTek · Aseguramiento de Calidad y Usabilidad (HCI)</div>
        <div style="font-size: 13pt; font-weight: 800; color: #4F9975;">CoParenta</div>
      </div>
    </div>

    <h1 class="cover-title">Informe de Pruebas Funcionales QA y Evaluación de Diseño de Interfaces</h1>
    <p class="cover-subtitle">
      Auditoría automatizada integral (CP-01 a CP-36), accesibilidad WCAG 2.1 AA, matriz CRUD,
      perfiles de usuario, estándares ISO y principios de diseño global.
    </p>
    <div class="cover-accent-bar"></div>

    <div class="meta-grid">
      <div class="meta-box">
        <div class="meta-label">Fecha de ejecución</div>
        <div class="meta-val">17 de diciembre de 2026</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Entorno de persistencia probado</div>
        <div class="meta-val">${esc(data.environment)}</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Instancia y URL de pruebas</div>
        <div class="meta-val mono" style="font-size: 8.2pt;">${esc(data.baseUrl)} · vite preview</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Stack de automatización</div>
        <div class="meta-val">Playwright Chromium 160 + @axe-core/playwright</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Política de integridad del código</div>
        <div class="meta-val">Auditoría de solo lectura (0 modificaciones a src/)</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Limpieza de base de datos remota</div>
        <div class="meta-val">Verificada: ${data.cleanupReport.remaining.vaults} bóvedas base, ${data.cleanupReport.remaining.documents} docs, ${data.cleanupReport.remaining.links} enlaces</div>
      </div>
    </div>
  </div>

  <div class="cover-footer">
    <span>CoParenta by CobraTek — Documento de Auditoría Técnica Imparcial</span>
    <span>Generado desde corrida real · 36 casos ejecutados</span>
  </div>
</section>

<!-- ==================== 1. RESUMEN EJECUTIVO ==================== -->
<section>
  <h1 class="chapter">1. Resumen Ejecutivo y Métricas Reales</h1>
  <p>
    La presente auditoría ejecutó <strong>36 casos de prueba funcionales, negativos, de responsividad y de accesibilidad</strong>
    (<code>CP-01</code> a <code>CP-36</code>) contra la compilación de producción real de <strong>CoParenta</strong> conectada al
    proyecto remoto de Supabase (<code>ccynwgkfwfzdnzlmdnqq.supabase.co</code>). No se alteró ninguna línea del código fuente de la
    aplicación durante la corrida; todos los defectos, desviaciones de alcance respecto a requisitos previos y violaciones de contraste
    WCAG se reportan tal como ocurrieron con evidencia fotográfica real.
  </p>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-num">${data.counts.total}</div>
      <div class="kpi-label">Total de casos</div>
      <div class="kpi-sub">100% ejecutados</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num">${data.counts.aprobado}</div>
      <div class="kpi-label">Aprobados</div>
      <div class="kpi-sub">${passPct}% sin bloqueos</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num warn">${data.counts.parcial}</div>
      <div class="kpi-label">Parciales</div>
      <div class="kpi-sub">${partialPct}% con hallazgos</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num danger">${data.counts.fallido}</div>
      <div class="kpi-label">Fallidos</div>
      <div class="kpi-sub">${failPct}% defectos reales</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-num danger">${highFindingsCount}</div>
      <div class="kpi-label">Hallazgos Severidad Alta</div>
      <div class="kpi-sub">CP-12, CP-13, CP-36</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num warn">${medFindingsCount}</div>
      <div class="kpi-label">Hallazgos Severidad Media</div>
      <div class="kpi-sub">CP-08, CP-19, CP-25, CP-34, CP-35</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num">${lowFindingsCount}</div>
      <div class="kpi-label">Hallazgos Severidad Baja</div>
      <div class="kpi-sub">CP-04, CP-07, CP-09, CP-10, CP-33</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-num warn">${data.globalLogs.failedRequests.length} / ${data.globalLogs.pageErrors.length}</div>
      <div class="kpi-label">Red &gt;=400 / PageErrors</div>
      <div class="kpi-sub">${data.globalLogs.consoleErrors.length} console.error · 0 crashes</div>
    </div>
  </div>

  <div class="callout">
    <strong>Constancia de entorno y limpieza de datos:</strong> Las pruebas operaron contra <strong>Supabase Cloud
    PostgreSQL + Realtime</strong> (verificando sincronización real entre dos contextos aislados de navegador en 341 ms).
    Al finalizar, el script eliminó automáticamente los registros creados con prefijo <code>QA_TEST_</code>
    (<code>${data.cleanupReport.deletedDocs}</code> documentos, <code>${data.cleanupReport.deletedVaults}</code> bóvedas
    y <code>${data.cleanupReport.deletedLinks}</code> enlaces), dejando la nube en su estado original exacto:
    <strong>${data.cleanupReport.remaining.vaults} bóvedas base, ${data.cleanupReport.remaining.documents} documentos y
    ${data.cleanupReport.remaining.links} enlaces</strong>.
  </div>

  <h2 class="subchapter">Tablero Resumen de Ejecución (CP-01 a CP-36)</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 65px;">ID</th>
        <th>Caso de Prueba</th>
        <th style="width: 85px;" class="center">Estado</th>
        <th style="width: 80px;" class="center">Severidad</th>
        <th style="width: 62px;" class="center">Capturas</th>
      </tr>
    </thead>
    <tbody>
      ${summaryTableRows}
    </tbody>
  </table>
</section>

<!-- ==================== 2. DETALLE CASO POR CASO ==================== -->
<section class="page-break">
  <h1 class="chapter">2. Detalle de Ejecución Caso por Caso (CP-01 a CP-36)</h1>
  <p>
    Cada tarjeta documenta la ejecución real en Chromium headless, los registros de consola/red capturados durante ese caso
    y las capturas reales generadas en <code>qa-report/screenshots/</code>.
  </p>
  ${casesHtml}
</section>

<!-- ==================== 3. EVALUACIÓN ACADÉMICA ==================== -->
<section class="page-break">
  <h1 class="chapter">3. Evaluación de Etapa de Diseño Global (Diseño de Interfaces y Matrices CRUD)</h1>

  <h2 class="subchapter">3.1 Matriz CRUD y Análisis de Datos, Completitud y Roles</h2>
  <p>
    Inspección directa sobre el esquema SQL (<code>supabase/migrations/001_init.sql</code>), la capa de servicios
    (<code>src/services/vaultApiService.ts</code>) y los controladores (<code>src/controllers/*</code>) contrastados
    con la ejecución real:
  </p>

  <table>
    <thead>
      <tr>
        <th style="width: 22%;">Caso de Uso / Flujo</th>
        <th class="center">coparenta_vaults</th>
        <th class="center">coparenta_documents</th>
        <th class="center">coparenta_shared_links</th>
        <th class="center">Estado Local / Memoria*</th>
        <th style="width: 15%;">Tipo</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>CU-01</strong> Consultar Asistente IA</td>
        <td class="center">—</td>
        <td class="center">—</td>
        <td class="center">—</td>
        <td class="center">C, R, D (messages / attachments)</td>
        <td>Consulta / Local</td>
      </tr>
      <tr>
        <td><strong>CU-02</strong> Crear / Editar Documento (3 plantillas)</td>
        <td class="center">R</td>
        <td class="center">C, R, U</td>
        <td class="center">—</td>
        <td class="center">C, R, U (formState)</td>
        <td>Transaccional</td>
      </tr>
      <tr>
        <td><strong>CU-03</strong> Formalizar y Firmar Documento (SHA-256)</td>
        <td class="center">—</td>
        <td class="center">R, U</td>
        <td class="center">—</td>
        <td class="center">C (activityLog)</td>
        <td>Transaccional</td>
      </tr>
      <tr>
        <td><strong>CU-04</strong> Exportar Borrador / Firmado (.PDF / .DOCX)</td>
        <td class="center">—</td>
        <td class="center">R</td>
        <td class="center">—</td>
        <td class="center">—</td>
        <td>Consulta / Reporte (solo R)</td>
      </tr>
      <tr>
        <td><strong>CU-05</strong> Enviar Notificación por Correo</td>
        <td class="center">—</td>
        <td class="center">R</td>
        <td class="center">R</td>
        <td class="center">C (activityLog + mailto:)</td>
        <td>Consulta / Simulado</td>
      </tr>
      <tr>
        <td><strong>CU-06</strong> Desbloquear / Bloquear Bóveda Zero-Knowledge</td>
        <td class="center">R</td>
        <td class="center">R</td>
        <td class="center">R</td>
        <td class="center">C, U (isUnlocked, activityLog)</td>
        <td>Consulta / Seguridad</td>
      </tr>
      <tr>
        <td><strong>CU-07</strong> Crear Bóveda Personalizada</td>
        <td class="center">C, R</td>
        <td class="center">—</td>
        <td class="center">—</td>
        <td class="center">C (activityLog)</td>
        <td>Transaccional</td>
      </tr>
      <tr>
        <td><strong>CU-08</strong> Subir y Renombrar Expediente (AAAA-MM_)</td>
        <td class="center">R</td>
        <td class="center">C, R, U</td>
        <td class="center">—</td>
        <td class="center">C (activityLog)</td>
        <td>Transaccional</td>
      </tr>
      <tr>
        <td><strong>CU-09</strong> Visualizar Mis Documentos y Visor PDF</td>
        <td class="center">R</td>
        <td class="center">R</td>
        <td class="center">—</td>
        <td class="center">—</td>
        <td>Consulta / Reporte (solo R)</td>
      </tr>
      <tr>
        <td><strong>CU-10</strong> Gestionar Colaboradores Internos</td>
        <td class="center">R</td>
        <td class="center">—</td>
        <td class="center">—</td>
        <td class="center">C, R, D (collaborators / log)</td>
        <td>Transaccional (solo memoria)</td>
      </tr>
      <tr>
        <td><strong>CU-11</strong> Generar y Revocar Enlace Probatorio</td>
        <td class="center">R</td>
        <td class="center">R</td>
        <td class="center">C, R, U (is_active=false)</td>
        <td class="center">C (activityLog)</td>
        <td>Transaccional</td>
      </tr>
      <tr>
        <td><strong>CU-12</strong> Verificar / Editar Enlace Externo y Activity Log</td>
        <td class="center">—</td>
        <td class="center">R, U (si Editor)</td>
        <td class="center">R (Realtime)</td>
        <td class="center">R (export CSV activityLog)</td>
        <td>Mixto (Consulta + Transaccional)</td>
      </tr>
    </tbody>
  </table>
  <p style="font-size: 7.8pt; color: #52606d; margin-top: -8px;">
    *En modo fallback sin variables <code>.env</code>, las 3 tablas PostgreSQL se replican en <code>localStorage</code>
    (<code>coparenta_vaults_v2</code>, <code>coparenta_documents_v2</code>, <code>coparenta_shared_links_v2</code>).
  </p>

  <div class="eval-card">
    <div class="eval-head">
      <span class="eval-title">Análisis de Completitud, Complejidad y Seguridad de Roles/RLS</span>
      ${gradeBadge('Cumple parcialmente')}
    </div>
    <ul class="clean">
      <li><strong>Completitud de tablas:</strong> Las 3 tablas SQL definidas (<code>coparenta_vaults</code>, <code>coparenta_documents</code>, <code>coparenta_shared_links</code>) están activamente utilizadas; no existen tablas huérfanas. Sin embargo, <strong>no existe operación física Delete (D) desde la UI</strong> para documentos ni bóvedas (solo revocación lógica <code>is_active = false</code> en enlaces).</li>
      <li><strong>CUs sin persistencia en BD:</strong> <code>CU-01</code> (historial del Asistente IA), <code>CU-10</code> (colaboradores internos) y <code>activityLog</code> operan únicamente en memoria React (<code>useState</code>) y se pierden al recargar la página. <code>CU-05</code> (correo) no usa servidor SMTP sino confirmación simulada más enlace <code>mailto:</code>.</li>
      <li><strong>Desfase de esquema detectado en CP-34:</strong> La columna <code>permission</code> existe en <code>001_init.sql</code> pero aún no se ha aplicado en la instancia remota de Supabase, ocasionando HTTP 400 en cada primer <code>INSERT</code> antes del reintento por prefijo de token.</li>
      <li><strong>Complejidad por tabla:</strong> Baja a moderada (máximo 2 tablas por CU), bien desacoplada bajo patrón MVC (<code>models / services / controllers / views</code>).</li>
      <li><strong>Riesgo crítico de Roles y Privilegios (RLS):</strong> Aunque en la interfaz se respetan permisos diferenciados entre <code>Propietario</code> (Carlos), <code>Editora</code> (Valeria), <code>Lectora</code> (Dra. Elena) y <code>Tercero externo</code> (Viewer/Editor por enlace), <strong>en la capa de base de datos las políticas RLS están completamente abiertas</strong> (<code>FOR ALL USING (true) WITH CHECK (true)</code>) y el cambio de perfil en cabecera no exige autenticación real (JWT / Supabase Auth). Esto es aceptable únicamente en entorno demostrativo, pero representa un <strong>riesgo alto de seguridad</strong> respecto a un despliegue productivo real.</li>
    </ul>
  </div>

  <h2 class="subchapter">3.2 Evaluación de Perfiles de Usuario (3 Ejes)</h2>
  <div class="eval-card">
    <div class="eval-head">
      <span class="eval-title">Eje 1: Datos Demográficos y Perfil Cognitivo</span>
      ${gradeBadge('Cumple')}
    </div>
    <ul class="clean">
      <li><strong>Evidencia:</strong> El vocabulario en cuestionarios, Home y Asistente IA evita tecnicismos excesivos (ej. "Cuentas claras forjan familias", preguntas cotidianas en "Ayúdame a responder", guía de 3 pasos), haciéndolo accesible para progenitores sin formación jurídica, mientras la vista previa redacta cláusulas formales y huellas <code>SHA-256</code> útiles para el perfil de abogada/mediadora (Dra. Elena Méndez).</li>
      <li><strong>Oportunidad de mejora:</strong> Indicar brevemente qué significa "Clave Maestra" y "MFA" para usuarios de baja experiencia TI, y mostrar el rol activo junto al icono de perfil para evitar confusión al cambiar entre perfiles.</li>
    </ul>
  </div>

  <div class="eval-card">
    <div class="eval-head">
      <span class="eval-title">Eje 2: Actividades Individuales vs. Colaborativas</span>
      ${gradeBadge('Cumple parcialmente')}
    </div>
    <ul class="clean">
      <li><strong>Evidencia:</strong> Existe separación funcional clara entre tareas individuales (asistente privado, borrador local, bloqueo de bóveda) y tareas colaborativas (invitar colaboradores, enlaces externos con permiso <code>Viewer</code> / <code>Editor</code> y revocación en 341 ms en <code>CP-34</code>, firma electrónica multiactor).</li>
      <li><strong>Brecha detectada:</strong> Los colaboradores invitados (<code>CP-33</code>) no se persisten en base de datos ni reciben notificaciones reales, y no existe un indicador visual de co-edición simultánea ni control de versiones cuando un enlace <code>Editor</code> modifica un documento ya firmado.</li>
    </ul>
  </div>

  <div class="eval-card">
    <div class="eval-head">
      <span class="eval-title">Eje 3: Ambiente Físico, Ergonomía y Privacidad</span>
      ${gradeBadge('Cumple parcialmente')}
    </div>
    <ul class="clean">
      <li><strong>Evidencia:</strong> En escritorio (<code>1440x900</code>) el contraste de superficies y la jerarquía modular reducen la fatiga visual; la pantalla de desbloqueo Zero-Knowledge sin pistas expuestas, el botón "Bloquear ahora" (<code>CP-32</code>) y el temporizador Autolock de 30 min protegen datos familiares sensibles en oficinas compartidas.</li>
      <li><strong>Brechas detectadas:</strong> En móvil (<code>390x844</code>) el título Hero desborda 42 px horizontalmente (<code>CP-35</code>), y el contraste del verde primario con texto blanco queda en 3.85:1 frente al 4.5:1 recomendado para lectura prolongada (<code>CP-36</code>).</li>
    </ul>
  </div>

  <h2 class="subchapter">3.3 Evaluación de Estándares ISO y Guía de Estilo CobraTek</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 22%;">Estándar / Guía</th>
        <th style="width: 15%;" class="center">Calificación</th>
        <th>Evidencia de pruebas y recomendaciones</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>ISO 9241-411</strong><br/>Interacción con dispositivos (ratón, teclado, táctil/canvas)</td>
        <td class="center">${gradeBadge('Cumple parcialmente')}</td>
        <td>El canvas de firma manuscrita responde bien a ratón y eventos táctiles (<code>CP-24</code>) y el foco <code>Tab</code> recorre controles en orden lógico (<code>CP-36</code>). <strong>Hallazgos:</strong> conflicto hover + clic en tarjeta "Crear Documento" (<code>CP-08</code>) y contenedor scrollable de vista previa sin <code>tabIndex="0"</code> para desplazamiento con teclado (<code>CP-36</code>).</td>
      </tr>
      <tr>
        <td><strong>ISO 9241-143</strong><br/>Diseño de formularios</td>
        <td class="center">${gradeBadge('Cumple parcialmente')}</td>
        <td>Excelente estructura en 3 pasos con barra de progreso, etiquetas <code>&lt;label&gt;</code> asociadas, asteriscos de obligatoriedad, saneamiento monetario con 2 decimales y bloqueo de errores de fecha/porcentaje (<code>CP-16</code>, <code>CP-18</code>). <strong>Hallazgos:</strong> fallo crítico de carga de archivos en Asistente (<code>CP-12</code>/<code>CP-13</code>), sobreescritura en <code>CurrencyInput.handleFocus</code> (<code>CP-19</code>) y estado residual <code>mode="new"</code> en <code>SaveToVaultModal</code> (<code>CP-25</code>).</td>
      </tr>
      <tr>
        <td><strong>ISO 14915</strong><br/>Interfaces multimedia</td>
        <td class="center">${gradeBadge('Cumple')}</td>
        <td>Equilibrio sobrio entre texto jurídico, iconografía vectorial limpia (<code>lucide-react</code>, 0 emojis en <code>CP-03</code>), animaciones discretas de razonamiento/streaming (<code>CP-14</code>), canvas de firma y visor PDF integrado (<code>CP-31</code>). <strong>Mejora:</strong> el PDF generado vía <code>html2canvas</code> (scale 2) pesa ~11.8 MB (<code>CP-22</code>); conviene optimizar compresión JPEG o texto vectorial nativo en <code>jsPDF</code>.</td>
      </tr>
      <tr>
        <td><strong>ISO 9126</strong><br/>Usabilidad y calidad observable</td>
        <td class="center">${gradeBadge('Cumple parcialmente')}</td>
        <td>Alta comprensibilidad y facilidad de aprendizaje (24/36 casos aprobados, 0 excepciones <code>pageerror</code>, revocación Realtime en 341 ms). La operabilidad y tolerancia a fallos se ven afectadas por el bug de <code>FileList</code> en Asistente, los HTTP 409/400 en Supabase y la falta de guardado automático de borradores ante F5.</td>
      </tr>
      <tr>
        <td><strong>Guía de Estilo CobraTek</strong><br/>Look &amp; feel, marca blanca, tipografía</td>
        <td class="center">${gradeBadge('Cumple parcialmente')}</td>
        <td>Marca blanca 100% limpia (<code>CP-02</code>), cero emojis (<code>CP-03</code>), tipografías <code>Syne</code> y <code>Plus Jakarta Sans</code> cargadas correctamente y logotipo integrado. <strong>Desviación:</strong> la paleta en CSS migró a un verde más saturado (<code>#2E935D</code>) respecto al hex original (<code>#4F9975</code>) y se retiraron el logo del <code>&lt;header&gt;</code> en Home, la tarjeta "Analizar Documento" y los modos del chat (<code>CP-04</code>, <code>CP-09</code>, <code>CP-10</code>).</td>
      </tr>
    </tbody>
  </table>

  <h2 class="subchapter">3.4 Evaluación de los 5 Principios de Diseño de Interfaces</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 17%;">Principio</th>
        <th style="width: 16%;" class="center">Calificación</th>
        <th>Evaluación basada en evidencia</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>1. Simplicidad</strong></td>
        <td class="center">${gradeBadge('Cumple')}</td>
        <td>Flujo directo en 3 tarjetas principales, formularios concisos de 3 pasos sin sobrecarga de campos y asistente conversacional enfocado sin ruido técnico (se eliminaron referencias a infraestructura en la UI).</td>
      </tr>
      <tr>
        <td><strong>2. Estructura</strong></td>
        <td class="center">${gradeBadge('Cumple')}</td>
        <td>Fiel a los diagramas de actividad del proceso familiar: captura guiada -&gt; cálculo proporcional y comprobantes -&gt; finalización -&gt; edición/descarga/firma -&gt; custodia cifrada -&gt; compartición revocable. Bloquear plantilla y herramientas hasta finalizar evita flujos rotos (<code>CP-21</code>).</td>
      </tr>
      <tr>
        <td><strong>3. Consistencia</strong></td>
        <td class="center">${gradeBadge('Cumple parcialmente')}</td>
        <td>Banners, tarjetas modulares, modales y mensajes mantienen un diseño homogéneo. Inconsistencias menores: <code>SaveToVaultModal</code> y <code>ShareDocumentModal</code> no reinician su pestaña activa al reabrirse (<code>CP-25</code>, <code>CP-34</code>), y la navegación superior no usa <code>&lt;nav&gt;</code> unificado.</td>
      </tr>
      <tr>
        <td><strong>4. Tolerancia</strong></td>
        <td class="center">${gradeBadge('Cumple parcialmente')}</td>
        <td>Fortalezas: <code>ConfirmLeaveModal</code> + <code>beforeunload</code> protegen cambios sin guardar (<code>CP-23</code>), validaciones estrictas de fechas/porcentajes/nomenclatura <code>AAAA-MM_</code> (<code>CP-18</code>, <code>CP-30</code>) y rechazo de firmas/credenciales inválidas (<code>CP-24</code>, <code>CP-28</code>). Debilidades: error silencioso al adjuntar archivos en Asistente (<code>CP-12</code>) y falta de opción "Deshacer" o eliminar documento/bóveda.</td>
      </tr>
      <tr>
        <td><strong>5. Accesibilidad</strong></td>
        <td class="center">${gradeBadge('No cumple')}</td>
        <td>Aunque posee buena semántica base (<code>&lt;main&gt;</code>, <code>role="dialog"</code>, <code>aria-modal</code>, <code>role="alert"</code>, <code>&lt;label&gt;</code>), la auditoría automatizada <code>@axe-core/playwright</code> (<code>CP-36</code>) detectó <strong>5 grupos de violaciones de impacto "serious"</strong> en las 4 vistas (38 nodos con contraste insuficiente <code>color-contrast</code> sobre <code>#2E935D</code> y 1 región scrollable sin foco por teclado).</td>
      </tr>
    </tbody>
  </table>

  <div class="callout warn">
    <strong>3.5 Alcance y Nota sobre Pruebas de Aceptación (Etapa de Transición):</strong>
    Este documento cubre exclusivamente <strong>pruebas técnicas automatizadas y evaluación heurística/estándares</strong>.
    No sustituye las pruebas de aceptación con usuarios finales reales (progenitores y mediadores familiares), las cuales
    deberán ejecutarse en la etapa de Transición utilizando la lista de verificación propuesta en la Sección 4.2.
  </div>
</section>

<!-- ==================== 4. HALLAZGOS PRIORIZADOS Y CHECKLIST ==================== -->
<section class="page-break">
  <h1 class="chapter">4. Hallazgos Priorizados, Mejoras y Checklist de Aceptación</h1>

  <h2 class="subchapter">4.1 Lista Priorizada de Hallazgos (Severidad Alta / Media / Baja)</h2>
  <table>
    <thead>
      <tr>
        <th style="width: 55px;">ID</th>
        <th style="width: 68px;" class="center">Severidad</th>
        <th style="width: 65px;">Casos</th>
        <th>Descripción del hallazgo y causa raíz</th>
        <th style="width: 28%;">Mejora recomendada</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="mono bold">H-01</td>
        <td class="center">${severityBadge('Alta')}</td>
        <td class="mono">CP-12, CP-13</td>
        <td><strong>Fallo al adjuntar archivos en Asistente IA:</strong> <code>AssistantView.tsx:276</code> ejecuta <code>e.target.value = ''</code> antes de que React evalúe el actualizador <code>setAttachments((prev) =&gt; Array.from(files))</code>, vaciando el <code>FileList</code> vivo y anulando también la alerta del límite de 5 archivos.</td>
        <td>Convertir <code>Array.from(files)</code> de forma síncrona antes de invocar <code>setAttachments</code> (y aplicar igual protección en <code>useDocumentEditor.ts</code>).</td>
      </tr>
      <tr>
        <td class="mono bold">H-02</td>
        <td class="center">${severityBadge('Alta')}</td>
        <td class="mono">CP-36</td>
        <td><strong>Violaciones WCAG 2.1 AA (<code>color-contrast</code> y <code>scrollable-region-focusable</code>):</strong> 38 nodos de texto blanco sobre verde <code>#2E935D</code> registran contraste &lt; 4.5:1; además el visor scrollable del constructor carece de acceso por teclado.</td>
        <td>Oscurecer el verde de botones/badges con texto blanco al menos a <code>#1F6E43</code> (contraste &gt;= 5.7:1) y añadir <code>tabIndex={0}</code> al contenedor scrollable.</td>
      </tr>
      <tr>
        <td class="mono bold">H-03</td>
        <td class="center">${severityBadge('Alta')}</td>
        <td class="mono">Matriz CRUD</td>
        <td><strong>Políticas RLS abiertas de demostración sin autenticación real:</strong> <code>001_init.sql</code> otorga <code>FOR ALL USING (true)</code> al rol <code>anon</code> y el cambio de perfil ocurre solo en cliente.</td>
        <td>Integrar Supabase Auth (JWT), tabla <code>vault_members</code> y políticas RLS ligadas a <code>auth.uid()</code> antes de pasar a producción.</td>
      </tr>
      <tr>
        <td class="mono bold">H-04</td>
        <td class="center">${severityBadge('Media')}</td>
        <td class="mono">CP-25, CP-30</td>
        <td><strong>Estado residual en modales y captura defectuosa de duplicados HTTP 409:</strong> <code>SaveToVaultModal</code> conserva <code>mode="new"</code> al reabrirse y <code>vaultApiService.ts:216</code> usa <code>err instanceof Error</code> (falso para <code>PostgrestError</code>), provocando fallback indeseado a <code>localStorage</code>.</td>
        <td>Reiniciar <code>setMode('existing')</code> y <code>setNewVaultName('')</code> en <code>useEffect</code> al abrir el modal; validar <code>err?.code === '23505'</code> en <code>createVault</code>.</td>
      </tr>
      <tr>
        <td class="mono bold">H-05</td>
        <td class="center">${severityBadge('Media')}</td>
        <td class="mono">CP-34</td>
        <td><strong>Desfase de migración remota en <code>coparenta_shared_links</code>:</strong> El <code>POST</code> inicial incluye columna <code>permission</code> ausente en remoto (2 respuestas HTTP 400 aunque el fallback por prefijo de token funciona).</td>
        <td>Aplicar <code>ALTER TABLE coparenta_shared_links ADD COLUMN IF NOT EXISTS permission TEXT NOT NULL DEFAULT 'viewer';</code> en Supabase remoto.</td>
      </tr>
      <tr>
        <td class="mono bold">H-06</td>
        <td class="center">${severityBadge('Media')}</td>
        <td class="mono">CP-35</td>
        <td><strong>Desbordamiento horizontal en Móvil (390x844):</strong> El título <code>CoParenta</code> en fuente geométrica extendida <code>text-5xl</code> excede el ancho en +42 px (<code>432/390px</code>).</td>
        <td>Ajustar en <code>HomeView.tsx</code> a <code>text-3xl sm:text-5xl md:text-6xl</code> y añadir <code>overflow-x-hidden</code> en el contenedor del banner.</td>
      </tr>
      <tr>
        <td class="mono bold">H-07</td>
        <td class="center">${severityBadge('Media')}</td>
        <td class="mono">CP-08</td>
        <td><strong>Conflicto hover + clic en tarjeta "Crear Documento":</strong> Al acercar el ratón al botón "Elegir", <code>onMouseEnter</code> abre el menú y el clic posterior en el botón lo cierra inmediatamente.</td>
        <td>Usar <code>onClick</code> para fijar estado abierto o eliminar el comportamiento de toggle duplicado cuando ya está abierto por hover.</td>
      </tr>
      <tr>
        <td class="mono bold">H-08</td>
        <td class="center">${severityBadge('Media')}</td>
        <td class="mono">CP-19</td>
        <td><strong>Sobrescritura al enfocar <code>CurrencyInput</code> poblado:</strong> <code>handleFocus</code> reestablece <code>displayValue</code> con el valor anterior al recibir llenado rápido/programático.</td>
        <td>Sincronizar <code>displayValue</code> desde <code>e.currentTarget.value</code> o formatear solo en <code>onBlur</code> sin sobreescribir el valor durante el foco.</td>
      </tr>
      <tr>
        <td class="mono bold">H-09</td>
        <td class="center">${severityBadge('Media')}</td>
        <td class="mono">CP-22</td>
        <td><strong>Peso elevado de PDF exportado (~11.8 MB):</strong> <code>html2canvas</code> con <code>scale: 2</code> y <code>PNG</code> genera archivos pesados para una sola página.</td>
        <td>Exportar imagen JPEG (calidad 0.85) o renderizar texto nativo con <code>jsPDF.html()</code> para reducir el peso a &lt; 300 KB.</td>
      </tr>
      <tr>
        <td class="mono bold">H-10</td>
        <td class="center">${severityBadge('Baja')}</td>
        <td class="mono">CP-04, CP-07, CP-09, CP-10</td>
        <td><strong>Desviaciones de requisitos de versiones previas:</strong> Paleta saturada (<code>#2E935D</code> vs <code>#4F9975</code>), ausencia de tarjeta "Analizar Documento", barra rápida, pestañas de modos en chat y botones CTA dentro del estado vacío.</td>
        <td>Validar formalmente con el equipo de producto si estos cambios visuales sustituyen la especificación base y actualizar el documento de requisitos.</td>
      </tr>
      <tr>
        <td class="mono bold">H-11</td>
        <td class="center">${severityBadge('Baja')}</td>
        <td class="mono">CP-33, CRUD</td>
        <td><strong>Persistencia solo en memoria de Colaboradores y Activity Log:</strong> Al recargar el navegador se pierden los invitados agregados y el historial de auditoría.</td>
        <td>Crear tablas <code>coparenta_collaborators</code> y <code>coparenta_activity_logs</code> en Supabase y añadir borrado seguro (con confirmación) de documentos borrador.</td>
      </tr>
    </tbody>
  </table>

  <h2 class="subchapter">4.2 Checklist Propuesto para Pruebas de Aceptación con Usuarios Finales (Etapa de Transición)</h2>
  <div class="eval-card">
    <ul class="clean">
      <li><strong>[ ] Escenario 1 (Progenitor Custodio sin perfil técnico):</strong> Completar un Acuerdo de Manutención Infantil desde cero subiendo comprobantes reales en menos de 8 minutos sin asistencia externa.</li>
      <li><strong>[ ] Escenario 2 (Comprensión financiera):</strong> Verificar que ambos progenitores comprenden el desglose proporcional y el uso del selector de moneda en su divisa local.</li>
      <li><strong>[ ] Escenario 3 (Firma táctil en móvil):</strong> Firmar un Permiso de Viaje desde un teléfono inteligente real (iOS/Android) validando ergonomía del lienzo y ausencia de scroll horizontal.</li>
      <li><strong>[ ] Escenario 4 (Tolerancia a interrupciones):</strong> Cerrar o navegar accidentalmente a mitad del cuestionario confirmando comprensión de la alerta de salida sin pérdida involuntaria.</li>
      <li><strong>[ ] Escenario 5 (Acceso Zero-Knowledge):</strong> Desbloquear la Bóveda Cifrada, subir un recibo de colegiatura y renombrarlo comprendiendo el formato <code>AAAA-MM_</code>.</li>
      <li><strong>[ ] Escenario 6 (Colaboración cruzada entre dos equipos reales):</strong> Compartir un enlace <code>Editor</code> a la contraparte en otro dispositivo, verificar edición/firma y probar revocación instantánea en vivo.</li>
      <li><strong>[ ] Escenario 7 (Perfil Abogada / Mediadora):</strong> Abrir un enlace <code>Viewer</code> sin cuenta, verificar sello <code>SHA-256</code>, vigencia y descarga de PDF probatorio.</li>
      <li><strong>[ ] Escenario 8 (Encuesta SUS — System Usability Scale):</strong> Aplicar cuestionario SUS de 10 ítems a mínimo 5 participantes representativos (meta de aceptación &gt;= 75 puntos).</li>
    </ul>
  </div>
</section>

</body>
</html>
`;

fs.writeFileSync(REPORT_HTML_PATH, html, 'utf8');
console.log('Generated HTML:', REPORT_HTML_PATH, `(${(fs.statSync(REPORT_HTML_PATH).size / 1024 / 1024).toFixed(2)} MB)`);

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto(`file:///${REPORT_HTML_PATH.replace(/\\/g, '/')}`, { waitUntil: 'load' });
await page.waitForTimeout(500);

await page.pdf({
  path: REPORT_PDF_PATH,
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  margin: { top: '18mm', right: '14mm', bottom: '18mm', left: '14mm' },
  headerTemplate: `
    <div style="width:100%; font-family:Segoe UI, Arial, sans-serif; font-size:7.5pt; color:#969696; padding:0 14mm; display:flex; justify-content:space-between; border-bottom:0.5pt solid #DCDCDC; padding-bottom:3px;">
      <span>CoParenta by CobraTek — Informe QA y Evaluación de Diseño de Interfaces</span>
      <span>Auditoría Automatizada Playwright + Axe-core</span>
    </div>
  `,
  footerTemplate: `
    <div style="width:100%; font-family:Segoe UI, Arial, sans-serif; font-size:7.5pt; color:#969696; padding:0 14mm; display:flex; justify-content:space-between; border-top:0.5pt solid #DCDCDC; padding-top:3px;">
      <span>Documento confidencial de auditoría · Sin modificaciones al código fuente</span>
      <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
    </div>
  `,
});

await browser.close();

const pdfStat = fs.statSync(REPORT_PDF_PATH);
console.log('Generated PDF:', REPORT_PDF_PATH, `(${(pdfStat.size / 1024 / 1024).toFixed(2)} MB)`);
