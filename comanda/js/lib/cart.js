import { MAX_QUANTITY } from "../config.js";

// The cart is an object like { 3: 2 }, two units of product 3.

export function changeQuantity(cart, productId, change) {
  const quantity = Math.min(MAX_QUANTITY, Math.max(0, (cart[productId] ?? 0) + change));
  const newCart = { ...cart, [productId]: quantity };
  if (quantity === 0) delete newCart[productId];
  return newCart;
}

export function getCartLines(cart, products) {
  return products
    .filter((product) => cart[product.id] > 0 && product.is_available)
    .map((product) => ({
      product,
      quantity: cart[product.id],
      total: product.price_cents * cart[product.id],
    }));
}

export function getSubtotal(lines) {
  return lines.reduce((sum, line) => sum + line.total, 0);
}

export function getCount(lines) {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

// The saved cart could have been changed by hand, so only valid entries are used.
export function readSavedCart(value, products) {
  const cart = {};
  if (!value || typeof value !== "object") return cart;
  for (const product of products) {
    const quantity = value[product.id];
    if (Number.isInteger(quantity) && quantity > 0 && quantity <= MAX_QUANTITY) cart[product.id] = quantity;
  }
  return cart;
}
