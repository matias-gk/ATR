import React, { useMemo } from 'react';
import { getBalance } from "../utils/orders";
import { money } from "../utils/money";

export default function KanbanView({ 
  orders = [], 
  productionStates = [], 
  updateOrder, 
  setSelectedOrderId 
}) {
  
  // 1. Ordenamos las columnas (productionStates debe traer nombres como 'SOLICITUD_RECIBIDA')
  const sortedSteps = useMemo(() => {
    return [...productionStates].sort((a, b) => (parseInt(a.orden) || 0) - (parseInt(b.orden) || 0));
  }, [productionStates]);

  const onDragStart = (e, orderId) => {
    e.dataTransfer.setData("text/plain", orderId);
  };

  const onDrop = (e, newStatusCode) => {
    e.preventDefault();
    const orderId = e.dataTransfer.getData("text/plain");
    if (!orderId) return;
    
    // Aquí mandaremos el texto exacto (ej: 'SOLICITUD_RECIBIDA')
    updateOrder(orderId, { estado_produccion_codigo: newStatusCode });
  };

  const onDragOver = (e) => e.preventDefault();

  return (
    <div className="h-full flex overflow-x-auto p-4 items-start gap-4 bg-slate-100/50">
      {sortedSteps.map((step) => {
        // FILTRO CRÍTICO:
        // Buscamos pedidos con estado_pedido === 'ACTIVO' 
        // y que el estado_produccion_codigo coincida con el código de la columna
        const columnOrders = orders.filter(o => {
          const isActivo = o.status === "ACTIVO";
          // Comparamos los códigos (asegurándonos que ambos existan)
          const matchStatus = String(o.estado_produccion_codigo || "").trim() === String(step.codigo || "").trim();
          return isActivo && matchStatus;
        });

        return (
          <div key={step.id} className="min-w-[280px] w-[280px] flex flex-col max-h-full">
            {/* Header */}
            <div className="p-3 bg-white rounded-t-2xl border-t border-x border-slate-200 flex justify-between items-center shadow-sm">
              <h3 className="font-black text-[10px] text-slate-400 uppercase tracking-widest truncate pr-2">
                {step.nombre}
              </h3>
              <span className="bg-slate-900 text-white px-2 py-0.5 rounded-lg text-[10px] font-bold">
                {columnOrders.length}
              </span>
            </div>

            {/* Area de Drop */}
            <div
              className="bg-slate-200/30 p-2 flex-1 space-y-3 overflow-y-auto rounded-b-2xl border border-slate-200 min-h-[500px]"
              onDrop={(e) => onDrop(e, step.codigo)}
              onDragOver={onDragOver}
            >
              {columnOrders.map((o) => {
                // El balance ahora usa total_bruto - pagado
                const bal = getBalance(o);
                
                return (
                  <div
                    key={o.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, o.id)}
                    onClick={() => setSelectedOrderId(o.id)}
                    className="bg-white p-4 rounded-2xl shadow-sm cursor-pointer hover:shadow-md border border-slate-200 transition-all active:scale-95 group relative overflow-hidden"
                  >
                    {/* Indicador de Deuda Lateral */}
                    {bal > 0 && <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-500" />}

                    <div className="flex justify-between items-start mb-2">
                      <p className="font-bold text-xs text-slate-800 uppercase truncate">
                        {o.clientName || 'Sin Nombre'}
                      </p>
                    </div>

                    {/* Resumen de Items */}
                    <div className="space-y-1 mb-3">
                      {o.items && o.items.length > 0 ? (
                        o.items.slice(0, 3).map((it, idx) => (
                          <p key={idx} className="text-[10px] text-slate-500">
                            <span className="font-bold text-slate-700">{it.qty}x</span> {it.name || it.descripcion}
                          </p>
                        ))
                      ) : (
                        <p className="text-[10px] italic text-slate-400">Sin detalles</p>
                      )}
                    </div>

                    {/* Footer Tarjeta */}
                    <div className="flex justify-between items-center pt-3 border-t border-slate-50">
                      <span className="text-[9px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">#{o.id}</span>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-900">{money(o.total_bruto)}</p>
                        {bal > 0 && <p className="text-[8px] font-bold text-red-500">Falta: {money(bal)}</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}