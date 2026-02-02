import React, { useMemo } from 'react';
import { getBalance } from "../utils/orders";
import { money } from "../utils/money";

export default function KanbanView({ 
  orders = [], 
  productionStates = [], 
  updateOrder, 
  setSelectedOrderId 
}) {
  
  // DEBUG: Esto te dirá en la consola qué está llegando realmente
  console.log("DATOS EN KANBAN:", { 
    totalOrders: orders.length, 
    firstOrder: orders[0], 
    states: productionStates 
  });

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
    updateOrder(orderId, { estado_produccion_codigo: newStatusCode });
  };

  const onDragOver = (e) => e.preventDefault();

  return (
    <div className="h-full flex overflow-x-auto p-4 items-start gap-4 bg-slate-100">
      {sortedSteps.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-800 text-sm">
          ⚠️ No hay columnas configuradas. Revisa si productionStates llega vacío.
        </div>
      )}

      {sortedSteps.map((step) => {
        // FILTRO ULTRA-ROBUSTO
        const columnOrders = orders.filter(o => {
          // 1. Normalizamos el estado del pedido (Buscamos en 'status' o 'estado_pedido')
          const rawStatus = o.status || o.estado_pedido || "";
          const orderStatus = String(rawStatus).toUpperCase().trim();
          
          // 2. Normalizamos el código de producción del pedido
          const orderProdCode = String(o.estado_produccion_codigo || "").toUpperCase().trim();
          
          // 3. Normalizamos el código de la columna (step.codigo)
          const columnCode = String(step.codigo || "").toUpperCase().trim();

          // Solo entra si es ACTIVO y los códigos coinciden exactamente
          return orderStatus === "ACTIVO" && orderProdCode === columnCode;
        });

        return (
          <div key={step.id} className="min-w-[280px] w-[280px] flex flex-col h-full">
            {/* Header */}
            <div className="p-3 bg-white rounded-t-2xl border-t border-x border-slate-200 flex justify-between items-center shadow-sm">
              <h3 className="font-black text-[10px] text-slate-500 uppercase tracking-widest truncate">
                {step.nombre}
              </h3>
              <span className="bg-slate-900 text-white px-2 py-0.5 rounded-lg text-[10px]">
                {columnOrders.length}
              </span>
            </div>

            {/* Área de Drop */}
            <div
              className="bg-slate-200/50 p-2 flex-1 space-y-3 overflow-y-auto rounded-b-2xl border border-slate-200 min-h-[500px]"
              onDrop={(e) => onDrop(e, step.codigo)}
              onDragOver={onDragOver}
            >
              {columnOrders.length === 0 && (
                <div className="text-[10px] text-slate-400 text-center mt-10 italic">
                  Vacio <br/> (Status: ACTIVO + {step.codigo})
                </div>
              )}

              {columnOrders.map((o) => {
                const bal = getBalance(o);
                return (
                  <div
                    key={o.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, o.id)}
                    onClick={() => setSelectedOrderId(o.id)}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-400 transition-all"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-bold text-xs text-slate-800 uppercase truncate">
                        {o.clientName || 'S/N'}
                      </p>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                      <span className="text-[9px] font-mono text-slate-400 italic">#{o.id}</span>
                      <span className="text-[10px] font-bold text-slate-900">{money(o.total_bruto)}</span>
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