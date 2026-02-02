import React from "react";
import { Gavel, Clock, FileText, AlertCircle } from "lucide-react";

export default function TendersView() {
  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-500">
      <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center max-w-2xl mx-auto mt-10">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <Gavel size={32} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Sección de Licitaciones</h2>
        <p className="text-slate-500 mb-8">
          Próximamente podrás gestionar aquí todas las licitaciones activas e históricas de Atrevido.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <Clock className="text-blue-500 mb-2" size={20} />
            <p className="font-semibold text-sm text-slate-700">Próximos Vencimientos</p>
            <p className="text-xs text-slate-500">Pronto disponible</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <FileText className="text-indigo-500 mb-2" size={20} />
            <p className="font-semibold text-sm text-slate-700">Documentación</p>
            <p className="text-xs text-slate-500">Gestor de archivos</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <AlertCircle className="text-amber-500 mb-2" size={20} />
            <p className="font-semibold text-sm text-slate-700">Alertas</p>
            <p className="text-xs text-slate-500">Notificaciones automáticas</p>
          </div>
        </div>
      </div>
    </div>
  );
}
