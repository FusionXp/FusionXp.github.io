export const DELIVERY_LABELS = { pickup: "Retiro en el local", delivery: "Entrega a domicilio" };
export const PAYMENT_LABELS = { cash: "Efectivo", transfer: "Transferencia" };

export function formatMoney(cents) {
  return "$" + (cents / 100).toFixed(2);
}

export function formatTime(date) {
  return new Date(date).toLocaleTimeString("es-EC", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Guayaquil",
  });
}

export function dayInEcuador(date) {
  return new Date(date).toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });
}
