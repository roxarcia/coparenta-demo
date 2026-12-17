/**
 * CoParenta by CobraTEK — Componente: CurrencyInput
 * Campo tipo moneda con 2 decimales y separadores de miles (sin asumir dólares).
 * Si el usuario ingresa letras, símbolos o negativos, muestra borde rojo y explicación
 * clara debajo del campo sin ocultar silenciosamente el error.
 */

import React, { useEffect, useState } from 'react';
import { normalizeCurrencyNumber, validateCurrencyValue } from '../utils/fieldValidation';

interface CurrencyInputProps {
  id: string;
  value: string;
  currency?: string;
  onChange: (value: string) => void;
  required?: boolean;
  ariaLabel?: string;
}

function formatWithDecimals(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (validateCurrencyValue(trimmed)) return raw;
  const num = Number(normalizeCurrencyNumber(trimmed));
  if (Number.isNaN(num)) return raw;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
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

  const error = validateCurrencyValue(value);

  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(formatWithDecimals(value));
    }
  }, [value, isFocused]);

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDisplayValue(raw);
    const err = validateCurrencyValue(raw);
    if (!err && raw.trim()) {
      onChange(normalizeCurrencyNumber(raw));
    } else {
      onChange(raw);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    const raw = e.currentTarget.value.trim();
    if (!raw) {
      setDisplayValue('');
      onChange('');
      return;
    }
    const err = validateCurrencyValue(raw);
    if (err) {
      setDisplayValue(raw);
      onChange(raw);
      return;
    }
    const num = Number(normalizeCurrencyNumber(raw));
    const fixed = num.toFixed(2);
    onChange(fixed);
    setDisplayValue(formatWithDecimals(fixed));
  };

  const errorId = `${id}-error`;

  return (
    <div>
      <div className="relative flex items-center">
        {currency && (
          <span
            className={`pointer-events-none absolute left-3 select-none text-xs font-bold ${
              error ? 'text-rose-700' : 'text-brand-pine'
            }`}
          >
            {currency}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          required={required}
          aria-label={ariaLabel}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          value={displayValue}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="0.00"
          className={`w-full rounded-xl border bg-brand-white py-2 text-right font-mono text-sm tabular-nums text-neutral-900 placeholder:text-brand-steel/50 focus:outline-none ${
            error
              ? 'border-rose-500 ring-1 ring-rose-200 focus:border-rose-600'
              : 'border-brand-silver focus:border-brand-pine'
          } ${currency ? 'pl-14 pr-3.5' : 'px-3.5'}`}
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-[11px] font-medium text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
};
