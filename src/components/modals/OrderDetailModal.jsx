import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Edit, MessageCircle, Truck, Wallet, X, Ban, Loader2 } from "lucide-react";

import { money } from "../../utils/money";
import { getBalance } from "../../utils/orders";
import { buildWaLink } from "../../utils/whatsapp";
import { apiPost } from "../../utils/api";

export default function OrderDetailModal({
  order,
  viewMode,
  onClose,
  onOpenClient,
  updateOrder,          
  refreshOrdersScope,   
  onEdit,
  setViewMode,          
}) {
  const [localNotes, setLocalNotes] = useState(order.notas || ""); 
  const [abono, setAbono] = useState("");
  const [isSavingAbono, setIsSavingAbono] = useState(false);

  const [closeChoice, setCloseChoice] = useState("Completado");
  const [closeError, setCloseError] = useState("");
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    setLocalNotes(order.notas || ""); 
  }, [order.id, order.notas]);

  const bal = getBalance(order);
  const canClose = closeChoice === "Cancelado" || (bal <= 0);

  const saveNotes = () => {
    // Aquí podrías agregar una llamada a la API si quisieras guardar notas sin cerrar el modal
    updateOrder(order.id, { notas: localNotes }); 
    onClose();
  };

  // --- CORRECCIÓN 1: RUTA DE PAGO ---
  const applyAbono = async () => {
    const n = Number(abono);
    if (!Number.isFinite(n) || n <= 0) return alert("Ingresa un monto válido");

    setIsSavingAbono(true);
    try {
      // Usamos la ruta REST limpia: /orders/{id}/payment
      // No enviamos order_id en el body porque ya va en la URL
      await apiPost(`/orders/${order.id}/payment`, {
        amount: n,
        method: "Transferencia",
      });

      // Recargamos la lista para ver el cambio de saldo
      await refreshOrdersScope(viewMode === "history" ? "history" : "active");
      
      setAbono("");
      alert("Abono registrado correctamente");
      onClose(); // Opcional: Cerrar modal para ver reflejado en la tabla
    } catch (e) {
      console.error(e);
      alert("Error al registrar abono: " + (e.message || "Error desconocido"));
    } finally {
      setIsSavingAbono(false);
    }
  };

