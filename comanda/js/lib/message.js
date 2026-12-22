import { DELIVERY_LABELS, formatMoney, PAYMENT_LABELS } from "./format.js";
import { cleanText } from "./validation.js";

// WhatsApp uses * _ ~ ` for bold and italic. Customer text must not use them.
function plain(value) {
  return cleanText(value).replace(/[*_~`]/g, "");
}

export function buildOrderMessage(shopName, order) {
  const lines = order.items.map((item) =>
    `• ${item.quantity} x ${item.name} = ${formatMoney(item.unit_price_cents * item.quantity)}`,
  );
  if (order.delivery_fee_cents > 0) lines.push(`• Envío = ${formatMoney(order.delivery_fee_cents)}`);

  const message = [
    `*Pedido ${order.code} para ${shopName}*`,
    "",
    ...lines,
    `*Total: ${formatMoney(order.total_cents)}*`,
    "",
    `Nombre: ${plain(order.customer_name)}`,
    `Celular: ${order.phone}`,
    `${DELIVERY_LABELS[order.delivery_type]}${order.address ? ": " + plain(order.address) : ""}`,
    `Pago: ${PAYMENT_LABELS[order.payment]}`,
  ];
  if (order.notes) message.push(`Notas: ${plain(order.notes)}`);
  return message.join("\n");
}

// Without a number, WhatsApp asks who to send the message to. The demo uses it like that.
export function buildWhatsAppUrl(number, text) {
  return `https://wa.me/${number ?? ""}?text=${encodeURIComponent(text)}`;
}
