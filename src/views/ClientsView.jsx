import React, { useMemo, useState } from "react";
import { Search, UserPlus } from "lucide-react"; // Asumiendo que usas lucide-react como en el Sidebar

export default function ClientsView({
  clients = [],
  orders = [],
  onOpenClient,
  onNewClient, // Nueva prop para abrir el formulario de creación
  money,
  getBalance,
  getRefundCredit,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const enriched = useMemo(() => {
    const data = (clients || []).map((c) => {
      const clientOrders = (orders || []).filter(
        (o) => o.clientId === c.id || o.clientName === c.name
      );

      const totalSpent = clientOrders.reduce((acc, o) => acc + (o.financials?.total ?? 0), 0);
      const totalDebt = clientOrders.reduce((acc, o) => {
        if (o.status === "Reembolso") return acc;
        const bal = getBalance(o);
        return acc + (bal > 0 ? bal : 0);
      }, 0);
      const refundLiability = clientOrders.reduce((acc, o) => acc + getRefundCredit(o), 0);

      return { ...c, ordersCount: clientOrders.length, totalSpent, totalDebt, refundLiability };
    });

    // 1. Filtro de búsqueda
    const filtered = data.filter(c => 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.phone && c.phone.includes(searchTerm)) ||
      (c.email && c.email.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // 2. Ordenamiento
    return filtered.sort((a, b) => {
      if (b.totalDebt !== a.totalDebt) return b.totalDebt - a.totalDebt;
      if (b.ordersCount !== a.ordersCount) return b.ordersCount - a.ordersCount;
      return b.totalSpent - a.totalSpent;
    });
  }, [clients, orders, getBalance, getRefundCredit, searchTerm]);

  return (
    <div className="p-4 max-w-7xl mx-auto h-full overflow-hidden flex flex-col gap-4">
      
      {/* Header con Búsqueda y Botón */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Buscar cliente por nombre, email o teléfono..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button
          onClick={onNewClient}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold transition-all shadow-sm active:scale-95"
        >
          <UserPlus size={18} />
          Nuevo Cliente
        </button>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex-1 overflow-y-auto shadow-sm">
        <table className="w-full text-sm text-left border-separate border-spacing-0">
          <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 sticky top-0 z-10">
            <tr>
              <th className="p-4 border-b">Cliente</th>
              <th className="p-4 border-b">Contacto</th>
              <th className="p-4 border-b text-center">Pedidos</th>
              <th className="p-4 border-b text-right">LTV</th>
              <th className="p-4 border-b text-right">Deuda</th>
              <th className="p-4 border-b text-right">Reembolso</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {enriched.map((c) => (
              <tr 
                key={c.id} 
                onClick={() => onOpenClient?.(c.id)}
                className="hover:bg-blue-50/50 cursor-pointer transition-colors group"
              >
                <td className="p-4">
                  <p className="font-bold text-slate-800 group-hover:text-blue-700 transition-colors">
                    {c.name}
                  </p>
                  <p className="text-xs text-slate-400">{c.email || "Sin email"}</p>
                </td>
                <td className="p-4 text-slate-600">{c.phone || "Sin teléfono"}</td>
                <td className="p-4 text-center">
                  <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full text-xs font-bold">
                    {c.ordersCount}
                  </span>
                </td>
                <td className="p-4 text-right font-bold text-slate-700">{money(c.totalSpent)}</td>
                <td className="p-4 text-right">
                  {c.totalDebt > 0 ? (
                    <span className="text-red-700 font-bold bg-red-50 px-2 py-1 rounded text-xs border border-red-100">
                      {money(c.totalDebt)}
                    </span>
                  ) : (
                    <span className="text-green-600 text-xs font-medium">Al día</span>
                  )}
                </td>
                <td className="p-4 text-right">
                  {c.refundLiability > 0 ? (
                    <span className="text-purple-800 font-bold bg-purple-50 px-2 py-1 rounded text-xs border border-purple-100">
                      {money(c.refundLiability)}
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs">—</span>
                  )}
                </td>
              </tr>
            ))}

            {enriched.length === 0 && (
              <tr>
                <td colSpan="6" className="p-10 text-center text-slate-400 italic">
                  {searchTerm ? `No se encontraron resultados para "${searchTerm}"` : "No hay clientes registrados."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}