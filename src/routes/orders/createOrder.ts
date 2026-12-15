import { z } from 'zod';
import { RequestHandler } from 'express';

import { IUser } from '../../models/User';
import { uint } from '../../utils/zodValidators';
import saveOrder from '../../utils/orders/saveOrder';
import apiKeyMiddleware from '../../middlewares/apiKeyMiddleware';
import checkCurrencyExists from '../../utils/checkCurrencyExists';
import convertCurrencyToUsd from '../../utils/convertCurrencyToUsd';
import validatorMiddleware from '../../middlewares/validatorMiddleware';

const bodySchema = z.object({
  products: z
    .array(
      z.object({
        count: uint('count'),
        amount: z.string(),
        logo: z.string().optional(),
        name: z.string({
          required_error: 'Product name is required',
          invalid_type_error: 'Product name must be a string',
        }),
      }),
    )
    .optional(),
  amount: uint('amount'),
  currency: z.string().optional(),
  redirectUrl: z
    .string({
      required_error: 'redirectUrl is required',
      invalid_type_error: 'redirectUrl must be a string',
    })
    .url({
      message: 'redirectUrl must be a valid URL',
    }),
});

const createOrderHandler: RequestHandler[] = [
  apiKeyMiddleware,
  validatorMiddleware({ body: bodySchema }),
  async (req, res) => {
    const { amount, products, currency, redirectUrl }: z.output<typeof bodySchema> = req.body;
    const initialAmount = String(amount);
    const selectedCurrency = currency ? currency.toLowerCase() : 'usd';
    const existingCurrency = await checkCurrencyExists(selectedCurrency);

    if (!existingCurrency) {
      return res.status(400).j({
        message: 'Failed to create order',
        error: {
          message: 'Currency does not exist',
          extras: selectedCurrency,
        },
      });
    }

    return saveOrder(res, {
      initialAmount,
      amount: convertCurrencyToUsd(initialAmount, existingCurrency.rate),
      redirectUrl,
      user: (req.user as IUser)._id,
      currency: selectedCurrency,
      products,
    });
  },
];

export default createOrderHandler;
