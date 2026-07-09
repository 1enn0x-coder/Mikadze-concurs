export function getItemIssue(item) {
  const stock = Number(item?.stock ?? 0);
  const quantity = Number(item?.quantity ?? 0);

  if (stock <= 0) {
    return "This item is no longer available. Remove it to continue.";
  }

  if (quantity > stock) {
    return `Only ${stock} available. Reduce the quantity to continue.`;
  }

  return "";
}

export function getCartTotals(cart = []) {
  const totalItems = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0,
  );

  const hasCheckoutIssues = cart.some((item) => Boolean(getItemIssue(item)));

  return {
    totalItems,
    subtotal,
    hasCheckoutIssues,
  };
}
