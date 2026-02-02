import React, { useState } from "react";
import {
  Menu,
  LayoutDashboard,
  Kanban,
  ShoppingBag,
  History,
  Users,
  BadgeDollarSign,
  Plus,
  LogOut,
  Factory,
  Package,
  LineChart,
  Gavel,
  ChevronDown,
  Settings,
} from "lucide-react";

export default function Sidebar({
  isSidebarOpen,
  setIsSidebarOpen,
  isLoadingData,
  viewMode,
  setViewMode,
  loadOrdersByScope,
  loadProducts,
  setIsNewOrderOpen,
  onLogout,
  manufacturingTab,
  setManufacturingTab,
}) {
  const [openSubMenus, setOpenSubMenus] = useState({

    operaciones: true,
    comercial: true,
    manufactura: true,
    finanzas: false,
  });

  const toggleSubMenu = (key) => {
    setOpenSubMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getItemClass = (key, subKey = null) => {
    const isActive = subKey
      ? (viewMode === key && manufacturingTab === subKey)
      : (viewMode === key);

    return `w-full flex items-center gap-3 p-2.5 rounded-lg transition-all duration-200 text-sm ${isActive
      ? "bg-slate-900 text-white shadow-md font-medium"
      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      }`;
  };

  const SubMenuHeader = ({ label, icon: Icon, menuKey }) => (
    <button
      onClick={() => toggleSubMenu(menuKey)}
      className={`w-full flex items-center justify-between p-2 mt-4 text-[11px] uppercase tracking-wider font-bold text-slate-400 hover:text-slate-600 transition-colors ${!isSidebarOpen && "justify-center"
        }`}
    >
      <div className="flex items-center gap-2">
        <Icon size={14} />
        {isSidebarOpen && <span>{label}</span>}
      </div>
      {isSidebarOpen && (
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${openSubMenus[menuKey] ? "rotate-180" : ""}`}
        />
      )}
    </button>
  );

  const handleManufacturingClick = (tab) => {
    setViewMode("manufacturing");
    setManufacturingTab(tab);
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  return (
    <div
      className={`${isSidebarOpen ? "w-64" : "w-20"
        } bg-white border-r border-slate-200 transition-all duration-300 flex flex-col shrink-0 z-20`}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b">
        {isSidebarOpen ? (
          <span className="font-extrabold text-slate-900 tracking-tighter text-xl">
            ATREVIDO.
          </span>
        ) : (
          <span className="font-bold text-slate-900 text-xl">A.</span>
        )}

        <button onClick={() => setIsSidebarOpen((s) => !s)} className="p-1 hover:bg-slate-100 rounded">
          <Menu className="text-slate-400" size={20} />
        </button>
      </div>

      {isLoadingData && (
        <div className="px-4 py-2 text-[10px] uppercase font-bold text-blue-600 bg-blue-50 animate-pulse">
          Sincronizando...
        </div>
      )}

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
        <button onClick={() => setViewMode("dashboard")} className={getItemClass("dashboard")}>
          <LayoutDashboard size={18} /> {isSidebarOpen && "Dashboard"}
        </button>

        {/* --- OPERACIONES --- */}
        <SubMenuHeader label="Operaciones" icon={Kanban} menuKey="operaciones" />
        {(openSubMenus.operaciones || !isSidebarOpen) && (
          <div className={`${isSidebarOpen ? "ml-2 border-l border-slate-100 pl-2 space-y-1" : "space-y-1"}`}>
            <button
              onClick={() => {
                setViewMode("kanban");
                loadOrdersByScope?.("active");
              }}
              className={getItemClass("kanban")}
            >
              <Kanban size={18} /> {isSidebarOpen && "Producción"}
            </button>

            <button
              onClick={() => {
                setViewMode("active");
                loadOrdersByScope?.("active");
              }}
              className={getItemClass("active")}
            >
              <ShoppingBag size={18} /> {isSidebarOpen && "Pedidos Activos"}
            </button>

            <button
              onClick={() => {
                setViewMode("history");
                loadOrdersByScope?.("history");
              }}
              className={getItemClass("history")}
            >
              <History size={18} /> {isSidebarOpen && "Historial"}
            </button>
          </div>
        )}

        {/* --- COMERCIAL --- */}
        <SubMenuHeader label="Comercial" icon={Users} menuKey="comercial" />
        {(openSubMenus.comercial || !isSidebarOpen) && (
          <div className={`${isSidebarOpen ? "ml-2 border-l border-slate-100 pl-2 space-y-1" : "space-y-1"}`}>
            <button onClick={() => setViewMode("clients")} className={getItemClass("clients")}>
              <Users size={18} /> {isSidebarOpen && "Clientes"}
            </button>
            <button onClick={() => setViewMode("tenders")} className={getItemClass("tenders")}>
              <Gavel size={18} /> {isSidebarOpen && "Licitaciones"}
            </button>
          </div>
        )}

        {/* --- MANUFACTURA --- */}
        <SubMenuHeader label="Manufactura" icon={Factory} menuKey="manufactura" />
        {(openSubMenus.manufactura || !isSidebarOpen) && (
          <div className={`${isSidebarOpen ? "ml-2 border-l border-slate-100 pl-2 space-y-1" : "space-y-1"}`}>
            <button
              onClick={() => handleManufacturingClick("dashboard")}
              className={getItemClass("manufacturing", "dashboard")}
            >
              <LayoutDashboard size={18} /> {isSidebarOpen && "Dashboard"}
            </button>
            <button
              onClick={() => handleManufacturingClick("insumos")}
              className={getItemClass("manufacturing", "insumos")}
            >
              <Package size={18} /> {isSidebarOpen && "Insumos"}
            </button>
            <button
              onClick={() => handleManufacturingClick("productos")}
              className={getItemClass("manufacturing", "productos")}
            >
              <ShoppingBag size={18} /> {isSidebarOpen && "Productos"}
            </button>
            <button
              onClick={() => handleManufacturingClick("config")}
              className={getItemClass("manufacturing", "config")}
            >
              <Settings size={18} /> {isSidebarOpen && "Configuración"}
            </button>
          </div>
        )}

        {/* --- FINANZAS --- */}
        <SubMenuHeader label="Finanzas" icon={LineChart} menuKey="finanzas" />
        {(openSubMenus.finanzas || !isSidebarOpen) && (
          <div className={`${isSidebarOpen ? "ml-2 border-l border-slate-100 pl-2 space-y-1" : "space-y-1"}`}>
            <button onClick={() => setViewMode("finance")} className={getItemClass("finance")}>
              <LineChart size={18} /> {isSidebarOpen && "Resumen"}
            </button>
            <button onClick={() => setViewMode("debt")} className={getItemClass("debt")}>
              <BadgeDollarSign size={18} /> {isSidebarOpen && "Deudas"}
            </button>
          </div>
        )}
      </nav>


      <div className="p-4 space-y-2 border-t border-slate-100">
        <button
          onClick={() => {
            setIsNewOrderOpen(true);
            loadProducts?.();
          }}
          className="w-full bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 font-bold"
        >
          <Plus size={20} /> {isSidebarOpen && "Nuevo Pedido"}
        </button>

        <button
          onClick={onLogout}
          className="w-full text-slate-400 p-2 hover:bg-red-50 hover:text-red-500 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors"
        >
          <LogOut size={16} /> {isSidebarOpen && "Cerrar Sesión"}
        </button>
      </div>
    </div>
  );
}