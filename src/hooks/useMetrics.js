import { useMemo } from "react";
import { getBalance, getRefundCredit } from "../utils/orders";

export function useMetrics({ activeOrders = [], historyOrders = [] } = {}) {
  return useMemo(() => {
    // 1. Unificamos y aseguramos arrays
    const active = Array.isArray(activeOrders) ? activeOrders : [];
    const history = Array.isArray(historyOrders) ? historyOrders : [];
    const allOrders = [...active, ...history];

    // 2. Definimos rangos de fecha (Semana Actual vs Semana Pasada)
    const now = new Date();
    
    // Calcular inicio de esta semana (Lunes)
    const startOfCurrentWeek = new Date(now);
    const day = startOfCurrentWeek.getDay() || 7; // Hacer que Domingo sea 7
    if (day !== 1) {
        startOfCurrentWeek.setHours(-24 * (day - 1)); 
    } else {
        startOfCurrentWeek.setHours(0,0,0,0);
    }
    startOfCurrentWeek.setHours(0, 0, 0, 0);

    // Calcular inicio de semana pasada (para comparar)
    const startOfLastWeek = new Date(startOfCurrentWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
    
    const endOfLastWeek = new Date(startOfCurrentWeek); // Hasta el inicio de esta

    // 3. Variables acumuladoras
    let totalActive = active.length;
    let totalPending = 0;
    let refundLiability = 0;
    
    let currentWeekSales = 0;
    let lastWeekSales = 0;
    let productCounts = {};

    // 4. Recorremos UNA sola vez todos los pedidos
    allOrders.forEach((o) => {
      const total = Number(o.financials?.total || 0);
      
      // A. Deuda Pendiente (Solo de activos)
      // (Verificamos si está en el array de activos buscando por ID o asumiendo el origen)
      if (active.some(act => act.id === o.id)) {
        const bal = getBalance(o);
        if (bal > 0) totalPending += bal;
      }

      // B. Pasivo por reembolsos
      refundLiability += getRefundCredit(o);

      // C. Lógica de Fechas para "Ganancia Semanal"
      // Convertimos la fecha de SQL (YYYY-MM-DD HH:mm:ss) a Objeto JS
      // Nota: Reemplazamos espacio por T para asegurar compatibilidad en Safari/Mobile
      const createdStr = o.created_at ? o.created_at.replace(" ", "T") : null;
      if (createdStr) {
          const orderDate = new Date(createdStr);
          
          // Si es de esta semana
          if (orderDate >= startOfCurrentWeek) {
            currentWeekSales += total;
          }
          // Si es de la semana pasada
          else if (orderDate >= startOfLastWeek && orderDate < endOfLastWeek) {
            lastWeekSales += total;
          }
      }

      // D. Conteo de Productos (Top Sellers)
      (o.items || []).forEach((item) => {
        const name = item?.name || item?.descripcion || "Varios";
        const qty = Number(item?.qty || item?.cantidad || 0);
        productCounts[name] = (productCounts[name] || 0) + qty;
      });
    });

    // 5. Cálculo de Crecimiento
    let growth = 0;
    if (lastWeekSales > 0) {
      growth = ((currentWeekSales - lastWeekSales) / lastWeekSales) * 100;
    } else if (currentWeekSales > 0) {
      growth = 100; // Si no vendí nada la semana pasada y hoy sí, crecí 100% (o infinito)
    }

    // 6. Ordenar Top Productos
    const topProducts = Object.entries(productCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);

    return {
      totalActive,
      totalPending,
      refundLiability,
      weeklyProfit: currentWeekSales, // Ahora devuelve LO VENDIDO ESTA SEMANA
      growth,
      topProducts,
    };
  }, [activeOrders, historyOrders]);
}