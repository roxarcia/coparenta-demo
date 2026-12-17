/**
 * CoParenta by CobraTEK — Validaciones en línea para campos numéricos, moneda y teléfono.
 * Devuelve un mensaje breve en español cuando el valor es inválido (o null si es válido/vacío).
 */

export function normalizeCurrencyNumber(raw: string): string {
  const trimmed = raw.trim();
  const withoutThousands = trimmed.replace(/,(?=\d{3}(?:[.,]|$))/g, '');
  return withoutThousands.replace(/,/g, '.');
}

export function validateCurrencyValue(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('-')) {
    return 'El monto no puede ser negativo.';
  }
  if (/[^0-9.,]/.test(trimmed)) {
    return 'Ingresa solo números (sin letras ni símbolos).';
  }
  const normalized = normalizeCurrencyNumber(trimmed);
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return 'Usa un monto válido con máximo 2 decimales.';
  }
  const num = Number(normalized);
  if (Number.isNaN(num) || num < 0) {
    return 'Ingresa un monto numérico válido.';
  }
  return null;
}

export function validateIntegerRange(
  raw: string,
  min: number,
  max: number,
  label: string
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('-')) {
    return `${label} no puede ser negativo.`;
  }
  if (/[^\d]/.test(trimmed)) {
    return 'Ingresa solo números enteros (sin letras ni símbolos).';
  }
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < min || num > max) {
    return `${label} debe estar entre ${min} y ${max}.`;
  }
  return null;
}

export function validateDecimalRange(
  raw: string,
  min: number,
  max: number,
  label: string
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('-')) {
    return `${label} no puede ser negativo.`;
  }
  if (/[^0-9.,]/.test(trimmed)) {
    return 'Ingresa solo números (sin letras ni símbolos).';
  }
  const normalized = trimmed.replace(/,/g, '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return 'Ingresa un número válido con máximo 2 decimales.';
  }
  const num = Number(normalized);
  if (Number.isNaN(num) || num < min || num > max) {
    return `${label} debe estar entre ${min} y ${max}.`;
  }
  return null;
}

export function validatePhoneValue(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/[^0-9+\-()\s]/.test(trimmed)) {
    return 'Ingresa solo números y signos telefónicos (+, -, espacios).';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7) {
    return 'Ingresa un teléfono válido de al menos 7 dígitos.';
  }
  return null;
}
