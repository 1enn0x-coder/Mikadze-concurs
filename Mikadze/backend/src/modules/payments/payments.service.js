const ApiError = require("../../shared/ApiError");
const checkoutService = require("../checkout/checkout.service");
const demoPaymentProvider = require("./demoPaymentProvider");
const paymentsRepository = require("./payments.repository");
const inventoryService = require("../inventory/inventory.service");
const orderCreationService = require("../orders/orderCreation.service");

function normalizeMoney(value) {
  return Number(value || 0);
}

function normalizePaymentAttemptForResponse(paymentAttempt) {
  return {
    ...paymentAttempt,
    amount: normalizeMoney(paymentAttempt.amount),
  };
}

function normalizeCheckoutSessionForPaymentResponse(checkout) {
  return {
    ...checkout,
    delivery_price_gel: normalizeMoney(checkout.delivery_price_gel),
    subtotal_amount: normalizeMoney(checkout.subtotal_amount),
    discount_amount: normalizeMoney(checkout.discount_amount),
    total_amount: normalizeMoney(checkout.total_amount),
    is_expired: checkout.status === "expired",
    is_payable: checkout.status === "pending",
  };
}

function normalizeOrderForResponse(order, items = [], payment = null) {
  return {
    ...order,
    shipping_amount: normalizeMoney(order.shipping_amount),
    delivery_price_gel: normalizeMoney(order.delivery_price_gel),
    subtotal_amount: normalizeMoney(order.subtotal_amount),
    discount_amount: normalizeMoney(order.discount_amount),
    total_amount: normalizeMoney(order.total_amount),
    items: items.map((item) => ({
      ...item,
      quantity: Number(item.quantity || 0),
      unit_price: normalizeMoney(item.unit_price),
      line_total: normalizeMoney(item.line_total),
    })),
    payment: payment
      ? {
          ...payment,
          amount: normalizeMoney(payment.amount),
        }
      : null,
  };
}

function normalizeCheckoutToken(value) {
  const token = String(value || "").trim();

  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "Checkout token format is invalid.");
  }

  return token;
}

function normalizeProviderPaymentId(value) {
  const providerPaymentId = String(value || "").trim();

  if (!demoPaymentProvider.isDemoProviderPaymentId(providerPaymentId)) {
    throw new ApiError(400, "Provider payment id format is invalid.");
  }

  return providerPaymentId;
}

function checkoutIsExpired(checkout, now = new Date()) {
  if (!checkout || checkout.status !== "pending" || !checkout.expires_at) {
    return false;
  }

  return new Date(checkout.expires_at).getTime() <= now.getTime();
}

async function getPaymentAttemptByProviderPaymentId(providerPaymentId) {
  const paymentAttempt =
    await paymentsRepository.findPaymentAttemptByProviderPaymentId(
      providerPaymentId,
    );

  if (!paymentAttempt) {
    throw new ApiError(404, "Payment attempt not found.");
  }

  return normalizePaymentAttemptForResponse(paymentAttempt);
}

async function startDemoPayment(body = {}) {
  const checkoutToken = normalizeCheckoutToken(body.checkout_token);

  const checkout =
    await checkoutService.getCheckoutSessionByToken(checkoutToken);

  if (!checkout.is_payable || checkout.status !== "pending") {
    throw new ApiError(
      400,
      "Checkout is not payable. It may be expired, paid, or declined.",
    );
  }

  const existingPendingPayment =
    await paymentsRepository.findLatestPendingPaymentAttemptForCheckout(
      checkout.id,
    );

  if (existingPendingPayment) {
    return {
      reused: true,
      payment_attempt: normalizePaymentAttemptForResponse(
        existingPendingPayment,
      ),
      checkout,
    };
  }

  const demoPayment = demoPaymentProvider.createDemoPayment({
    checkoutToken,
    amount: checkout.total_amount,
    currency: checkout.currency,
  });

  const paymentAttempt = await paymentsRepository.insertPaymentAttempt({
    checkout_session_id: checkout.id,
    provider: demoPayment.provider,
    provider_payment_id: demoPayment.provider_payment_id,
    status: demoPayment.status,
    amount: demoPayment.amount,
    currency: demoPayment.currency,
    redirect_url: demoPayment.redirect_url,
  });

  return {
    reused: false,
    payment_attempt: normalizePaymentAttemptForResponse(paymentAttempt),
    checkout,
  };
}

