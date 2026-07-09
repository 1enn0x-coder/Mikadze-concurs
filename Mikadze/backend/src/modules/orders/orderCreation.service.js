const { createPublicToken } = require("../../shared/publicToken");
const { buildOrderNumber } = require("../../shared/orderNumber");
const orderCreationRepository = require("./orderCreation.repository");

function determineShippingMethod(checkout) {
  const deliveryName = String(checkout.delivery_name_en_snapshot || "")
    .trim()
    .toLowerCase();

  if (deliveryName.includes("pickup")) {
    return "pickup";
  }

  return "courier";
}

async function findExistingOrderForPayment(
  connection,
  checkoutId,
  paymentAttemptId,
) {
  const existingOrderByCheckout =
    await orderCreationRepository.findOrderByCheckoutSessionId(
      checkoutId,
      connection,
    );

  const existingOrderByPayment =
    await orderCreationRepository.findOrderByPaymentAttemptId(
      paymentAttemptId,
      connection,
    );

  return existingOrderByCheckout || existingOrderByPayment;
}

async function getOrderResponse(orderId, connection) {
  const items = await orderCreationRepository.findOrderItemsByOrderId(
    orderId,
    connection,
  );

  const payment = await orderCreationRepository.findLatestOrderPayment(
    orderId,
    connection,
  );

  return { items, payment };
}

async function createPaidOrderFromCheckout(
  connection,
  checkout,
  paymentAttempt,
  checkoutItems,
  now,
) {
  const orderId = await orderCreationRepository.insertOrderFromCheckout(
    connection,
    {
      order_number: buildOrderNumber(),
      public_token: createPublicToken(),
      checkout_session_id: checkout.id,
      payment_attempt_id: paymentAttempt.id,
      customer_name: checkout.customer_name,
      customer_phone: checkout.customer_phone,
      customer_email: checkout.customer_email,
      customer_language: checkout.customer_language,
      shipping_city: checkout.shipping_city,
      shipping_address: checkout.shipping_address,
      shipping_method: determineShippingMethod(checkout),
      shipping_amount: checkout.delivery_price_gel,
      delivery_option_id: checkout.delivery_option_id,
      delivery_name_en_snapshot: checkout.delivery_name_en_snapshot,
      delivery_name_ka_snapshot: checkout.delivery_name_ka_snapshot,
      delivery_price_gel: checkout.delivery_price_gel,
      notes: checkout.customer_note,
      subtotal_amount: checkout.subtotal_amount,
      discount_amount: checkout.discount_amount,
      total_amount: checkout.total_amount,
      currency: checkout.currency,
    },
  );

  await orderCreationRepository.insertOrderItemsFromCheckoutItems(
    connection,
    orderId,
    checkoutItems,
  );

  await orderCreationRepository.insertPaidOrderPayment(connection, {
    order_id: orderId,
    provider_payment_id: paymentAttempt.provider_payment_id,
    amount: paymentAttempt.amount,
    currency: paymentAttempt.currency,
    redirect_url: paymentAttempt.redirect_url,
    raw_request_json: JSON.stringify({
      provider: "demo",
      provider_payment_id: paymentAttempt.provider_payment_id,
      checkout_session_id: checkout.id,
    }),
    raw_response_json: JSON.stringify({
      provider: "demo",
      status: "succeeded",
      succeeded_at: now.toISOString(),
    }),
  });

  const order = await orderCreationRepository.findOrderByCheckoutSessionId(
    checkout.id,
    connection,
  );

  const { items, payment } = await getOrderResponse(orderId, connection);

  return {
    order,
    order_items: items,
    order_payment: payment,
  };
}

module.exports = {
  findExistingOrderForPayment,
  getOrderResponse,
  createPaidOrderFromCheckout,
};
