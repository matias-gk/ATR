import React from 'react';
import { TrendingUp, Wallet, ShoppingBag, Clock } from 'lucide-react';

const DashboardView = ({ metrics, money, allOrders, recentOrders, setViewMode, setSelectedOrderId, STATUS_CONFIG }) => {
  
  // Protección por si metrics aún no carga
  if (!metrics) return <div className="p-8 text-center text-slate-400">Cargando métricas...</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4">
      {/* TARJETAS SUPERIORES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Deuda */}
        <div
          onClick={() => setViewMode("debt")}
          className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between cursor-pointer hover:shadow-md hover:border-red-200 transition-all group"
        >
          <div>
            <p className="text-slate-500 text-sm font-medium mb-1">Por Cobrar (Deuda)</p>
            <h3 className="text-2xl font-bold text-slate-800">{money(metrics.totalPending)}</h3>
            <div className="flex items-center gap-1 text-xs font-medium mt-2 text-red-500 group-hover:underline">
              Ver detalle <TrendingUp className="rotate-90" size={12} />
            </div>
          </div>
          <div className="p-3 rounded-xl bg-red-500 group-hover:bg-red-600 transition-colors">
            <Wallet size={24} className="text-white" />
          </div>
        </div>

        {/* Card 2: Ganancia */}
        <div 
         onClick={() => setViewMode("finance")}
         className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between cursor-pointer hover:shadow-md hover:border-red-200 transition-all group"
         >
          <div>
            <p className="text-slate-500 text-sm font-medium mb-1">Ganancia Semanal</p>
            <h3 className="text-2xl font-bold text-slate-800">{money(metrics.weeklyProfit)}</h3>
            <div className="flex items-center gap-1 text-xs font-medium mt-2 text-green-600">
              <TrendingUp size={14} /> {metrics.growth.toFixed(1)}% vs semana anterior
            </div>
          </div>
          <div className="p-3 rounded-xl bg-green-500">
            <TrendingUp size={24} className="text-white" />
          </div>
        </div>

        {/* Card 3: Activos */}
        <div 
         onClick={() => setViewMode("active")}
         className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between cursor-pointer hover:shadow-md hover:border-red-200 transition-all group"
         >
          <div>
            <p className="text-slate-500 text-sm font-medium mb-1">Pedidos Activos</p>
            <h3 className="text-2xl font-bold text-slate-800">{metrics.totalActive}</h3>
            <p className="text-xs text-slate-400 mt-2">Incluye Entregado con deuda</p>
          </div>
          <div className="p-3 rounded-xl bg-blue-500">
            <ShoppingBag size={24} className="text-white" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* TOP PRODUCTOS */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-600" /> Productos Más Vendidos
          </h3>
          <div className="space-y-4">
            {metrics.topProducts.length === 0 ? (
              <p className="text-sm text-slate-400 italic">Aún no hay ventas registradas.</p>
            ) : (
              metrics.topProducts.map(([name, qty], index) => (
                <div key={name} className="flex items-center gap-4">
                  <span className="text-2xl font-bold text-slate-200 w-6">0{index + 1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-slate-700">{name}</span>
                      <span className="text-sm text-slate-500">{qty} unid.</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${(qty / metrics.topProducts[0][1]) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ACTIVIDAD RECIENTE */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
          <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Clock size={20} className="text-orange-500" /> Actividad Reciente
          </h3>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {recentOrders.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No hay pedidos recientes.</p>
            ) : (
                recentOrders.slice(0, 7).map((order) => {
                    // CORRECCIÓN: Leemos estado_pedido O status para evitar errores visuales
                    const currentStatus = order.estado_pedido || order.status || "DESCONOCIDO";
                    const statusColor = STATUS_CONFIG?.[currentStatus]?.color?.split(" ")[0] || "bg-gray-400";

                    return (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors border border-transparent hover:border-slate-100"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${statusColor}`} />
                          <div>
                            <p className="text-sm font-bold text-slate-700">{order.clientName || "Cliente"}</p>
                            <p className="text-xs text-slate-400">
                              {(order.items || []).length} ítems • {currentStatus}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-medium text-slate-600">
                            {money(order.financials?.total || 0)}
                        </span>
                      </div>
                    );
                })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;