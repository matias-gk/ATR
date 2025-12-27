export function getBalance(order) {
  // Balance > 0 => falta por cobrar
  // Balance <= 0 => al día (o saldo a favor si negativo, pero eso lo tratamos aparte)
  return (order?.financials?.total ?? 0) - (order?.financials?.paid ?? 0);
}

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