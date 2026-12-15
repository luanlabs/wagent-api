import { RequestHandler } from 'express';

import envs from '../../config/envs';
import Method from '../../utils/Method';
import { IUser } from '../../models/User';
import { DECIMALS } from '../../constants/api';
import saveOrder from '../../utils/orders/saveOrder';
import authorizationMiddleware from '../../middlewares/authorizationMiddleware';

const createTestOrderHandler: RequestHandler[] = [
  authorizationMiddleware,
  async (req, res): Promise<void> => {
    const user = req.user as IUser;

    if (!Method.toString(user.methods).includes('single')) {
      res.status(400).j({ message: 'Enable Single Payment in Settings to create a test payment.' });

      return;
    }

    const { FRONTEND_URL } = envs();
    const unitPrice = 1;
    const count = 2;
    const total = unitPrice * count;

    await saveOrder(
      res,
      {
        initialAmount: String(total * 10 ** DECIMALS),
        amount: total.toFixed(4),
        redirectUrl: new URL('/dashboard', FRONTEND_URL).href,
        user: user._id,
        currency: 'usd',
        products: [{ name: 'Test Product', count, amount: String(unitPrice * 10 ** DECIMALS) }],
      },
      'xlm',
    );
  },
];

export default createTestOrderHandler;
