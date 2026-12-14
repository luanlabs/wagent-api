import { COIN_GECKO_API } from '../constants/api';
import verifiedCurrencies, { vsCurrencies } from '../constants/verifiedCurrencies';

type Rates = Record<string, number>;

// Abort outbound rate requests that hang so the refresh loop can retry.
const REQUEST_TIMEOUT_MS = 10_000;

const fetchJson = async (url: string): Promise<unknown> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

  if (response.status >= 400) {
    throw new Error(`Failed to get currencies (HTTP ${response.status})`);
  }

  return response.json();
};

export const getCoinGeckoRates = async (): Promise<Rates> => {
  const reference = 'usd-coin';

  const result = (await fetchJson(
    `${COIN_GECKO_API}/simple/price?ids=${reference}&vs_currencies=usd,${vsCurrencies}`,
  )) as Partial<Record<string, Rates>>;

  const prices = result?.[reference];

  if (!prices || !Number.isFinite(prices.usd) || prices.usd <= 0) {
    throw new Error('CoinGecko did not return a valid USD reference price');
  }

  const rates: Rates = {};

  for (const currency of verifiedCurrencies) {
    const unitsPerUsd = prices[currency] / prices.usd;

    if (Number.isFinite(unitsPerUsd) && unitsPerUsd > 0) {
      rates[currency] = unitsPerUsd;
    }
  }

  return rates;
};

export default getCoinGeckoRates;
