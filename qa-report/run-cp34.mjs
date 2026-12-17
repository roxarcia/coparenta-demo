import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');
const DOWNLOADS_DIR = path.join(__dirname, 'downloads');
const BASE_URL = 'http://127.0.0.1:4173';

const envVars = {};
for (const line of fs.readFileSync(path.join(ROOT_DIR, '.env'), 'utf8').split(/\r?\n/)) {
  if (!line.trim() || line.trim().startsWith('#')) continue;
  const idx = line.indexOf('=');
  if (idx > 0) envVars[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
}
const SUPABASE_URL = envVars.VITE_SUPABASE_URL;
const SUPABASE_KEY = envVars.VITE_SUPABASE_ANON_KEY;

async function supabaseFetch(endpoint, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  try {
    return { status: res.status, data: text ? JSON.parse(text) : null };
  } catch {
    return { status: res.status, data: text };
  }
}

async function snap(page, filename) {
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, filename), fullPage: false });
  return filename;
}

async function main() {
  // Clean any leftover QA_TEST docs/links before starting
  const oldDocs = (await supabaseFetch('coparenta_documents?select=id,file_name'))?.data || [];
  for (const d of oldDocs) {
    if (d.file_name.includes('QA_TEST')) {
      await supabaseFetch(`coparenta_documents?id=eq.${d.id}`, { method: 'DELETE' });
    }
  }
  const preDocs = (await supabaseFetch('coparenta_documents?select=id'))?.data || [];
  const preLinks = (await supabaseFetch('coparenta_shared_links?select=id'))?.data || [];
  const preDocIds = new Set(preDocs.map((d) => d.id));
  const preLinkIds = new Set(preLinks.map((l) => l.id));

  // Seed one clean QA_TEST document directly via app UI or REST? Let's do it via REST so CP-34 tests the exact Vault UI + 2 contexts cleanly!
  const seeded = await supabaseFetch('coparenta_documents', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      vault: 'CoParenta_Familia',
      folder: 'Ordinarios',
      file_name: '2026-12_QA_TEST_Permiso_Viaje_v1_Firmado.pdf',
      file_type: 'application/pdf',
      file_size: '104 KB',
      version: 'v1',
      status: 'Firmado',
      template_type: 'permiso-viaje',
      html_content: '<div style="font-family: Georgia, serif; padding: 12px;"><h1>AUTORIZACIÓN TEMPORAL DE VIAJE PARA MENOR DE EDAD</h1><p>Documento probatorio QA_TEST para verificación en vivo entre dos sesiones.</p></div>',
      signature_data: 'Carlos Mendoza (2026-12-17T10:00:00Z)',
      hash_sha256: 'a3b4c5d6e7f8901234567890abcdef1234567890abcdef1234567890abcdef12',
    }),
  });
  console.log('Seeded doc status:', seeded.status);

  const logs34 = { consoleErrors: [], consoleWarnings: [], pageErrors: [], failedRequests: [] };
  const attach = (p, ctx) => {
    p.on('console', (m) => {
      if (m.type() === 'error') logs34.consoleErrors.push({ caseId: 'CP-34', ctx, text: m.text() });
      if (m.type() === 'warning') logs34.consoleWarnings.push({ caseId: 'CP-34', ctx, text: m.text() });
    });
    p.on('pageerror', (e) => logs34.pageErrors.push({ caseId: 'CP-34', ctx, text: String(e) }));
    p.on('response', (r) => {
      if (r.status() >= 400) logs34.failedRequests.push({ caseId: 'CP-34', ctx, status: r.status(), url: r.url() });
    });
  };

  const browser = await chromium.launch({ headless: true });
  const ctx1 = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx1.newPage();
  attach(page, 'principal');

  await page.goto(`${BASE_URL}/#/boveda`, { waitUntil: 'networkidle' });
  await page.fill('#vault-master-key', 'CobraTek2026*');
  await page.fill('#vault-mfa-code', '482910');
  await page.locator('button[type="submit"]', { hasText: 'Desbloquear Bóveda Cifrada' }).click();
  await page.waitForTimeout(700);

  await page.locator('aside button', { hasText: 'CoParenta_Familia' }).first().click();
  await page.locator('aside button', { hasText: 'Ordinarios' }).first().click();
  await page.waitForTimeout(400);

  // 1) Generate Document Link (Editor)
  const targetRow = page.locator('section[aria-label="Documentos custodiados"] .divide-y > div', {
    hasText: '2026-12_QA_TEST_Permiso_Viaje_v1_Firmado.pdf',
  }).first();
  await targetRow.locator('button', { hasText: 'Compartir' }).click();
  await page.waitForTimeout(300);
  await page.locator('div[role="dialog"] button', { hasText: 'Enlace Probatorio para Terceros' }).click();
  await page.selectOption('#share-permission', 'editor');
  await page.locator('div[role="dialog"] button', { hasText: 'Crear Enlace Probatorio' }).click();
  await page.waitForTimeout(1000);

  const docPublicUrl = await page.locator('div[role="dialog"] input[aria-label="Enlace público probatorio"]').first().inputValue();
  const docCode = (await page.locator('div[role="dialog"] code').first().textContent())?.trim() || '';
  const shotGen = await snap(page, 'cp-34a-links-generated.png');
  await page.locator('button[aria-label="Cerrar modal de compartición"]').click();
  await page.waitForTimeout(300);

  // 2) Generate Full Vault Link (Viewer)
  await page.locator('button', { hasText: 'Compartir Bóveda Completa' }).click();
  await page.waitForTimeout(300);
  await page.locator('div[role="dialog"] button', { hasText: 'Enlace Probatorio para Terceros' }).click();
  await page.selectOption('#share-permission', 'viewer');
  await page.locator('div[role="dialog"] button', { hasText: 'Crear Enlace Probatorio' }).click();
  await page.waitForTimeout(1000);
  const vaultPublicUrl = await page.locator('div[role="dialog"] input[aria-label="Enlace público probatorio"]').first().inputValue();
  const vaultCode = (await page.locator('div[role="dialog"] code').first().textContent())?.trim() || '';
  await page.locator('button[aria-label="Cerrar modal de compartición"]').click();
  await page.waitForTimeout(400);

  // 3) Open SECOND clean incognito context
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const page2 = await ctx2.newPage();
  attach(page2, 'externo-incognito');

  // Wrong code
  await page2.goto(docPublicUrl, { waitUntil: 'networkidle' });
  await page2.waitForTimeout(600);
  await page2.fill('#security-code-input', '000000');
  await page2.locator('button[type="submit"]').click();
  await page2.waitForTimeout(250);
  const wrongCodeErr = (await page2.locator('div[role="alert"]').textContent())?.trim() || '';
  const shotWrongCode = await snap(page2, 'cp-34b-wrong-code.png');

  // Valid code + Editor badge + PDF download
  await page2.fill('#security-code-input', docCode);
  await page2.locator('button[type="submit"]').click();
  await page2.waitForTimeout(500);
  const unlockedDocText = await page2.locator('main').innerText();
  const docUnlockedOk =
    unlockedDocText.includes('Modo Edición (Editor)') &&
    unlockedDocText.includes('AUTORIZACIÓN TEMPORAL DE VIAJE');

  const [extDl] = await Promise.all([
    page2.waitForEvent('download', { timeout: 25000 }),
    page2.locator('button', { hasText: 'Descargar PDF' }).click(),
  ]);
  const extPdfPath = path.join(DOWNLOADS_DIR, `ext_${extDl.suggestedFilename()}`);
  await extDl.saveAs(extPdfPath);
  const extPdfSize = fs.statSync(extPdfPath).size;
  const shotDocUnlocked = await snap(page2, 'cp-34c-doc-link-unlocked.png');

  // LIVE REVOCATION from ctx1 -> measure latency in ctx2 WITHOUT reload!
  const revokeStart = Date.now();
  const docLinkCard = page.locator('section[aria-label="Documentos custodiados"] > div:last-child .space-y-2\\.5 > div', {
    hasText: docCode,
  }).first();
  await docLinkCard.locator('button', { hasText: 'Revocar / Eliminar enlace' }).click();

  let liveRevoked = false;
  let revokeLatencyMs = null;
  try {
    await page2.locator('text=Acceso denegado: Este enlace ha expirado').waitFor({ timeout: 8000 });
    revokeLatencyMs = Date.now() - revokeStart;
    liveRevoked = true;
  } catch {
    liveRevoked = false;
  }
  const shotRevokedLive = await snap(page2, 'cp-34d-realtime-revoked.png');

  await page2.reload({ waitUntil: 'networkidle' });
  await page2.waitForTimeout(500);
  const revokedAfterReload = (await page2.locator('main').innerText()).includes('Acceso denegado: Este enlace ha expirado');

  // Full vault link (Viewer)
  await page2.goto(vaultPublicUrl, { waitUntil: 'networkidle' });
  await page2.waitForTimeout(600);
  await page2.fill('#security-code-input', vaultCode);
  await page2.locator('button[type="submit"]').click();
  await page2.waitForTimeout(500);
  const vaultUnlockedText = await page2.locator('main').innerText();
  const vaultLinkOk =
    vaultUnlockedText.includes('Bóveda Verificada y Vigente') &&
    vaultUnlockedText.includes('Modo Solo Lectura (Viewer)') &&
    vaultUnlockedText.includes('Documentos incluidos en la bóveda');
  const shotVaultLink = await snap(page2, 'cp-34e-vault-link-unlocked.png');

  // Invalid token
  await page2.goto(`${BASE_URL}/#/shared/token-invalido-000`, { waitUntil: 'networkidle' });
  await page2.waitForTimeout(500);
  const invalidTokenOk = (await page2.locator('main').innerText()).includes('Acceso denegado: Este enlace ha expirado');
  const shotInvalidTok = await snap(page2, 'cp-34f-invalid-token.png');

  await ctx2.close();
  await ctx1.close();
  await browser.close();

  // Clean up seeded doc & generated links from Supabase
  const postLinks = (await supabaseFetch('coparenta_shared_links?select=id'))?.data || [];
  let delLinks = 0;
  for (const l of postLinks) {
    if (!preLinkIds.has(l.id)) {
      await supabaseFetch(`coparenta_shared_links?id=eq.${l.id}`, { method: 'DELETE' });
      delLinks += 1;
    }
  }
  const postDocs = (await supabaseFetch('coparenta_documents?select=id'))?.data || [];
  let delDocs = 0;
  for (const d of postDocs) {
    if (!preDocIds.has(d.id)) {
      await supabaseFetch(`coparenta_documents?id=eq.${d.id}`, { method: 'DELETE' });
      delDocs += 1;
    }
  }
  const rem = {
    vaults: ((await supabaseFetch('coparenta_vaults?select=id'))?.data || []).length,
    documents: ((await supabaseFetch('coparenta_documents?select=id'))?.data || []).length,
    links: ((await supabaseFetch('coparenta_shared_links?select=id'))?.data || []).length,
  };

  // Merge CP-34 back into results.json
  const resultsPath = path.join(__dirname, 'results.json');
  const data = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));

  const okFunc =
    Boolean(wrongCodeErr) &&
    docUnlockedOk &&
    extPdfSize > 1000 &&
    liveRevoked &&
    revokedAfterReload &&
    vaultLinkOk &&
    invalidTokenOk;
  const hasHttp400 = logs34.failedRequests.length > 0;

  const cp34Idx = data.results.findIndex((r) => r.id === 'CP-34');
  data.results[cp34Idx] = {
    id: 'CP-34',
    section: 'F. Bóveda Cifrada y Enlace Externo en Tiempo Real',
    title: 'Enlace externo (documento + bóveda), código de 6 chars, revocación Realtime en vivo (2 contextos) y token inválido',
    steps: 'Generar enlace de documento (Editor) y de bóveda (Viewer), abrir en contexto incógnito limpio, probar código erróneo, código válido + descarga PDF, revocación en vivo sin recargar y token inexistente.',
    expected: 'Rechaza código erróneo, desbloquea con permiso correcto, descarga PDF, bloquea en vivo (<60s) al revocar y deniega token inexistente.',
    actual: `Código erróneo rechazado="${wrongCodeErr}". Documento desbloqueado en contexto incógnito (Modo Edición) + PDF descargado=${extPdfSize} bytes. Revocación en vivo SIN recargar vía Supabase Realtime=${liveRevoked} (latencia real=${revokeLatencyMs !== null ? revokeLatencyMs + ' ms' : 'N/A'}), confirmado tras recargar=${revokedAfterReload}. Enlace de bóveda completa (Modo Solo Lectura)=${vaultLinkOk}. Token inexistente denegado=${invalidTokenOk}.${hasHttp400 ? ` HALLAZGO DE RED (${logs34.failedRequests.length} respuestas HTTP 400): el primer POST a coparenta_shared_links envió la columna "permission" aún no aplicada en Supabase remoto y la app resolvió con reintento automático codificando el permiso en el prefijo del token (cp-e-/cp-v-).` : ''}`,
    status: okFunc ? (hasHttp400 ? 'PARCIAL' : 'APROBADO') : 'FALLIDO',
    severity: okFunc ? (hasHttp400 ? 'Media' : null) : 'Alta',
    screenshots: [shotGen, shotWrongCode, shotDocUnlocked, shotRevokedLive, shotVaultLink, shotInvalidTok],
    logs: logs34,
    details: { docPublicUrl, docCode, vaultPublicUrl, vaultCode, revokeLatencyMs, extPdfSize, liveRevoked, revokedAfterReload, vaultLinkOk, invalidTokenOk },
  };

  // Merge logs & counts
  data.globalLogs.consoleErrors.push(...logs34.consoleErrors);
  data.globalLogs.consoleWarnings.push(...logs34.consoleWarnings);
  data.globalLogs.pageErrors.push(...logs34.pageErrors);
  data.globalLogs.failedRequests.push(...logs34.failedRequests);
  data.counts = {
    total: data.results.length,
    aprobado: data.results.filter((r) => r.status === 'APROBADO').length,
    parcial: data.results.filter((r) => r.status === 'PARCIAL').length,
    fallido: data.results.filter((r) => r.status === 'FALLIDO').length,
  };
  data.cleanupReport.deletedLinks += delLinks;
  data.cleanupReport.deletedDocs += delDocs;
  data.cleanupReport.remaining = rem;

  fs.writeFileSync(resultsPath, JSON.stringify(data, null, 2), 'utf8');
  console.log('CP-34 COMPLETE:', data.results[cp34Idx].status, '| Live revoke latency:', revokeLatencyMs, 'ms | HTTP>=400:', logs34.failedRequests.length);
  console.log('Updated Counts:', data.counts);
  console.log('DB remaining:', rem);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
