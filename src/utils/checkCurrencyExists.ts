import Currency from '../models/Currency';
import exactCaseInsensitive from './exactCaseInsensitive';
import { CURRENCY_RATE_SOURCE } from '../constants/api';

const checkCurrencyExists = async (currenyName: string) => {
  if (currenyName === 'usd') {
    return {
      name: 'usd',
      rate: 1,
    };
  }

  const existingCurrency = await Currency.findOne({
    name: exactCaseInsensitive(currenyName),
    rateSource: CURRENCY_RATE_SOURCE,
  });

  if (!existingCurrency) {
    return null;
  }

  return existingCurrency;
};

export default checkCurrencyExists;
