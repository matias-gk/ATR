import React, { useMemo } from "react";
import { MessageCircle, AlertCircle, Wallet, Undo2 } from "lucide-react";
import { STATUS_CONFIG } from "../config/workflow";
import { money } from "../utils/money";
import { getBalance, getRefundCredit, shouldAppearInDebtList } from "../utils/orders";
import { buildWaLink } from "../utils/whatsapp";

// Agregamos onOpenOrder a las props
export default function DebtView({ orders, onOpenOrder }) {
  const debtRows = useMemo(() => {
    return (orders || []).filter((o) => shouldAppearInDebtList(o));
  }, [orders]);

  const totalToCollect = useMemo(() => {
    return debtRows.reduce((acc, o) => {
      if (o.status === "Reembolso") return acc;
      const bal = getBalance(o);
      return acc + (bal > 0 ? bal : 0);
    }, 0);
  }, [debtRows]);

  const totalToRefund = useMemo(() => {
    return debtRows.reduce((acc, o) => acc + getRefundCredit(o), 0);
  }, [debtRows]);

  return (
    <div className="p-4 max-w-6xl mx-auto h-full overflow-hidden flex flex-col">
      <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-red-500 text-white p-6 rounded-2xl flex justify-between items-center shadow-lg">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Wallet size={24} /> Por Cobrar
            </h2>
            <p className="text-red-100 opacity-90">Saldos pendientes de clientes</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-red-100 uppercase font-medium">Total</p>
            <p className="text-3xl font-extrabold">{money(totalToCollect)}</p>
          </div>
        </div>

        <div className="bg-purple-600 text-white p-6 rounded-2xl flex justify-between items-center shadow-lg">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Undo2 size={24} /> Reembolsos
            </h2>
            <p className="text-purple-100 opacity-90">Pagos que tú debes devolver</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-purple-100 uppercase font-medium">Total</p>
            <p className="text-3xl font-extrabold">{money(totalToRefund)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex-1 overflow-y-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 sticky top-0 z-10">
            <tr>
              <th className="p-4">Pedido / Cliente</th>
              <th className="p-4">Estado</th>
              <th className="p-4 text-right">Total</th>
              <th className="p-4 text-right">Pagado</th>
              <th className="p-4 text-right">Saldo</th>
              <th className="p-4 text-center">Acción</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {debtRows.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-400">
                  ¡Excelente! No tienes saldos pendientes ni reembolsos por pagar.
                </td>
              </tr>
            ) : (
              debtRows.map((order) => {
                const bal = getBalance(order);
                const refund = getRefundCredit(order);
                const isRefund = order.status === "Reembolso";

                const link = isRefund
                  ? buildWaLink(
                      order.phone,
                      `Hola ${order.clientName}, te confirmo que corresponde un reembolso por ${money(refund)} (75% de tu pago). En breve te comparto comprobante.`
                    )
                  : buildWaLink(
                      order.phone,
                      `Hola ${order.clientName}, recordatorio amable: tienes un saldo pendiente de ${money(bal)} por tu pedido (${order.items?.[0]?.name || "pedido"}).`
                    );

                return (
                  <tr 
                    key={order.id} 
                    onClick={() => onOpenOrder?.(order.id)} // Abrir pedido al clickear fila
                    className={`cursor-pointer transition-colors ${
                      isRefund ? "hover:bg-purple-50" : "hover:bg-red-50"
                    }`}
                  >
                    <td className="p-4">
                      <p className="font-bold text-slate-800">{order.clientName}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {order.id} • {order.items?.[0]?.name || "(sin items)"}
                      </p>
                    </td>

                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${STATUS_CONFIG[order.status]?.color || "bg-slate-100"}`}>
                        {order.status}
                      </span>
                      {isRefund && (
                        <div className="mt-1 text-xs text-purple-700 font-bold flex items-center gap-1">
                          <AlertCircle size={14} /> Debes pagar reembolso
                        </div>
                      )}
                    </td>

                    <td className="p-4 text-right text-slate-600 font-mono">{money(order.financials.total)}</td>
                    <td className={`p-4 text-right font-mono ${isRefund ? "text-purple-700" : "text-green-600"}`}>
                      {money(order.financials.paid)}
                    </td>

                    <td className="p-4 text-right">
                      {isRefund ? (
                        <span className="text-purple-800 font-extrabold bg-purple-50 px-2 py-1 rounded text-xs">
                          A favor: {money(refund)}
                        </span>
                      ) : (
                        <span className="text-red-700 font-extrabold bg-red-50 px-2 py-1 rounded text-xs">
                          Falta: {money(bal)}
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-center">
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()} // Evita que se abra el modal al clickear el botón
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-sm ${
                          isRefund
                            ? "bg-purple-600 hover:bg-purple-700 text-white"
                            : "bg-green-500 hover:bg-green-600 text-white"
                        }`}
                      >
                        <MessageCircle size={14} /> {isRefund ? "Coordinar" : "Cobrar"}
                      </a>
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