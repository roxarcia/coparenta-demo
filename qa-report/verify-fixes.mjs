import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TMP_FILES_DIR = path.join(__dirname, 'tmp-files');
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
  try { return { status: res.status, data: text ? JSON.parse(text) : null }; }
  catch { return { status: res.status, data: text }; }
}

async function waitForServer(url) {
  for (let i = 0; i < 60; i += 1) {
    try { const r = await fetch(url); if (r.ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Server timeout');
}

async function main() {
  await waitForServer(BASE_URL);
  const preVaults = new Set(((await supabaseFetch('coparenta_vaults?select=id'))?.data || []).map((x) => x.id));
  const preDocs = new Set(((await supabaseFetch('coparenta_documents?select=id'))?.data || []).map((x) => x.id));
  const preLinks = new Set(((await supabaseFetch('coparenta_shared_links?select=id'))?.data || []).map((x) => x.id));

  const failedHttp = [];
  const consoleErrs = [];
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('response', (r) => { if (r.status() >= 400) failedHttp.push(`${r.status()} ${r.url()}`); });
  page.on('console', (m) => { if (m.type() === 'error') consoleErrs.push(m.text()); });

  // 1) H-07: Home hover + click "Elegir" no longer collapses submenu
  await page.goto(`${BASE_URL}/#/`, { waitUntil: 'networkidle' });
  const createCard = page.locator('article', { hasText: 'Crear Documento' }).first();
  await createCard.hover();
  await page.waitForTimeout(200);
  await createCard.locator('button', { hasText: 'Elegir' }).first().click();
  await page.waitForTimeout(200);
  const h07Expanded = await createCard.locator('button[aria-controls="create-doc-submenu"]').getAttribute('aria-expanded');
  console.log('H-07 (Hover+Click Elegir stays open):', h07Expanded === 'true' ? 'PASS' : `FAIL (${h07Expanded})`);

  // 2) H-06: Mobile Home 390x844 has ZERO horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const mobMetrics = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  console.log('H-06 (Mobile Home 390px overflow):', mobMetrics.sw <= mobMetrics.cw ? `PASS (${mobMetrics.sw}/${mobMetrics.cw}px)` : `FAIL (${mobMetrics.sw}/${mobMetrics.cw}px)`);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 3) H-01: Assistant attach 5 files, remove 1, re-add + 6th triggers limit alert!
  await page.goto(`${BASE_URL}/#/asistente`, { waitUntil: 'networkidle' });
  const fileInput = page.locator('input[aria-label="Adjuntar archivos"]');
  await fileInput.setInputFiles([1, 2, 3, 4, 5].map((i) => path.join(TMP_FILES_DIR, `QA_TEST_archivo_${i}.txt`)));
  await page.waitForTimeout(250);
  const count5 = await page.locator('button[aria-label^="Quitar "]').count();
  await page.locator('button[aria-label="Quitar QA_TEST_archivo_5.txt"]').click();
  await page.waitForTimeout(150);
  const count4 = await page.locator('button[aria-label^="Quitar "]').count();
  await fileInput.setInputFiles([5, 6].map((i) => path.join(TMP_FILES_DIR, `QA_TEST_archivo_${i}.txt`)));
  await page.waitForTimeout(250);
  const limitAlert = (await page.locator('form[aria-label="Enviar consulta al asistente"] div[role="alert"]').textContent())?.trim() || '';
  console.log('H-01 (Assistant 5 files + remove + 6th limit alert):', count5 === 5 && count4 === 4 && limitAlert.includes('Límite máximo') ? 'PASS' : `FAIL (c5=${count5}, c4=${count4}, alert=${limitAlert})`);

  // 4) H-08: CurrencyInput overwrite populated field (100000 -> 180000)
  await page.goto(`${BASE_URL}/#/crear-documento/distribucion-bienes`, { waitUntil: 'networkidle' });
  await page.fill('#ad-party-a', 'Carlos');
  await page.fill('#ad-party-b', 'Valeria');
  await page.fill('#ad-jurisdiction', 'Caracas');
  await page.fill('#ad-effective-date', '2026-12-17');
  await page.locator('button', { hasText: 'Continuar' }).click();
  await page.fill('#ad-real-estate', '100000');
  await page.locator('#ad-real-estate').blur();
  await page.fill('#ad-real-estate', '180000');
  await page.locator('#ad-real-estate').blur();
  const valRe = await page.inputValue('#ad-real-estate');
  console.log('H-08 (CurrencyInput overwrite 100k -> 180k):', valRe === '180,000.00' ? `PASS (${valRe})` : `FAIL (${valRe})`);

  // 5) H-09: PDF size compressed (< 1 MB instead of 11.8 MB!)
  await page.locator('button', { hasText: 'Continuar' }).click();
  await page.fill('#ad-adjudication', 'Entrega consensuada en 30 días.');
  await page.locator('button', { hasText: 'Finalizar documento' }).click();
  await page.waitForTimeout(200);
  const [dl] = await Promise.all([
    page.waitForEvent('download', { timeout: 25000 }),
    page.locator('button', { hasText: 'Descargar .PDF' }).click(),
  ]);
  const pdfPath = path.join(DOWNLOADS_DIR, `verified_${dl.suggestedFilename()}`);
  await dl.saveAs(pdfPath);
  const pdfKB = Math.round(fs.statSync(pdfPath).size / 1024);
  console.log('H-09 (Optimized PDF size < 1000 KB):', pdfKB < 1000 && pdfKB > 5 ? `PASS (${pdfKB} KB)` : `FAIL (${pdfKB} KB)`);

  // 6) H-04: SaveToVaultModal duplicate check WITHOUT HTTP 409 + resets mode on reopen!
  await page.locator('button', { hasText: 'Guardar en Bóveda' }).click();
  await page.locator('div[role="dialog"] button', { hasText: 'Crear nueva bóveda' }).click();
  await page.fill('#new-vault-name-input', 'CoParenta_Familia');
  await page.locator('div[role="dialog"] button[type="submit"]').click();
  await page.waitForTimeout(450);
  const dupMsg = (await page.locator('div[role="dialog"] div[role="alert"]').textContent())?.trim() || '';
  await page.fill('#new-vault-name-input', 'QA_TEST_VerifyVault');
  await page.fill('#save-file-name-input', '2026-12_QA_TEST_Verify_v1.pdf');
  await page.locator('div[role="dialog"] button[type="submit"]').click();
  await page.waitForTimeout(700);
  // Reopen SaveToVaultModal -> must be back on "Bóveda existente" (no #new-vault-name-input!)
  await page.locator('button', { hasText: 'Guardar en Bóveda' }).click();
  await page.waitForTimeout(200);
  const resetToExisting = (await page.locator('#new-vault-name-input').count()) === 0;
  await page.locator('button[aria-label="Cerrar modal de guardado"]').click();
  console.log('H-04 (Duplicate without 409 + modal mode reset):', dupMsg.includes('Ya existe') && resetToExisting ? 'PASS' : `FAIL (dup=${dupMsg}, reset=${resetToExisting})`);

  // 7) H-05 + H-11: Vault unlock, Share link WITHOUT HTTP 400, and Delete doc in Vault!
  await page.goto(`${BASE_URL}/#/boveda`, { waitUntil: 'networkidle' });
  await page.fill('#vault-master-key', 'CobraTek2026*');
  await page.fill('#vault-mfa-code', '482910');
  await page.locator('button[type="submit"]', { hasText: 'Desbloquear Bóveda Cifrada' }).click();
  await page.waitForTimeout(600);
  await page.locator('aside button', { hasText: 'QA_TEST_VerifyVault' }).first().click();
  await page.waitForTimeout(300);
  await page.locator('section[aria-label="Documentos custodiados"] button', { hasText: 'Compartir' }).first().click();
  await page.waitForTimeout(250);
  await page.selectOption('#share-permission', 'editor');
  await page.locator('div[role="dialog"] button', { hasText: 'Crear Enlace Probatorio' }).click();
  await page.waitForTimeout(800);
  const linkUrl = await page.locator('div[role="dialog"] input[aria-label="Enlace público probatorio"]').first().inputValue();
  await page.locator('button[aria-label="Cerrar modal de compartición"]').click();
  await page.waitForTimeout(250);
  console.log('H-05 (Share link cp-e- created cleanly):', linkUrl.includes('cp-e-') ? 'PASS' : `FAIL (${linkUrl})`);

  // Delete document in Vault (H-11 CRUD Delete)
  await page.locator('button[aria-label="Eliminar 2026-12_QA_TEST_Verify_v1.pdf"]').click();
  await page.locator('button', { hasText: 'Confirmar' }).click();
  await page.waitForTimeout(600);
  const deletedOk = !(await page.locator('section[aria-label="Documentos custodiados"]').innerText()).includes('2026-12_QA_TEST_Verify_v1.pdf');
  console.log('H-11 (Delete document CRUD in Vault):', deletedOk ? 'PASS' : 'FAIL');

  // 8) H-02: Axe-core WCAG 2.1 AA across ALL 4 views!
  const axeRoutes = [
    ['Home', `${BASE_URL}/#/`],
    ['Asistente', `${BASE_URL}/#/asistente`],
    ['Creador Manutención', `${BASE_URL}/#/crear-documento/manutencion`],
    ['Bóveda Desbloqueada', `${BASE_URL}/#/boveda`],
  ];
  let totalAxe = 0;
  for (const [name, url] of axeRoutes) {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    totalAxe += axe.violations.length;
    console.log(`H-02 Axe [${name}]: ${axe.violations.length} violations`, axe.violations.map((v) => `${v.id}(${v.nodes.length}:${v.nodes[0]?.target?.join(' ')})`).join(', '));
  }

  console.log('HTTP >= 400 count:', failedHttp.length, failedHttp);
  console.log('Console error count:', consoleErrs.length, consoleErrs);

  await browser.close();

  // Clean up test vault/links/docs from Supabase
  for (const l of (await supabaseFetch('coparenta_shared_links?select=id'))?.data || []) {
    if (!preLinks.has(l.id)) await supabaseFetch(`coparenta_shared_links?id=eq.${l.id}`, { method: 'DELETE' });
  }
  for (const d of (await supabaseFetch('coparenta_documents?select=id'))?.data || []) {
    if (!preDocs.has(d.id)) await supabaseFetch(`coparenta_documents?id=eq.${d.id}`, { method: 'DELETE' });
  }
  for (const v of (await supabaseFetch('coparenta_vaults?select=id'))?.data || []) {
    if (!preVaults.has(v.id)) await supabaseFetch(`coparenta_vaults?id=eq.${v.id}`, { method: 'DELETE' });
  }
  const rem = {
    vaults: ((await supabaseFetch('coparenta_vaults?select=id'))?.data || []).length,
    documents: ((await supabaseFetch('coparenta_documents?select=id'))?.data || []).length,
    links: ((await supabaseFetch('coparenta_shared_links?select=id'))?.data || []).length,
  };
  console.log('Supabase cleaned:', rem);
  if (totalAxe > 0 || failedHttp.length > 0 || consoleErrs.length > 0) {
    process.exitCode = 2;
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
