/**
 * @swagger
 * /orders/{id}:
 *   delete:
 *     summary: Cancel a pending order.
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
 *         description: Accepted. Only pending orders are updated.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                     type: string
 *                     example: Order has been cancelled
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
 */