// --- CORRECCIÓN: RUTA DE CIERRE + RECARGA DOBLE ---
  const closeOrder = async () => {
    setCloseError("");
    setIsClosing(true);

    try {
      // Usamos la ruta REST limpia: /orders/{id}/close
      const res = await apiPost(`/orders/${order.id}/close`, { 
        reason: closeChoice 
      });

      if (res?.ok || res?.success) {
        // AQUÍ ESTÁ EL TRUCO: Recargamos AMBAS listas
        // Usamos Promise.all para que lo haga en paralelo y sea rápido
        await Promise.all([
            refreshOrdersScope("active"),
            refreshOrdersScope("history")
        ]);
        
        onClose();
        if(setViewMode) setViewMode("dashboard");
      }
    } catch (e) {
      setCloseError(String(e?.message || "Error al cerrar pedido"));
    } finally {
      setIsClosing(false);
    }
  };

  const notifyWhatsApp = () => {
    const msg = `Hola *${order.clientName || 'Cliente'}*. \nRespecto a tu pedido #${order.id}: \nSaldo pendiente: ${money(bal)}.`;
    window.open(buildWaLink(order.phone, msg), "_blank");
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end">
      <div className="bg-white w-full max-w-xl h-full shadow-2xl overflow-y-auto flex flex-col animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="p-6 border-b flex justify-between items-start sticky top-0 bg-white z-20">
          <div>
            <button onClick={() => onOpenClient?.(order.cliente_id)} className="text-left group">
              <h2 className="text-2xl font-black text-slate-800 group-hover:text-blue-600 transition-colors">
                {order.clientName || "Cliente"}
              </h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Pedido #{order.id}</p>
            </button>
          </div>
          <div className="flex gap-2">
            {/* BOTÓN EDITAR */}
            <button 
                onClick={() => onEdit(order)} 
                className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                title="Editar Pedido">
                <Edit size={20} />
            </button>

          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={24} className="text-slate-400" />
          </button>
        </div></div>

        <div className="p-6 space-y-8 flex-1">
          
          {/* Card de Finanzas */}
          <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Saldo por Cobrar</p>
                <p className={`text-3xl font-black ${bal > 0 ? "text-red-400" : "text-green-400"}`}>
                  {bal > 0 ? money(bal) : "PAGADO"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xl font-medium">{money(order.total_bruto)}</p>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Total Bruto</p>
              </div>
            </div>
          </div>

          {/* Registro de Abono */}
          {bal > 0 && (
            <div className="bg-blue-50 border border-blue-100 p-5 rounded-2xl">
                <h4 className="text-blue-900 font-bold text-sm mb-3 flex items-center gap-2">
                    <Wallet size={16}/> Registrar Abono
                </h4>
                <div className="flex gap-2">
                    <input 
                        type="number" 
                        placeholder="Monto a abonar..." 
                        className="flex-1 p-3 rounded-xl border-none ring-1 ring-blue-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold"
                        value={abono}
                        onChange={e => setAbono(e.target.value)}
                    />
                    <button 
                        onClick={applyAbono}
                        disabled={isSavingAbono}
                        className="bg-blue-600 text-white px-6 rounded-xl font-bold hover:bg-blue-700 transition-all min-w-[100px] flex justify-center"
                    >
                        {isSavingAbono ? <Loader2 className="animate-spin" size={18}/> : "Cobrar"}
                    </button>
                </div>
            </div>
          )}

          {/* Detalle Items */}
          <div className="space-y-3">
            <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Productos</h3>
            <div className="space-y-2">
                {order.items?.map((item, i) => (
                    <div key={i} className="flex justify-between items-center p-3 bg-white border border-slate-100 rounded-xl">
                        <span className="text-sm font-bold text-slate-700">{item.qty}x {item.nombre || item.name}</span>
                        <span className="text-sm font-mono text-slate-500">{money(item.unitPrice * item.qty)}</span>
                    </div>
                ))}
            </div>
          </div>

          {/* Notas */}
          <div className="space-y-2">
            <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Observaciones Internas</h3>
            <textarea
                value={localNotes}
                onChange={(e) => setLocalNotes(e.target.value)}
                rows={4}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-2 ring-blue-500 outline-none transition-all"
                placeholder="Notas de diseño, tallas, etc."
            />
          </div>

          {/* Cierre de Pedido */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-800 flex items-center gap-2">
                  <Truck size={16} /> Cerrar Pedido
                </h4>
                <p className="text-[10px] text-slate-400 uppercase font-bold mt-1">Mover a Históricos</p>
              </div>
              <select
                value={closeChoice}
                onChange={(e) => setCloseChoice(e.target.value)}
                className="p-2 border border-slate-200 rounded-xl bg-white text-sm font-bold outline-none focus:ring-2 ring-blue-500"
              >
                <option value="Completado">Completado</option>
                <option value="Cancelado">Cancelado</option>
              </select>
            </div>

            {!canClose && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-medium flex items-center gap-2">
                <AlertCircle size={14} /> No se puede completar si hay saldo pendiente ({money(bal)}).
              </div>
            )}

            {closeError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
                {closeError}
              </div>
            )}

            <button
              onClick={closeOrder}
              disabled={!canClose || isClosing}
              className={`w-full py-4 rounded-2xl font-black transition-all flex items-center justify-center gap-2 shadow-lg ${
                canClose 
                ? "bg-slate-900 text-white hover:bg-slate-800" 
                : "bg-slate-100 text-slate-300 cursor-not-allowed shadow-none"
              }`}
            >
              {isClosing ? <Loader2 className="animate-spin" size={20}/> : closeChoice === "Completado" ? <CheckCircle2 size={20} /> : <Ban size={20} />}
              {isClosing ? "Cerrando..." : `Cerrar como ${closeChoice}`}
            </button>
          </div>

          {/* Acciones Rápidas */}
          <div className="flex gap-3 pb-10">
            <button onClick={saveNotes} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all">
                Guardar Notas
            </button>
            <button onClick={notifyWhatsApp} className="flex-1 py-4 bg-green-500 text-white rounded-2xl font-bold hover:bg-green-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-100">
                <MessageCircle size={20}/> WhatsApp
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}