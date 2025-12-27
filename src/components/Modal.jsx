import React from "react";
import { X } from "lucide-react";

export default function Modal({ title, onClose, children, footer }) {
  // Función para cerrar solo si clickeas el fondo oscuro
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      onClick={handleBackdropClick} // <--- Aquí aplicamos la función
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* ENCABEZADO */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h2 className="font-bold text-slate-800">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full">
            <X size={18} className="text-slate-500" />
          </button>
        </div>

        {/* CUERPO */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">{children}</div>

        {/* PIE DE PÁGINA (OPCIONAL) */}
        {footer && <div className="p-5 bg-slate-50 border-t border-slate-100">{footer}</div>}
      </div>
    </div>
  );
}