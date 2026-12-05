/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';

export type CurrencyCode = 'NGN' | 'USD' | 'EUR';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  label: string;
  note: string;
  locale: string;
  /** Conversion multiplier from base NGN plan to target currency */
  rateFromNgn: number;
}

export const CURRENCY_STORAGE_KEY = '7even_currency';
export const CURRENCY_EVENT = '7even-currency';

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  {
    code: 'NGN',
    symbol: '₦',
    label: 'Nigerian Naira',
    note: 'Traditional base plan',
    locale: 'en-NG',
    rateFromNgn: 1,
  },
  {
    code: 'USD',
    symbol: '$',
    label: 'United States Dollar',
    note: 'Converted from NGN',
    locale: 'en-US',
    rateFromNgn: 1 / 1600,
  },
  {
    code: 'EUR',
    symbol: '€',
    label: 'Euro',
    note: 'Converted from NGN',
    locale: 'en-IE',
    rateFromNgn: 1 / 1720,
  },
];

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyOption> = {
  NGN: CURRENCY_OPTIONS[0],
  USD: CURRENCY_OPTIONS[1],
  EUR: CURRENCY_OPTIONS[2],
};

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return value === 'NGN' || value === 'USD' || value === 'EUR';
}

export function getSelectedCurrency(): CurrencyCode {
  if (typeof window === 'undefined') return 'NGN';
  try {
    const stored = localStorage.getItem(CURRENCY_STORAGE_KEY);
    return isCurrencyCode(stored) ? stored : 'NGN';
  } catch {
    return 'NGN';
  }
}

export function setSelectedCurrency(currency: CurrencyCode) {
  if (!isCurrencyCode(currency) || typeof window === 'undefined') return;
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
  } catch {
    /* ignore storage errors */
  }
  window.dispatchEvent(new CustomEvent<CurrencyCode>(CURRENCY_EVENT, { detail: currency }));
}

export function useCurrency(): [CurrencyCode, (next: CurrencyCode) => void] {
  const [currency, setCurrency] = useState<CurrencyCode>(() => getSelectedCurrency());

  useEffect(() => {
    const sync = () => setCurrency(getSelectedCurrency());
    window.addEventListener(CURRENCY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CURRENCY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return [currency, setSelectedCurrency];
}

export function convertFromNgn(amountInNgn: number, targetCurrency?: CurrencyCode): number {
  const safeAmount = Number.isFinite(Number(amountInNgn)) ? Number(amountInNgn) : 0;
  const code = targetCurrency && isCurrencyCode(targetCurrency) ? targetCurrency : getSelectedCurrency();
  const meta = CURRENCY_MAP[code];
  return safeAmount * meta.rateFromNgn;
}

export const formatCurrency = (amount: number, overrideCurrency?: CurrencyCode) => {
  const code =
    overrideCurrency && isCurrencyCode(overrideCurrency)
      ? overrideCurrency
      : getSelectedCurrency();
  const meta = CURRENCY_MAP[code];
  const converted = convertFromNgn(amount, code);
  const showDecimals = code !== 'NGN' && converted > 0 && converted < 100 && Math.abs(converted % 1) >= 0.01;

  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(converted);
};

export const formatBaseNgn = (amount: number) => formatCurrency(amount, 'NGN');

export const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
