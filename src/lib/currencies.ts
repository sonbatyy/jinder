/**
 * Currencies a salary can be quoted in.
 *
 * Both sides pick one, and neither is converted: a band in EGP is compared
 * against an expectation in EGP. Converting would need a live rate and would
 * quietly turn a stated number into an estimate, so the scoring engine only
 * compares like with like and treats a currency mismatch as unknown.
 */
export const CURRENCIES = [
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "USD", symbol: "$", label: "US dollar" },
  { code: "GBP", symbol: "£", label: "British pound" },
  { code: "EGP", symbol: "E£", label: "Egyptian pound" },
  { code: "AED", symbol: "AED", label: "UAE dirham" },
  { code: "SAR", symbol: "SAR", label: "Saudi riyal" },
  { code: "CHF", symbol: "CHF", label: "Swiss franc" },
  { code: "SEK", symbol: "kr", label: "Swedish krona" },
  { code: "NOK", symbol: "kr", label: "Norwegian krone" },
  { code: "DKK", symbol: "kr", label: "Danish krone" },
  { code: "PLN", symbol: "zł", label: "Polish zloty" },
  { code: "CZK", symbol: "Kč", label: "Czech koruna" },
  { code: "TRY", symbol: "₺", label: "Turkish lira" },
  { code: "CAD", symbol: "C$", label: "Canadian dollar" },
  { code: "AUD", symbol: "A$", label: "Australian dollar" },
  { code: "NZD", symbol: "NZ$", label: "New Zealand dollar" },
  { code: "INR", symbol: "₹", label: "Indian rupee" },
  { code: "SGD", symbol: "S$", label: "Singapore dollar" },
  { code: "JPY", symbol: "¥", label: "Japanese yen" },
  { code: "ZAR", symbol: "R", label: "South African rand" },
  { code: "NGN", symbol: "₦", label: "Nigerian naira" },
  { code: "KES", symbol: "KSh", label: "Kenyan shilling" },
  { code: "BRL", symbol: "R$", label: "Brazilian real" },
  { code: "MXN", symbol: "MX$", label: "Mexican peso" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

const BY_CODE = new Map(CURRENCIES.map((c) => [c.code, c]));

export function currencySymbol(code: string) {
  return BY_CODE.get(code as CurrencyCode)?.symbol ?? code;
}

/** "€70,000 to 90,000", or "from €70,000" when only a floor is set. */
export function formatSalary(
  min: number | null | undefined,
  max: number | null | undefined,
  code = "EUR",
) {
  const sym = currencySymbol(code);
  if (min == null && max == null) return "Not stated";
  if (min != null && max != null) return `${sym}${min.toLocaleString()} to ${max.toLocaleString()}`;
  if (min != null) return `from ${sym}${min.toLocaleString()}`;
  return `up to ${sym}${max!.toLocaleString()}`;
}
