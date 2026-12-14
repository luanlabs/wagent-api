import BigNumber from 'bignumber.js';
import Currency from '../models/Currency';
import { CURRENCY_RATE_SOURCE } from '../constants/api';

const convertUsdToToken = async (name: string, usdAmount: string) => {
  const currency = await Currency.findOne({ name: name.toLowerCase(), rateSource: CURRENCY_RATE_SOURCE });

  if (!currency || !Number.isFinite(currency.rate) || currency.rate <= 0) {
    return;
  }

  const deduction = new BigNumber(usdAmount).multipliedBy(0.5).dividedBy(100);

  const amount = new BigNumber(usdAmount)
    .plus(deduction)
    .times(currency.rate)
    .toFixed(7);

  const initialAmount = new BigNumber(usdAmount).times(currency.rate).toFixed(7);

  return {
    amount,
    initialAmount,
    rateSource: CURRENCY_RATE_SOURCE,
  };
};

export default convertUsdToToken;
