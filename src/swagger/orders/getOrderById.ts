/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Show an order and its payment options.
 *     tags: [Orders]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         description: Order ID
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *           example: "507f1f77bcf86cd799439011"
 *
 *     responses:
 *       200:
 *         description: Order found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order
 *                 result:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                         pattern: '^[0-9a-fA-F]{24}$'
 *                       amount:
 *                         type: string
 *                         description: Converted order amount in USD.
 *                         example: "2.0400"
 *                       initialAmount:
 *                         type: string
 *                         description: Original total in units of 10^-7 of the selected currency.
 *                         example: "20000000"
 *                       currency:
 *                         type: string
 *                         example: usd
 *                       memo:
 *                         type: string
 *                       expiredTimestamp:
 *                         type: integer
 *                         description: Unix timestamp in milliseconds.
 *                       isTransfer:
 *                         type: boolean
 *                       payerEmail:
 *                         type: string
 *                         format: email
 *                       redirectUrl:
 *                         type: string
 *                         format: uri
 *                         example: "https://myshop.biz/123"
 *                       user:
 *                         type: [object, "null"]
 *                         example: {
 *                           name: "MyShop",
 *                           logo: "https://bing.com/1.jpg"
 *                         }
 *                       status:
 *                         type: string
 *                         example: pending
 *                         enum:
 *                           - pending
 *                           - completed
 *                           - expired
 *                           - cancelled
 *                       products:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             name:
 *                               type: string
 *                             logo:
 *                               type: string
 *                             amount:
 *                               type: string
 *                             count:
 *                               type: integer
 *                       transaction:
 *                         type: [object, "null"]
 *                         description: The recorded payment, or null if there is no recorded payment.
 *                         properties:
 *                           hash:
 *                             type: string
 *                           successful:
 *                             type: boolean
 *                           amount:
 *                             type: string
 *                           submittedAt:
 *                             type: integer
 *                           token:
 *                             type: [object, "null"]
 *                       tokens:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             amount:
 *                               type: string
 *                             initialAmount:
 *                               type: string
 *                             token:
 *                               type: [object, "null"]
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                       updatedAt:
 *                         type: string
 *                         format: date-time
 *
 *       400:
 *         description: Invalid order ID.
 *       404:
 *         description: Order not found.
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *                 type: object
 *                 properties:
 *                   message:
 *                     type: string
 *                     example: Failed to get payment
 */
