/**
 * @swagger
 * /orders/:
 *   post:
 *     summary: Create an order and return its ID and payment URL.
 *     tags: [Orders]
 *     security:
 *       - apiKeyAuth: []
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, redirectUrl]
 *             properties:
 *               products:
 *                 type: array
 *                 description: Optional line items. They do not change the order total.
 *                 items:
 *                   type: object
 *                   required: [name, amount, count]
 *                   properties:
 *                     name:
 *                       type: string
 *                     logo:
 *                       type: string
 *                     amount:
 *                       type: string
 *                     count:
 *                       oneOf:
 *                         - type: integer
 *                           minimum: 0
 *                         - type: string
 *                           pattern: '^[0-9]+$'
 *               amount:
 *                 description: Total in units of 10^-7 of the selected currency. For example, 10000000 represents 1 USD when using USD.
 *                 oneOf:
 *                   - type: integer
 *                     minimum: 0
 *                   - type: string
 *                     pattern: '^[0-9]+$'
 *               currency:
 *                 type: string
 *                 default: usd
 *               redirectUrl:
 *                 type: string
 *                 format: uri
 *           example:
 *             amount: "20000000"
 *             currency: usd
 *             redirectUrl: https://shop.example.test/complete
 *             products:
 *               - name: Wood
 *                 logo: https://shop.example.test/wood.png
 *                 amount: "10000000"
 *                 count: 2
 *
 *     responses:
 *       200:
 *         description: Order has been created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order has been created
 *                 result:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       pattern: '^[0-9a-fA-F]{24}$'
 *                     url:
 *                       type: string
 *                       format: uri
 *
 *       400:
 *         description: Invalid request or API key, or unable to quote the order.
 *         content:
 *           application/json:
 *             schema:
 *                 type: object
 *                 properties:
 *                   message:
 *                     oneOf:
 *                       - type: string
 *                       - type: array
 *                         items:
 *                           type: object
 *                   error:
 *                     type: object
 *
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *                 type: object
 *                 properties:
 *                   message:
 *                     type: string
 */
