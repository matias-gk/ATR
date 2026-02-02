import React from "react";

export default function PageHeader({ viewMode, onGoDashboard }) {
  const title =
    viewMode === "dashboard"
      ? "Resumen Ejecutivo"
      : viewMode === "kanban"
        ? "Tablero de Producción"
        : viewMode === "active"
          ? "Pedidos Activos"
          : viewMode === "history"
            ? "Pedidos Históricos"
            : viewMode === "clients"
              ? "Cartera de Clientes"
              : viewMode === "tenders"
                ? "Licitaciones"
                : viewMode === "finance"
                  ? "Resumen Financiero"
                  : viewMode === "manufacturing"
                    ? "Manufactura e Inventario"
                    : "Gestión de Deudas";


  return (
    <header className="h-16 bg-white border-b flex items-center justify-between px-6 shrink-0 z-10">
      <span className="font-bold text-lg text-slate-700 hover:text-slate-900" >
        {title}
      </span>
    </header>
  );
}