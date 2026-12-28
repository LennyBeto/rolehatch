// frontend/lib/salary.ts
// Display only: finds a salary range written inside a job description, for
// listings that have no structured salary_min / salary_max.

const CODES = "USD|CAD|AUD|NZD|SGD|HKD|GBP|EUR|CHF|SEK|NOK|DKK|PLN|BRL|MXN|INR|KES|NGN|ZAR|GHS|EGP|RWF|UGX|TZS";
const CURRENCY = `(?:(?:US|CA|AU|NZ|HK|SG|C|A|R)\\$|[$£€₦₹]|\\b(?:${CODES}|KSh)(?![A-Za-z]))`;
const AMOUNT = "\\d{1,3}(?:[,. ]\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?";
const SIDE = `(${CURRENCY})?\\s?(${AMOUNT})(?:\\s?([kK])(?![A-Za-z]))?(?:\\s?(${CURRENCY}))?`;
const RANGE = new RegExp(`${SIDE}\\s*(?:-|–|—|\\bto\\b|\\band\\b)\\s*${SIDE}`, "g");

const PAY_CONTEXT = /salary|compensation|\bpay\b|\bbase\b|\bOTE\b|\bwage|stipend|\brate\b|\bearn/i;

const PERIODS: [RegExp, string][] = [
  [/^\W{0,3}(?:(?:per|an|a|\/)\s*(?:hour|hr)\b|hourly)/i, "/hr"],
  [/^\W{0,3}(?:(?:per|a|\/)\s*day\b|daily)/i, "/day"],
  [/^\W{0,3}(?:(?:per|a|\/)\s*week\b|weekly)/i, "/wk"],
  [/^\W{0,3}(?:(?:per|a|\/)\s*(?:month|mo)\b|monthly)/i, "/month"],
  [/^\W{0,3}(?:(?:per|a|\/)\s*(?:year|yr|annum)\b|annual|yearly)/i, "/yr"],
];

const SINGLE = new RegExp(SIDE, "g");
const SINGLE_CONTEXT = /(?:salary|base pay|\bpay\b|compensation)(?:\s+(?:is|of|up to|from|starting at))?\W{0,5}$/i;

// These currencies have large nominal values, so "150,000" is usually monthly pay
const LARGE_VALUE_CODES = /^(?:KES|KSh|NGN|₦|INR|₹|UGX|TZS|RWF)/;

// The period written after the amount wins, then one named just before it.
// With neither, it is inferred from the size of the amount.
function periodFor(after: string, before: string, symbol: string, low: number): string {
  const stated = PERIODS.find(([pattern]) => pattern.test(after))?.[1];
  if (stated) return stated;
  const lead = before.slice(-60);
  if (/hourly/i.test(lead)) return "/hr";
  if (/monthly|per month/i.test(lead)) return "/month";
  if (/annual|yearly|per (?:year|annum)/i.test(lead)) return "/yr";
  const yearlyFrom = LARGE_VALUE_CODES.test(symbol) ? 1_000_000 : 20_000;
  return low >= yearlyFrom ? "/yr" : "/month";
}

function toNumber(raw: string): number {
  // "120,000", "120.000" and "120 000" are all thousands; "45.50" is a decimal
  return Number(raw.replace(/[,. ](?=\d{3}(?!\d))/g, ""));
}

function symbolFor(first?: string, second?: string): string | null {
  const tokens = [first, second].filter(Boolean) as string[];
  if (tokens.length === 0) return null;
  // A code such as CAD is more precise than a bare "$"
  const token = tokens.find((t) => /^[A-Za-z]{3}$/.test(t)) ?? tokens[0];
  const known: Record<string, string> = {
    USD: "$", US$: "$", GBP: "£", EUR: "€", CAD: "CA$", C$: "CA$",
    AUD: "AU$", A$: "AU$", NGN: "₦", INR: "₹", KSh: "KES",
  };
  const symbol = known[token] ?? token;
  return /[A-Za-z]$/.test(symbol) ? `${symbol} ` : symbol;
}

function compact(value: number): string {
  return value >= 1000 ? `${Math.round(value / 100) / 10}k` : `${value}`;
}

export function salaryFromDescription(description: string | null): string | null {
  if (!description) return null;

  for (const m of description.matchAll(RANGE)) {
    const [match, c1, a1, k1, c2, c3, a2, k2, c4] = m;
    const symbol = symbolFor(c1 ?? c3, c4 ?? c2);
    if (!symbol) continue; // "3 - 5 years" has no currency

    let low = toNumber(a1);
    let high = toNumber(a2);
    if ((k1 || k2) && low < 1000) low *= 1000;
    if ((k1 || k2) && high < 1000) high *= 1000;

    const start = m.index ?? 0;
    const after = description.slice(start + match.length, start + match.length + 24);
    // Funding and revenue figures ("$10 - $20 million") are not pay
    if (/^\s?(?:m|mm|bn|b|million|billion)\b/i.test(after)) continue;

    const stated = PERIODS.find(([pattern]) => pattern.test(after))?.[1];
    const before = description.slice(Math.max(0, start - 160), start);
    if (!stated && !PAY_CONTEXT.test(before)) continue;

    const period = periodFor(after, before, symbol, low);
    const floor = period === "/hr" ? 3 : period === "/yr" ? 1000 : 50;
    if (low < floor || high <= low || high / low > 5) continue;

    return `${symbol}${compact(low)} – ${symbol}${compact(high)}${period}`;
  }

  // A single figure counts only when a pay word sits right before it
  for (const m of description.matchAll(SINGLE)) {
    const [match, c1, amount, k, c2] = m;
    const symbol = symbolFor(c1, c2);
    if (!symbol) continue;

    const start = m.index ?? 0;
    const before = description.slice(Math.max(0, start - 60), start);
    if (!SINGLE_CONTEXT.test(before)) continue;

    const value = toNumber(amount) * (k ? 1000 : 1);
    const after = description.slice(start + match.length, start + match.length + 24);
    if (/^\s?(?:m|mm|bn|b|million|billion)\b/i.test(after)) continue;

    const period = periodFor(after, before, symbol, value);
    if (value < (period === "/hr" ? 3 : 100)) continue;

    const upTo = /up to\W{0,5}$/i.test(before) ? "Up to " : "";
    return `${upTo}${symbol}${compact(value)}${period}`;
  }

  return null;
}