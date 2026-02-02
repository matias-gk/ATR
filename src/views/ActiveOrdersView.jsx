// src/views/ActiveOrdersView.jsx
import React, { useMemo, useState } from "react";
import OrdersTable from "../components/orders/OrdersTable";
import { STATUS_CONFIG } from "../config/workflow";
import { money } from "../utils/money";
import { getBalance, getRefundCredit, isActive } from "../utils/orders";
import { Search } from "lucide-react"; // Importamos el icono

export default function ActiveOrdersView({ orders, setSelectedOrderId, productionStates = [] }) {
  const [searchTerm, setSearchTerm] = useState("");

  const rows = useMemo(() => {
    // 1. Filtrar solo los activos
    let filtered = (orders || []).filter((o) => isActive(o));

    // 2. Aplicar búsqueda por nombre de cliente o ID
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (o) =>
          o.clientName.toLowerCase().includes(term) ||
          o.id.toString().includes(term)
      );
    }

    // 3. Transformar y Ordenar por Deadline
    return filtered
      .map((o) => {
        const stateInfo = productionStates.find((s) => s.codigo === o.estado_produccion_codigo);
        return {
          ...o,
          displayStatus: stateInfo ? stateInfo.nombre : (o.estado_produccion_codigo || o.status),
        };
      })
      .slice()
      .sort((a, b) => {
        const dateA = a.deadline || "9999-12-31";
        const dateB = b.deadline || "9999-12-31";
        return dateA.localeCompare(dateB);
      });
  }, [orders, productionStates, searchTerm]);

  return (
    <div className="h-full flex flex-col">
      {/* Buscador Superior */}
      <div className="p-4 bg-white border-b border-slate-200">
        <div className="max-w-md relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Buscar por cliente o # de pedido..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Tabla de Pedidos */}
      <div className="flex-1 overflow-hidden">
        <OrdersTable
          rows={rows}
          onSelectOrder={setSelectedOrderId}
          money={money}
          getBalance={getBalance}
          getRefundCredit={getRefundCredit}
          statusConfig={STATUS_CONFIG}
        />
      </div>
    </div>
  );
}