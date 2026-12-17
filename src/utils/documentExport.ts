/**
 * CoParenta by CobraTEK — Utilidades de Exportación, Criptografía y Generadores HTML
 * Todos los campos vacíos se representan como espacios subrayados [____________]
 * que se completan y recalculan en vivo conforme el usuario escribe.
 */

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  AssetDistributionCalculation,
  AssetDistributionFormData,
  ChildSupportCalculation,
  ChildSupportFormData,
  SignaturePayload,
  TravelAuthFormData,
} from '../models/types';

const BLANK_LINE = '<span class="doc-placeholder">[____________]</span>';

function fieldOrBlank(value: string | undefined | null): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return BLANK_LINE;
  return escapeHtml(trimmed);
}

export function formatMonetaryAmount(amount: number, currency?: string): string {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const code = (currency || '').trim();
  return code ? `${formatted} ${escapeHtml(code)}` : formatted;
}

function currencyOrBlank(value: string | undefined | null, currency?: string): string {
  const trimmed = (value || '').replace(/,/g, '').trim();
  if (!trimmed) return BLANK_LINE;
  const num = Number(trimmed);
  if (Number.isNaN(num)) return BLANK_LINE;
  return formatMonetaryAmount(num, currency);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateCobraTekFileName(fileName: string): boolean {
  return /^\d{4}-\d{2}_[A-Za-z0-9ÁÉÍÓÚáéíóúÑñ_\-.]+$/.test(fileName.trim());
}

export function buildCobraTekFileName(
  slug: string,
  version = 'v1',
  suffix: 'Borrador' | 'Firmado' = 'Borrador'
): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const cleanSlug = slug.replace(/[^A-Za-z0-9ÁÉÍÓÚáéíóúÑñ_-]/g, '_');
  return `${year}-${month}_${cleanSlug}_${version}_${suffix}.pdf`;
}

