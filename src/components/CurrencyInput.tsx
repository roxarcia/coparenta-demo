/**
 * CoParenta by CobraTEK — Componente: CurrencyInput
 * Campo numérico tipo moneda con decimales (2 decimales al perder foco, separador de miles)
 * sin asumir dólares ni ninguna divisa fija.
 */

import React, { useEffect, useState } from 'react';

interface CurrencyInputProps {
  id: string;
  value: string;
  currency?: string;
  onChange: (rawNumericString: string) => void;
  required?: boolean;
  ariaLabel?: string;
}

function formatWithDecimals(raw: string): string {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (Number.isNaN(num)) return '';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function sanitizeInput(input: string): string {
  // Elimina comas de miles (ej. 100,000.00 -> 100000.00), permite decimal con punto o coma y máx. 2 decimales
  const withoutThousands = input.replace(/,(?=\d{3}(?:[.,]|$))/g, '');
  const normalized = withoutThousands.replace(/,/g, '.').replace(/[^\d.]/g, '');
  const parts = normalized.split('.');
  if (parts.length === 1) {
    return parts[0];
  }
  const intPart = parts[0];
  const decPart = parts.slice(1).join('').slice(0, 2);
  return `${intPart}.${decPart}`;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  id,
  value,
  currency,
  onChange,
  required,
  ariaLabel,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState(() => formatWithDecimals(value));

  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(formatWithDecimals(value));
    }
  }, [value, isFocused]);

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = sanitizeInput(e.target.value);
    setDisplayValue(sanitized);
    onChange(sanitized);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    const cleaned = sanitizeInput(e.currentTarget.value).trim();
    if (!cleaned) {
      setDisplayValue('');
      onChange('');
      return;
    }
    const num = Number(cleaned);
    if (Number.isNaN(num) || num < 0) {
      setDisplayValue('');
      onChange('');
      return;
    }
    const fixed = num.toFixed(2);
    onChange(fixed);
    setDisplayValue(formatWithDecimals(fixed));
  };

  return (
    <div className="relative flex items-center">
      {currency && (
        <span className="pointer-events-none absolute left-3 select-none text-xs font-bold text-brand-pine">
          {currency}
        </span>
      )}
      <input
        id={id}
        type="text"
        inputMode="decimal"
        required={required}
        aria-label={ariaLabel}
        value={displayValue}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder="0.00"
        className={`w-full rounded-xl border border-brand-silver bg-brand-white py-2 text-right font-mono text-sm tabular-nums text-neutral-900 placeholder:text-brand-steel/50 focus:border-brand-pine ${
          currency ? 'pl-14 pr-3.5' : 'px-3.5'
        }`}
      />
    </div>
  );
};