async function declineDemoPayment(body = {}) {
  const providerPaymentId = normalizeProviderPaymentId(
    body.provider_payment_id,
  );

  const transactionResult = await paymentsRepository.withTransaction(
    async (connection) => {
      const paymentAttempt =
        await paymentsRepository.findPaymentAttemptByProviderPaymentId(
          providerPaymentId,
          connection,
          { lockForUpdate: true },
        );

      if (!paymentAttempt) {
        throw new ApiError(404, "Payment attempt not found.");
      }

      const checkout = await paymentsRepository.findCheckoutSessionById(
        paymentAttempt.checkout_session_id,
        connection,
        { lockForUpdate: true },
      );

      if (!checkout) {
        throw new ApiError(404, "Checkout session not found.");
      }

      if (paymentAttempt.status === "succeeded") {
        throw new ApiError(409, "Successful payment cannot be declined.");
      }

      if (checkout.status === "paid") {
        throw new ApiError(409, "Paid checkout cannot be declined.");
      }

      if (
        paymentAttempt.status === "declined" ||
        checkout.status === "declined"
      ) {
        return {
          already_declined: true,
          checkout,
          payment_attempt: paymentAttempt,
        };
      }

      if (checkout.status !== "pending") {
        throw new ApiError(
          400,
          "Checkout is not pending and cannot be declined.",
        );
      }

      const now = new Date();

      if (!checkout.stock_released_at) {
        await inventoryService.releaseCheckoutStock(connection, checkout.id);
      }

      await paymentsRepository.markPaymentAttemptDeclined(
        connection,
        providerPaymentId,
        now,
      );

      await paymentsRepository.markCheckoutSessionDeclined(
        connection,
        checkout.id,
        now,
      );

      const updatedPaymentAttempt =
        await paymentsRepository.findPaymentAttemptByProviderPaymentId(
          providerPaymentId,
          connection,
        );

      const updatedCheckout = await paymentsRepository.findCheckoutSessionById(
        checkout.id,
        connection,
      );

      return {
        already_declined: false,
        checkout: updatedCheckout,
        payment_attempt: updatedPaymentAttempt,
      };
    },
  );

  return {
    already_declined: transactionResult.already_declined,
    payment_attempt: normalizePaymentAttemptForResponse(
      transactionResult.payment_attempt,
    ),
    checkout: normalizeCheckoutSessionForPaymentResponse(
      transactionResult.checkout,
    ),
  };
}

