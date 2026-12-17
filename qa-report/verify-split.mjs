import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:4173/#/crear-documento/manutencion', { waitUntil: 'networkidle' });

const text1 = await page.locator('main').innerText();
const hasPaso = /Paso\s+\d+/i.test(text1);
const hasMinorOnScreen1 = (await page.locator('#cs-minor-name').count()) > 0;
const p0 = await page.locator('[role="progressbar"]').getAttribute('aria-valuenow');

await page.fill('#cs-custodial-name', 'Carlos Mendoza');
await page.fill('#cs-obligated-name', 'Valeria Rivas');
await page.fill('#cs-jurisdiction', 'Caracas');
const p1 = await page.locator('[role="progressbar"]').getAttribute('aria-valuenow');

const sep = page.locator('[role="separator"]');
const beforeLeft = (await page.locator('section[aria-label="Cuestionario del documento"]').boundingBox()).width;
const sepBox = await sep.boundingBox();
await page.mouse.move(sepBox.x + sepBox.width / 2, sepBox.y + 40);
await page.mouse.down();
await page.mouse.move(sepBox.x + 180, sepBox.y + 40, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(150);
const afterLeft = (await page.locator('section[aria-label="Cuestionario del documento"]').boundingBox()).width;

await page.locator('button', { hasText: 'Continuar' }).click();
await page.waitForTimeout(200);
const hasMinorOnScreen2 = (await page.locator('#cs-minor-name').count()) > 0;
const screen2Title = await page.locator('section[aria-label="Cuestionario del documento"] h2').textContent();

const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
console.log({
  hasPaso,
  hasMinorOnScreen1,
  hasMinorOnScreen2,
  screen2Title,
  p0,
  p1,
  beforeLeft: Math.round(beforeLeft),
  afterLeft: Math.round(afterLeft),
  resized: afterLeft > beforeLeft + 100,
  axeViolations: axe.violations.length,
});
await browser.close();
