export const getBalance = (order) => {
  if (!order) return 0;

  // Usamos los nombres reales de tu tabla
  const total = parseFloat(order.total_bruto || 0);
  const paid = parseFloat(order.pagado || 0); // ¡Ahora se llama pagado!

  const balance = total - paid;
  return balance > 0 ? balance : 0;
};

export function getRefundCredit(order) {
  // Para Reembolso: saldo a favor (lo que debemos pagar) = 75% de lo pagado
  if (!order || order.status !== "Reembolso") return 0;
  const paid = order.financials?.paid ?? 0;
  return paid * 0.75;
}

export function isHistorical(order) {
  // Históricos SOLO: Completado o Cancelado
  return order.status === "Completado" || order.status === "Cancelado";
}

export function isActive(order) {
  // Activos: no históricos
  return !isHistorical(order);
}

export function shouldAppearInDebtList(order) {
  const bal = getBalance(order);
  if (order.status === "Cancelado") return false;
  if (order.status === "Reembolso") return (order.financials?.paid ?? 0) > 0;
  return bal > 0;
}