const KEEP_MS = 6 * 3600 * 1000;
const RETRY_MS = 10 * 60 * 1000;
let known = null;
let nextTry = 0;

/** So'm in a dollar from the Central Bank's answer, or null if it makes no sense. */
export function readRate(data) {
  const usd = Array.isArray(data) ? data.find((c) => c?.Ccy === 'USD') : null;
  const rate = Number(usd?.Rate) / Number(usd?.Nominal);
  return rate > 1000 && rate < 1e6 ? rate : null;
}

/**
 * The Central Bank of Uzbekistan's dollar rate, or null if it was never reached.
 * The menu must open without it, so a failure keeps the last known rate.
 */
export async function dollarRate() {
  if (Date.now() < nextTry) return known;
  nextTry = Date.now() + RETRY_MS;
  try {
    const response = await fetch('https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/', { signal: AbortSignal.timeout(2000) });
    const rate = readRate(await response.json());
    if (rate) {
      known = rate;
      nextTry = Date.now() + KEEP_MS;
    }
  } catch (error) {
    console.error('Dollar kursi olinmadi:', error.message);
  }
  return known;
}
