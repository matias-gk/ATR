import React from "react";

export default function OrdersTable({
  rows,
  onSelectOrder,
  money,
  getBalance,
  getRefundCredit,
  statusConfig,
}) {
  return (
    <div className="p-4 h-full overflow-y-auto">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left border-separate border-spacing-0">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0 z-10">
            <tr>
              <th className="p-4 font-semibold">ID</th>
              <th className="p-4 font-semibold">Cliente</th>
              <th className="p-4 font-semibold">Estado</th>
              <th className="p-4 font-semibold">Fecha Entrega</th>
              <th className="p-4 text-right font-semibold">Total</th>
              <th className="p-4 text-right font-semibold">Saldo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-400 italic">
                  No hay pedidos para mostrar.
                </td>
              </tr>
            ) : (
              rows.map((o) => {
                const bal = getBalance(o);
                const refund = getRefundCredit ? getRefundCredit(o) : 0;
                
                // CORRECCIÓN DE COMPATIBILIDAD:
                // El backend envía 'estado_pedido', pero a veces el frontend espera 'status'.
                // Leemos ambos por seguridad.
                const currentStatus = o.estado_pedido || o.status || "DESCONOCIDO";
                
                const showRefund = currentStatus === "Reembolso" && refund > 0;

                // Configuración de color segura
                const statusColor = statusConfig?.[currentStatus]?.color || "bg-slate-100 text-slate-600";

                return (
                  <tr
                    key={o.id}
                    onClick={() => onSelectOrder(o.id)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors group"
                  >
                    <td className="p-4 font-mono text-xs text-slate-400 group-hover:text-blue-600">
                      #{o.id}
                    </td>
                    <td className="p-4">
                      <p className="font-bold text-slate-800">{o.clientName || "S/N"}</p>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusColor}`}
                      >
                        {currentStatus}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600">
                      {o.deadline ? (
                        <span className="text-xs">{o.deadline}</span>
                      ) : (
                        <span className="text-slate-300 italic text-xs">Sin fecha</span>
                      )}
                    </td>
                    <td className="p-4 text-right font-mono font-medium text-slate-700">
                      {money(o.total_bruto || 0)}
                    </td>
                    <td className="p-4 text-right">
                      {showRefund ? (
                        <span className="text-purple-700 font-bold bg-purple-50 px-2 py-1 rounded text-[10px] border border-purple-100">
                          REEMBOLSO: {money(refund)}
                        </span>
                      ) : bal > 0 ? (
                        <span className="text-red-600 font-bold bg-red-50 px-2 py-1 rounded text-[10px] border border-red-100">
                          DEUDA: {money(bal)}
                        </span>
                      ) : (
                        <span className="text-green-600 text-[10px] font-bold bg-green-50 px-2 py-1 rounded border border-green-100 uppercase">
                          Pagado
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}