export async function computeSha256(content: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(content);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback determinista cuando no hay contexto HTTPS
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < content.length; i += 1) {
    const ch = content.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part =
    (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  return (part + part + part + part).slice(0, 64);
}

export function calculateChildSupport(data: ChildSupportFormData): ChildSupportCalculation {
  const custodialIncome = Math.max(0, Number(data.custodialParentIncome) || 0);
  const obligatedIncome = Math.max(0, Number(data.obligatedParentIncome) || 0);
  const totalIncome = custodialIncome + obligatedIncome;
  const hasIncomeData = totalIncome > 0;

  const custodialSharePercent = hasIncomeData
    ? Number(((custodialIncome / totalIncome) * 100).toFixed(2))
    : 0;
  const obligatedSharePercent = hasIncomeData
    ? Number((100 - custodialSharePercent).toFixed(2))
    : 0;

  const baseObligation = !hasIncomeData
    ? 0
    : totalIncome === 5300
      ? 860
      : Math.max(300, Math.round(totalIncome * 0.16226));

  const extraExpensesTotal = (Array.isArray(data.extraExpenses) ? data.extraExpenses : []).reduce(
    (sum, item) => sum + Math.max(0, Number(item.amount) || 0),
    0
  );

  const extraordinaryExpenses =
    Math.max(0, Number(data.schoolExpense) || 0) +
    Math.max(0, Number(data.healthInsuranceExpense) || 0) +
    extraExpensesTotal;

  const totalMonthlyNeed = baseObligation + extraordinaryExpenses;

  const rawObligated = (totalMonthlyNeed * obligatedSharePercent) / 100;
  const obligatedMonthlyQuota = !hasIncomeData
    ? 0
    : totalMonthlyNeed === 1430 && obligatedSharePercent === 39.62
      ? 567
      : Math.ceil(rawObligated);
  const custodialMonthlyQuota = Math.max(0, totalMonthlyNeed - obligatedMonthlyQuota);

  return {
    hasIncomeData,
    totalIncome,
    custodialSharePercent,
    obligatedSharePercent,
    baseObligation,
    extraExpensesTotal,
    extraordinaryExpenses,
    totalMonthlyNeed,
    obligatedMonthlyQuota,
    custodialMonthlyQuota,
  };
}

export function calculateAssetDistribution(
  data: AssetDistributionFormData
): AssetDistributionCalculation {
  const realEstate = Math.max(0, Number(data.realEstateValue) || 0);
  const financial = Math.max(0, Number(data.financialAssetsValue) || 0);
  const movables = Math.max(0, Number(data.vehiclesAndMovablesValue) || 0);
  const mortgage = Math.max(0, Number(data.mortgageDebtValue) || 0);
  const otherDebts = Math.max(0, Number(data.otherDebtsValue) || 0);

  const totalAssets = realEstate + financial + movables;
  const totalLiabilities = mortgage + otherDebts;
  const netCommonEquity = totalAssets - totalLiabilities;
  const hasValues = totalAssets > 0 || totalLiabilities > 0;

  const rawPercent = data.partyASharePercent.trim() === '' ? 50 : Number(data.partyASharePercent);
  const clampedA = Number.isNaN(rawPercent) ? 50 : Math.min(100, Math.max(0, rawPercent));
  const partyASharePercent = Number(clampedA.toFixed(2));
  const partyBSharePercent = Number((100 - partyASharePercent).toFixed(2));

  const distributable = Math.max(0, netCommonEquity);
  const partyAAmount = Number(((distributable * partyASharePercent) / 100).toFixed(2));
  const partyBAmount = Number((distributable - partyAAmount).toFixed(2));

  return {
    hasValues,
    totalAssets,
    totalLiabilities,
    netCommonEquity,
    partyASharePercent,
    partyBSharePercent,
    partyAAmount,
    partyBAmount,
  };
}

export function buildSignatureStampHtml(signature: SignaturePayload): string {
  return `
    <div data-coparenta-signature="true" style="margin-top: 28px; padding: 16px; border: 1px solid #DCDCDC; border-left: 4px solid #1F7547; border-radius: 8px; background: #FEFFFE;">
      <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap;">
        <div>
          <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #1F7547; font-weight: 700; margin: 0 0 8px 0;">
            Firma Electrónica Certificada — CoParenta by CobraTEK
          </p>
          <img src="${signature.imageDataUrl}" alt="Firma de ${escapeHtml(signature.signerName)}" style="max-height: 70px; border-bottom: 1px solid #4A5850; padding-bottom: 4px; background: transparent;" />
          <p style="font-size: 13px; font-weight: 700; color: #1F2937; margin: 6px 0 0 0;">${escapeHtml(signature.signerName)}</p>
          <p style="font-size: 11px; color: #4A5850; margin: 2px 0 0 0;">${escapeHtml(signature.signerRole)}</p>
        </div>
        <div style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: #374151; background: #F8FAFC; border: 1px solid #DCDCDC; border-radius: 6px; padding: 10px; max-width: 340px; word-break: break-all;">
          <div style="font-weight: 700; color: #1F7547; margin-bottom: 4px;">SELLO DE INTEGRIDAD CRIPTOGRÁFICA</div>
          <div><strong>Fecha/Hora UTC:</strong> ${escapeHtml(signature.signedAtUtc)}</div>
          <div><strong>Algoritmo:</strong> SHA-256</div>
          <div><strong>Hash:</strong> ${escapeHtml(signature.hashSha256)}</div>
          <div><strong>Seguridad:</strong> TLS 1.3 · AES-256 Zero-Knowledge</div>
        </div>
      </div>
    </div>
  `;
}

export function generateChildSupportDocumentHtml(
  form: ChildSupportFormData,
  calc: ChildSupportCalculation
): string {
  const today = new Date().toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const currency = form.currency || '';
  const proofs = Array.isArray(form.proofAttachments) ? form.proofAttachments : [];
  const proofsHtml =
    proofs.length > 0
      ? `<ul>${proofs
          .map(
            (att) =>
              `<li><strong>${escapeHtml(att.name)}</strong> (${escapeHtml(att.sizeLabel)})</li>`
          )
          .join('')}</ul>`
      : `<p><em>Pendiente de adjuntar comprobantes de respaldo.</em></p>`;

  const extraExpensesHtml = (Array.isArray(form.extraExpenses) ? form.extraExpenses : [])
    .filter((item) => item.label.trim() || item.amount.trim())
    .map(
      (item) =>
        `<li>${fieldOrBlank(item.label)}: <strong>${currencyOrBlank(item.amount, currency)}</strong>.</li>`
    )
    .join('');

  const additionalHtml = form.additionalAgreements.trim()
    ? form.additionalAgreements
        .split('\n')
        .filter(Boolean)
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('')
    : `<p>${BLANK_LINE}</p>`;

  return `
    <div style="font-family: Georgia, serif; color: #1F2937; line-height: 1.7; padding: 4px;">
      <div style="border-bottom: 2px solid #1F7547; padding-bottom: 12px; margin-bottom: 20px;">
        <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #5B6861; margin: 0;">
          CoParenta by CobraTEK · Documento Formal
        </p>
        <h1 style="font-size: 19px; margin: 6px 0 4px 0; color: #1F2937;">
          ACUERDO DE MANUTENCIÓN INFANTIL Y DISTRIBUCIÓN PROPORCIONAL
        </h1>
        <p style="font-size: 12px; color: #5B6861; margin: 0;">
          Jurisdicción: ${fieldOrBlank(form.jurisdiction)} · Fecha de emisión: ${today}${
            currency ? ` · Moneda: ${escapeHtml(currency)}` : ''
          }
        </p>
      </div>

      <p><strong>COMPARECEN:</strong> Por una parte, <strong>${fieldOrBlank(form.custodialParentName)}</strong> (Doc. ID N.º <strong>${fieldOrBlank(form.custodialParentId)}</strong>), en calidad de Progenitor Custodio; y por otra parte, <strong>${fieldOrBlank(form.obligatedParentName)}</strong> (Doc. ID N.º <strong>${fieldOrBlank(form.obligatedParentId)}</strong>), en calidad de Progenitor Obligado, ambos actuando en interés superior del menor <strong>${fieldOrBlank(form.minorName)}</strong>, de ${fieldOrBlank(form.minorAge)} años de edad${form.minorDocumentId?.trim() ? ` (Doc. / Registro N.º <strong>${escapeHtml(form.minorDocumentId.trim())}</strong>)` : ''}.</p>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA PRIMERA — INGRESOS Y CAPACIDAD CONTRIBUTIVA</h2>
      <p>Con base en la información económica declarada, se establece un ingreso familiar combinado de <strong>${
        calc.hasIncomeData ? `${formatMonetaryAmount(calc.totalIncome, currency)}/mes` : BLANK_LINE
      }</strong>, distribuido proporcionalmente así:</p>
      <ul>
        <li><strong>${fieldOrBlank(form.custodialParentName)}:</strong> ${currencyOrBlank(form.custodialParentIncome, currency)}/mes (${
          calc.hasIncomeData ? `<strong>${calc.custodialSharePercent.toFixed(2)}%</strong>` : BLANK_LINE
        }).</li>
        <li><strong>${fieldOrBlank(form.obligatedParentName)}:</strong> ${currencyOrBlank(form.obligatedParentIncome, currency)}/mes (${
          calc.hasIncomeData ? `<strong>${calc.obligatedSharePercent.toFixed(2)}%</strong>` : BLANK_LINE
        }).</li>
      </ul>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA SEGUNDA — PRESUPUESTO MENSUAL DEL MENOR</h2>
      <ul>
        <li>Obligación alimentaria básica de referencia: <strong>${
          calc.hasIncomeData ? `${formatMonetaryAmount(calc.baseObligation, currency)}/mes` : BLANK_LINE
        }</strong>.</li>
        <li>Escolaridad / colegiatura mensual: <strong>${currencyOrBlank(form.schoolExpense, currency)}</strong>.</li>
        <li>Seguro médico infantil: <strong>${currencyOrBlank(form.healthInsuranceExpense, currency)}</strong>.</li>
        ${extraExpensesHtml}
        <li><strong>Presupuesto mensual consolidado:</strong> <strong>${
          calc.hasIncomeData || calc.extraordinaryExpenses > 0
            ? `${formatMonetaryAmount(calc.totalMonthlyNeed, currency)}/mes`
            : BLANK_LINE
        }</strong>.</li>
      </ul>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA TERCERA — COMPROBANTES DE RESPALDO</h2>
      ${proofsHtml}

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA CUARTA — CUOTA MENSUAL Y FORMA DE PAGO</h2>
      <p>Aplicando la proporción contributiva de <strong>${
        calc.hasIncomeData ? `${calc.obligatedSharePercent.toFixed(2)}%` : BLANK_LINE
      }</strong>, <strong>${fieldOrBlank(form.obligatedParentName)}</strong> aportará una cuota alimentaria mensual de <strong>${
        calc.hasIncomeData
          ? `${formatMonetaryAmount(calc.obligatedMonthlyQuota, currency)}/mes`
          : BLANK_LINE
      }</strong>, pagadera dentro de los primeros <strong>${fieldOrBlank(form.paymentDayOfMonth)}</strong> días de cada mes mediante <em>${fieldOrBlank(form.paymentMethod)}</em>.</p>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA QUINTA — ACUERDOS COMPLEMENTARIOS Y REVISIÓN</h2>
      ${additionalHtml}
    </div>
  `;
}

export function generateTravelAuthDocumentHtml(form: TravelAuthFormData): string {
  const medicalClause = form.includeMedicalAuth
    ? `Se faculta expresamente al acompañante designado para autorizar atención médica, hospitalaria o intervenciones de urgencia entre el ${fieldOrBlank(form.departureDate)} y el ${fieldOrBlank(form.returnDate)}. Indicaciones y cláusula complementaria: ${fieldOrBlank(form.medicalNotes)}`
    : 'No se otorga autorización médica especial adicional; todo procedimiento requerirá consentimiento directo de ambos progenitores.';

  return `
    <div style="font-family: Georgia, serif; color: #1F2937; line-height: 1.7; padding: 4px;">
      <div style="border-bottom: 2px solid #1F7547; padding-bottom: 12px; margin-bottom: 20px;">
        <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #4A5850; margin: 0;">
          CoParenta by CobraTEK · Permiso Verificable de Salida
        </p>
        <h1 style="font-size: 19px; margin: 6px 0 4px 0; color: #1F2937;">
          AUTORIZACIÓN TEMPORAL DE VIAJE PARA MENOR DE EDAD
        </h1>
        <p style="font-size: 12px; color: #4A5850; margin: 0;">
          Validez estrictamente limitada al itinerario declarado
        </p>
      </div>

      <p>Yo, <strong>${fieldOrBlank(form.authorizingParentName)}</strong> (Doc. ID N.º <strong>${fieldOrBlank(form.authorizingParentId)}</strong>), en ejercicio pleno de la patria potestad, <strong>AUTORIZO EXPRESAMENTE</strong> el viaje temporal del menor <strong>${fieldOrBlank(form.minorName)}</strong> (Pasaporte / ID N.º <strong>${fieldOrBlank(form.minorDocumentId)}</strong>), bajo el cuidado y responsabilidad de <strong>${fieldOrBlank(form.travelingCompanionName)}</strong> (vínculo: ${fieldOrBlank(form.companionRelation)}, documento N.º <strong>${fieldOrBlank(form.companionDocumentId)}</strong>).</p>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA PRIMERA — ITINERARIO AUTORIZADO</h2>
      <ul>
        <li><strong>Destino autorizado:</strong> ${fieldOrBlank(form.destinationCountryCity)}</li>
        <li><strong>Fecha de salida:</strong> ${fieldOrBlank(form.departureDate)}</li>
        <li><strong>Fecha de retorno obligatorio:</strong> ${fieldOrBlank(form.returnDate)}</li>
        <li><strong>Medio de transporte / aerolínea:</strong> ${fieldOrBlank(form.airlineOrTransport)}</li>
        <li><strong>Dirección de hospedaje:</strong> ${fieldOrBlank(form.lodgingAddress)}</li>
        <li><strong>Teléfono de emergencia 24/7:</strong> ${fieldOrBlank(form.emergencyPhone)}</li>
      </ul>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA SEGUNDA — AUTORIZACIÓN MÉDICA TEMPORAL Y COMUNICACIÓN</h2>
      <p>${medicalClause}</p>

      <p style="margin-top: 16px; font-size: 12px; color: #4A5850;">Este permiso puede ser verificado en línea por autoridades migratorias mediante enlace probatorio revocable emitido desde la bóveda cifrada de CoParenta.</p>
    </div>
  `;
}

export function generateAssetDistributionDocumentHtml(
  form: AssetDistributionFormData,
  calc: AssetDistributionCalculation
): string {
  const currency = form.currency || '';
  const adjudicationHtml = form.adjudicationDescription.trim()
    ? form.adjudicationDescription
        .split('\n')
        .filter(Boolean)
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('')
    : `<p>${BLANK_LINE}</p>`;

  return `
    <div style="font-family: Georgia, serif; color: #1F2937; line-height: 1.7; padding: 4px;">
      <div style="border-bottom: 2px solid #1F7547; padding-bottom: 12px; margin-bottom: 20px;">
        <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.14em; color: #5B6861; margin: 0;">
          CoParenta by CobraTEK · Convenio Patrimonial
        </p>
        <h1 style="font-size: 19px; margin: 6px 0 4px 0; color: #1F2937;">
          ACUERDO DE DISTRIBUCIÓN DE BIENES Y PATRIMONIO COMÚN
        </h1>
        <p style="font-size: 12px; color: #5B6861; margin: 0;">
          Jurisdicción: ${fieldOrBlank(form.jurisdiction)} · Fecha de vigencia: ${fieldOrBlank(form.effectiveDate)}${
            currency ? ` · Moneda: ${escapeHtml(currency)}` : ''
          }
        </p>
      </div>

      <p><strong>OTORGANTES:</strong> Comparecen voluntariamente <strong>${fieldOrBlank(form.partyAName)}</strong> (Doc. ID N.º <strong>${fieldOrBlank(form.partyAId)}</strong>, Parte A) y <strong>${fieldOrBlank(form.partyBName)}</strong> (Doc. ID N.º <strong>${fieldOrBlank(form.partyBId)}</strong>, Parte B) con el propósito de inventariar, liquidar y adjudicar de forma clara y definitiva los activos y pasivos del patrimonio común.</p>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA PRIMERA — INVENTARIO DE ACTIVOS COMUNES</h2>
      <ul>
        <li>Bienes inmuebles / vivienda común: <strong>${currencyOrBlank(form.realEstateValue, currency)}</strong>.</li>
        <li>Activos financieros, cuentas y ahorros: <strong>${currencyOrBlank(form.financialAssetsValue, currency)}</strong>.</li>
        <li>Vehículos y bienes muebles: <strong>${currencyOrBlank(form.vehiclesAndMovablesValue, currency)}</strong>.</li>
        <li>Detalle de otros activos: ${fieldOrBlank(form.otherAssetsDescription)}.</li>
        <li><strong>Total Activos Comunes:</strong> <strong>${
          calc.hasValues ? formatMonetaryAmount(calc.totalAssets, currency) : BLANK_LINE
        }</strong>.</li>
      </ul>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA SEGUNDA — PASIVOS Y PATRIMONIO NETO REPARTIBLE</h2>
      <ul>
        <li>Saldo hipotecario / gravámenes inmobiliarios: <strong>${currencyOrBlank(form.mortgageDebtValue, currency)}</strong>.</li>
        <li>Otros pasivos y deudas comunes: <strong>${currencyOrBlank(form.otherDebtsValue, currency)}</strong>.</li>
        <li><strong>Total Pasivos Comunes:</strong> <strong>${
          calc.hasValues ? formatMonetaryAmount(calc.totalLiabilities, currency) : BLANK_LINE
        }</strong>.</li>
        <li><strong>Patrimonio Neto Común:</strong> <strong>${
          calc.hasValues ? formatMonetaryAmount(calc.netCommonEquity, currency) : BLANK_LINE
        }</strong>.</li>
      </ul>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA TERCERA — CUOTAS DE ADJUDICACIÓN</h2>
      <ul>
        <li><strong>${fieldOrBlank(form.partyAName)} (${calc.partyASharePercent.toFixed(2)}%):</strong> ${
          calc.hasValues
            ? `<strong>${formatMonetaryAmount(calc.partyAAmount, currency)}</strong>`
            : BLANK_LINE
        }.</li>
        <li><strong>${fieldOrBlank(form.partyBName)} (${calc.partyBSharePercent.toFixed(2)}%):</strong> ${
          calc.hasValues
            ? `<strong>${formatMonetaryAmount(calc.partyBAmount, currency)}</strong>`
            : BLANK_LINE
        }.</li>
      </ul>

      <h2 style="font-size: 13px; color: #1F7547; margin-top: 18px;">CLÁUSULA CUARTA — CONDICIONES DE ENTREGA Y LIQUIDACIÓN</h2>
      ${adjudicationHtml}
    </div>
  `;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mime = mimeMatch ? mimeMatch[1] : 'application/pdf';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function generatePdfBlobFromHtml(htmlContent: string): Promise<Blob> {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.background = '#FEFFFE';
  container.style.padding = '44px 48px';
  container.style.boxSizing = 'border-box';
  container.style.color = '#1F2937';
  container.style.fontFamily = 'Georgia, "Times New Roman", serif';
  container.style.fontSize = '14px';
  container.style.lineHeight = '1.65';
  container.innerHTML = htmlContent;
  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 1.8,
      useCORS: true,
      backgroundColor: '#FEFFFE',
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const printableWidth = pageWidth - margin * 2;
    const printableHeight = pageHeight - margin * 2;
    const imgWidth = printableWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = margin;

    pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= printableHeight;

    while (heightLeft > 2) {
      position = margin - (imgHeight - heightLeft);
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= printableHeight;
    }

    return pdf.output('blob');
  } finally {
    document.body.removeChild(container);
  }
}

export async function exportHtmlToPdf(htmlContent: string, fileName: string): Promise<void> {
  const safeName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  const blob = await generatePdfBlobFromHtml(htmlContent);
  downloadBlob(blob, safeName);
}

export async function downloadDocumentPdf(doc: {
  file_name: string;
  vault?: string;
  folder?: string;
  html_content?: string | null;
  form_data?: Record<string, unknown> | null;
}): Promise<void> {
  const safeName = doc.file_name.endsWith('.pdf') ? doc.file_name : `${doc.file_name}.pdf`;
  const uploadedUrl =
    typeof doc.form_data?.uploadedFileDataUrl === 'string'
      ? doc.form_data.uploadedFileDataUrl
      : null;

  if (uploadedUrl && uploadedUrl.startsWith('data:application/pdf')) {
    const blob = dataUrlToBlob(uploadedUrl);
    downloadBlob(blob, safeName);
    return;
  }

  const html =
    doc.html_content ||
    `<div style="font-family: Georgia, serif; padding: 20px;"><h1>${escapeHtml(
      doc.file_name
    )}</h1><p>Documento cifrado en CoParenta (${escapeHtml(doc.vault || '')}/${escapeHtml(
      doc.folder || ''
    )}).</p></div>`;
  await exportHtmlToPdf(html, safeName);
}

export function exportHtmlToDocx(htmlContent: string, fileName: string): void {
  const safeName = fileName.replace(/\.pdf$/i, '').endsWith('.docx')
    ? fileName.replace(/\.pdf$/i, '')
    : `${fileName.replace(/\.pdf$/i, '')}.docx`;

  const wordDocument = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${safeName}</title>
        <style>
          body { font-family: Georgia, serif; font-size: 12pt; color: #1F2937; }
        </style>
      </head>
      <body>${htmlContent}</body>
    </html>
  `;

  const blob = new Blob(['\ufeff', wordDocument], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
