import React, { useMemo } from "react";
import Modal from "../Modal";
import { Phone } from "lucide-react";

export default function ClientProfileModal({
  client,
  onClose,
  orders,
  onSelectOrder, // <- reemplaza el setSelectedOrderId directo
  onEdit,
  money,
  getBalance,

  getRefundCredit,
  statusConfig,
}) {
  const clientOrders = useMemo(() => {
    return orders
      .filter((o) => o.clientId === client.id || o.clientName === client.name)
      .slice()
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }, [orders, client.id, client.name]);

  const totalSpent = useMemo(
    () => clientOrders.reduce((acc, o) => acc + (o.financials?.total ?? 0), 0),
    [clientOrders]
  );

  const totalDebt = useMemo(() => {
    return clientOrders.reduce((acc, o) => {
      const bal = getBalance(o);
      if (o.status === "Reembolso") return acc;
      return acc + (bal > 0 ? bal : 0);
    }, 0);
  }, [clientOrders, getBalance]);

  const refundLiability = useMemo(
    () => clientOrders.reduce((acc, o) => acc + getRefundCredit(o), 0),
    [clientOrders, getRefundCredit]
  );

  return (
    <Modal
      title={
        <div className="flex items-center justify-between w-full pr-8">
          <span>Perfil: {client.name}</span>
          <button
            onClick={() => onEdit?.(client)}
            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors font-bold"
          >
            Editar Datos
          </button>
        </div>
      }
      onClose={onClose}
    >
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 uppercase font-bold">Contacto</p>
          <div className="mt-2 space-y-1 text-sm text-slate-700">
            <p className="flex items-center gap-2">
              <Phone size={14} /> {client.phone || "Sin teléfono"}
            </p>
            <p className="text-slate-600 truncate" title={client.email}>
              @ {client.email || "Sin email"}
            </p>
            <p className="text-slate-600 truncate" title={client.address}>
              {client.address || "Sin dirección"}
            </p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <p className="text-xs text-blue-600 uppercase font-bold">Inversión (LTV)</p>
          <p className="text-2xl font-bold text-slate-900 mt-2">{money(totalSpent)}</p>
        </div>

        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
          <p className="text-xs text-amber-600 uppercase font-bold">Pedidos Totales</p>
          <p className="text-2xl font-bold text-slate-900 mt-2">{clientOrders.length}</p>
        </div>

        <div className="bg-red-50 border border-red-100 rounded-xl p-4">
          <p className="text-xs text-red-600 uppercase font-bold">Deuda / Reembolso</p>
          <p className="text-lg font-bold text-slate-900 mt-2">Deuda: {money(totalDebt)}</p>
          <p className="text-sm font-bold text-purple-700">Reembolso: {money(refundLiability)}</p>
        </div>
      </div>


      <h3 className="font-bold text-slate-800 mb-3">Pedidos</h3>
      <div className="space-y-2">
        {clientOrders.length === 0 ? (
          <p className="text-sm text-slate-400 italic">Este cliente aún no tiene pedidos.</p>
        ) : (
          clientOrders.map((o) => {
            const bal = getBalance(o);
            const refund = getRefundCredit(o);

            return (
              <div
                key={o.id}
                className="p-3 border border-slate-200 rounded-xl hover:border-blue-300 hover:shadow-sm cursor-pointer bg-white"
                onClick={() => {
                  onClose();
                  onSelectOrder(o.id);
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono bg-slate-100 px-1.5 rounded text-slate-500">{o.id}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold ${statusConfig?.[o.status]?.color || "bg-slate-100"
                        }`}
                    >
                      {o.status}
                    </span>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-slate-800 text-sm">{money(o.financials.total)}</p>
                    <p className="text-xs text-slate-400">Entrega: {o.deadline || "—"}</p>
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-2">{o.items.map((it) => it.name).join(", ")}</p>

                <div className="mt-2 text-xs">
                  {o.status === "Reembolso" ? (
                    <span className="text-purple-800 font-bold bg-purple-50 px-2 py-1 rounded">
                      Reembolsar: {money(refund)}
                    </span>
                  ) : bal > 0 ? (
                    <span className="text-red-700 font-bold bg-red-50 px-2 py-1 rounded">
                      Falta: {money(bal)}
                    </span>
                  ) : (
                    <span className="text-green-700 font-bold bg-green-50 px-2 py-1 rounded">Al día</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
}