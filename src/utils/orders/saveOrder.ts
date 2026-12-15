import { Response } from 'express';

import Token from '../../models/Token';
import envs from '../../config/envs';
import createNewMemo from '../createNewMemo';
import getUserTokens from '../getUserTokens';
import OrderToken from '../../models/OrderToken';
import convertUsdToToken from '../convertUsdToToken';
import Order, { IOrder } from '../../models/Order';
import { FIFTEEN_MINUTES } from '../../constants/dates';

const saveOrder = async (
  res: Response,
  details: Pick<IOrder, 'initialAmount' | 'amount' | 'redirectUrl' | 'user' | 'currency' | 'products'>,
  tokenSymbol?: string,
): Promise<Response> => {
  const { PAYMENT_URL } = envs();
  const tokens = await getUserTokens(details.user);

  if (!tokenSymbol && !tokens.length) {
    return res.status(400).j({ message: 'No token has been added for the user' });
  }

  const order = new Order({
    ...details,
    status: 'pending',
    isTransfer: false,
    expiredTimestamp: Date.now() + FIFTEEN_MINUTES,
  });

  order.memo = createNewMemo(order._id.toString());

  const orderTokens = [];

  for (const tokenId of tokens) {
    const token = await Token.findOne({ _id: tokenId });

    if (!token || (tokenSymbol && token.symbol.toLowerCase() !== tokenSymbol)) {
      continue;
    }

    const amounts = await convertUsdToToken(token.symbol, details.amount);

    if (!amounts) {
      return res.status(400).j({ message: 'Exchange rate is unavailable for a selected token' });
    }

    orderTokens.push(
      new OrderToken({
        order: order._id.toString(),
        token: token._id.toString(),
        ...amounts,
      }),
    );
  }

  if (tokenSymbol && !orderTokens.length) {
    return res.status(400).j({ message: 'Enable XLM in Settings to create a test payment.' });
  }

  for (const orderToken of orderTokens) {
    await orderToken.save();
  }

  await order.save();

  return res.status(200).j({
    message: 'Order has been created',
    result: { id: order._id, url: `${PAYMENT_URL}/${order._id}` },
  });
};

export default saveOrder;