async function succeedDemoPayment(body = {}) {
  const providerPaymentId = normalizeProviderPaymentId(
    body.provider_payment_id,
  );

  const transactionResult = await paymentsRepository.withTransaction(
    async (connection) => {
      const paymentAttempt =
        await paymentsRepository.findPaymentAttemptByProviderPaymentId(
          providerPaymentId,
          connection,
          { lockForUpdate: true },
        );

      if (!paymentAttempt) {
        throw new ApiError(404, "Payment attempt not found.");
      }

      const checkout = await paymentsRepository.findCheckoutSessionById(
        paymentAttempt.checkout_session_id,
        connection,
        { lockForUpdate: true },
      );

      if (!checkout) {
        throw new ApiError(404, "Checkout session not found.");
      }

      const existingOrder =
        await orderCreationService.findExistingOrderForPayment(
          connection,
          checkout.id,
          paymentAttempt.id,
        );

      if (paymentAttempt.status === "succeeded" || checkout.status === "paid") {
        if (!existingOrder) {
          throw new ApiError(
            409,
            "Payment is already successful, but the final order was not found.",
          );
        }

        const { items, payment } = await orderCreationService.getOrderResponse(
          existingOrder.id,
          connection,
        );

        return {
          already_succeeded: true,
          checkout,
          payment_attempt: paymentAttempt,
          order: existingOrder,
          order_items: items,
          order_payment: payment,
        };
      }

      if (
        paymentAttempt.status === "declined" ||
        checkout.status === "declined"
      ) {
        throw new ApiError(
          409,
          "Declined payment cannot be marked successful.",
        );
      }

      if (
        paymentAttempt.status === "expired" ||
        checkout.status === "expired"
      ) {
        throw new ApiError(409, "Expired payment cannot be marked successful.");
      }

      if (
        checkout.status !== "pending" ||
        paymentAttempt.status !== "pending"
      ) {
        throw new ApiError(
          400,
          "Only pending checkout payments can be marked successful.",
        );
      }

      const now = new Date();

      if (checkoutIsExpired(checkout, now)) {
        if (!checkout.stock_released_at) {
          await inventoryService.releaseCheckoutStock(connection, checkout.id);
        }

        await paymentsRepository.markPaymentAttemptExpired(
          connection,
          providerPaymentId,
          now,
        );

        await paymentsRepository.markCheckoutSessionExpired(
          connection,
          checkout.id,
          now,
        );

        const updatedPaymentAttempt =
          await paymentsRepository.findPaymentAttemptByProviderPaymentId(
            providerPaymentId,
            connection,
          );

        const updatedCheckout =
          await paymentsRepository.findCheckoutSessionById(
            checkout.id,
            connection,
          );

        return {
          expired_checkout: true,
          checkout: updatedCheckout,
          payment_attempt: updatedPaymentAttempt,
        };
      }

      const checkoutItems =
        await paymentsRepository.findCheckoutItemsBySessionId(
          checkout.id,
          connection,
        );

      if (!checkoutItems.length) {
        throw new ApiError(
          409,
          "Checkout has no items and cannot create order.",
        );
      }

      await paymentsRepository.markPaymentAttemptSucceeded(
        connection,
        providerPaymentId,
        now,
      );

      await paymentsRepository.markCheckoutSessionPaid(
        connection,
        checkout.id,
        now,
      );

      const createdOrderResult =
        await orderCreationService.createPaidOrderFromCheckout(
          connection,
          checkout,
          paymentAttempt,
          checkoutItems,
          now,
        );

      const updatedPaymentAttempt =
        await paymentsRepository.findPaymentAttemptByProviderPaymentId(
          providerPaymentId,
          connection,
        );

      const updatedCheckout = await paymentsRepository.findCheckoutSessionById(
        checkout.id,
        connection,
      );

      const createdOrder = createdOrderResult.order;
      const items = createdOrderResult.order_items;
      const payment = createdOrderResult.order_payment;

      return {
        already_succeeded: false,
        checkout: updatedCheckout,
        payment_attempt: updatedPaymentAttempt,
        order: createdOrder,
        order_items: items,
        order_payment: payment,
      };
    },
  );

  if (transactionResult.expired_checkout) {
    throw new ApiError(
      409,
      "Checkout is expired and cannot be paid. Please create a new checkout.",
    );
  }

  return {
    already_succeeded: transactionResult.already_succeeded,
    payment_attempt: normalizePaymentAttemptForResponse(
      transactionResult.payment_attempt,
    ),
    checkout: normalizeCheckoutSessionForPaymentResponse(
      transactionResult.checkout,
    ),
    order: normalizeOrderForResponse(
      transactionResult.order,
      transactionResult.order_items,
      transactionResult.order_payment,
    ),
  };
}

module.exports = {
  startDemoPayment,
  declineDemoPayment,
  succeedDemoPayment,
  getPaymentAttemptByProviderPaymentId,
};
