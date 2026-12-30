// Currency is an account-level label. Amounts are stored exactly as the user
// entered them; nothing here converts between currencies.

export type Currency = { code: string; name: string };

export const currencies: Currency[] = [
  { code: 'QAR', name: 'Qatari Riyal' },
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'PKR', name: 'Pakistani Rupee' },
  { code: 'SAR', name: 'Saudi Riyal' },
  { code: 'AED', name: 'UAE Dirham' },
];

export const CURRENCY_CODES = currencies.map((c) => c.code) as [string, ...string[]];

export function isSupportedCurrency(code: string): boolean {
  return CURRENCY_CODES.includes(code);
}

export function formatMoney(amount: number, currency = 'QAR'): string {
  const code = isSupportedCurrency(currency) ? currency : 'QAR';
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: code,
    currencyDisplay: 'code',
  })
    .format(amount)
    .replace(/\u00a0/g, ' ');
}

/** Plain grouped number with no symbol, for tight table columns. */
export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    amount,
  );
}
