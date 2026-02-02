import React, { useMemo, useState } from "react";
import OrdersTable from "../components/orders/OrdersTable";
import { STATUS_CONFIG } from "../config/workflow";
import { money } from "../utils/money";
import { getBalance, getRefundCredit } from "../utils/orders";
import { Search } from "lucide-react";

export default function HistoryOrdersView({ orders, setSelectedOrderId }) {
  const [searchTerm, setSearchTerm] = useState("");

  const rows = useMemo(() => {
    // Si no hay orders, devolvemos array vacío de inmediato
    if (!orders || !Array.isArray(orders)) return [];

    let filtered = [...orders];

    // 1. Filtro de búsqueda (Nombre de cliente o ID)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (o) =>
          (o.clientName || "").toLowerCase().includes(term) ||
          (o.id || "").toString().includes(term)
      );
    }

    // 2. Ordenamiento por fecha (Más recientes primero)
    return filtered.sort((a, b) => {
      const dateA = new Date(a.created_at || 0);
      const dateB = new Date(b.created_at || 0);
      return dateB - dateA;
    });
  }, [orders, searchTerm]);

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Buscador Superior */}
      <div className="p-4 bg-white border-b border-slate-200">
        <div className="max-w-md relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Buscar por cliente o número de pedido..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Tabla de Resultados */}
      <div className="flex-1 overflow-auto p-4">
        {rows.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Search size={40} className="mb-2 opacity-20" />
            <p>No se encontraron pedidos en el historial</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <OrdersTable
              rows={rows}
              onSelectOrder={setSelectedOrderId}
              money={money}
              getBalance={getBalance}
              getRefundCredit={getRefundCredit}
              statusConfig={STATUS_CONFIG}
            />
          </div>
        )}
      </div>
    </div>
  );
}