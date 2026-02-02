import React, { useMemo, useState, useEffect, useCallback } from "react";
import { WORKFLOW_STEPS, KANBAN_STEPS, STATUS_CONFIG } from "./config/workflow";
import { money } from "./utils/money";
import { getBalance, getRefundCredit, isHistorical, isActive, shouldAppearInDebtList } from "./utils/orders";
import { buildWaLink } from "./utils/whatsapp";
import { apiGet, apiPost, apiPatch } from "./utils/api";
import Modal from "./components/Modal";
import ErrorBoundary from "./components/ErrorBoundary";
import { useAuth } from "./context/AuthContext.jsx";
import LoginScreen from "./components/LoginScreen.jsx";
import OrdersTable from "./components/orders/OrdersTable";
import Sidebar from "./components/layout/Sidebar";
import PageHeader from "./components/layout/PageHeader";

import DashboardView from "./views/DashboardView";
import KanbanView from "./views/KanbanView";
import ActiveOrdersView from "./views/ActiveOrdersView";
import HistoryOrdersView from "./views/HistoryOrdersView";
import ClientsView from "./views/ClientsView";
import DebtView from "./views/DebtView";
import FinanceView from "./views/FinanceView";
import ManufacturingView from "./views/ManufacturingView";

import ClientProfileModal from "./components/modals/ClientProfileModal";
import NewOrderModal from "./components/modals/NewOrderModal";
import OrderDetailModal from "./components/modals/OrderDetailModal";

import { useMetrics } from "./hooks/useMetrics";
import { useProducts } from "./hooks/useProducts";
import { useClients } from "./hooks/useClients";
import { useOrders } from "./hooks/useOrders";

export default function AtrevidoManager() {
  const auth = useAuth();
  
  // --- 1. TODOS LOS HOOKS DE ESTADO PRIMERO ---
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [viewMode, setViewMode] = useState("dashboard");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);

  // --- 2. HOOKS PERSONALIZADOS ---
  const { products, productsLoading, productsError, loadProducts } = useProducts();
  const { clients, setClients, loadClients } = useClients();
  const {
    activeOrders,
    historyOrders,
    setActiveOrders,
    setHistoryOrders,
    loadOrdersByScope,
    refreshOrdersScope,
    updateOrder,
    productionStates,      
    loadProductionStates,  
    editOrderFull,
  } = useOrders();

  // --- 3. MEMOS ---
  const allOrders = useMemo(
    () => [...(activeOrders || []), ...(historyOrders || [])],
    [activeOrders, historyOrders]
  );

  const recentOrders = useMemo(() => {
    return allOrders
      .slice()
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }, [allOrders]);

  const metrics = useMetrics({ activeOrders, historyOrders });

  const selectedOrder = useMemo(
    () => allOrders.find((o) => o.id === selectedOrderId) || null,
    [allOrders, selectedOrderId]
  );

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null, 
    [clients, selectedClientId]
  );

  // --- 4. TODOS LOS EFFECTS (ANTES DE CUALQUIER RETURN) ---
  
  // Carga inicial de Kanban y Pedidos Activos
  useEffect(() => {
    if (auth.isLoggedIn) {
      loadProductionStates();
      loadOrdersByScope("active");
    }
  }, [auth.isLoggedIn, loadProductionStates, loadOrdersByScope]);

  // Carga masiva de datos al loguear
  useEffect(() => {
    if (!auth.isLoggedIn) return;

    (async () => {
      try {
        setIsLoadingData(true);
        setDataError("");
        await Promise.all([
          loadClients(),
          loadOrdersByScope("history"),
        ]);
      } catch (e) {
        console.error(e);
        setDataError(String(e?.message || e));
      } finally {
        setIsLoadingData(false);
      }
    })();
  }, [auth.isLoggedIn, loadClients, loadOrdersByScope]);

  // Self Tests
  useEffect(() => {
    try {
      const demoRefund = {
        id: "T",
        status: "Reembolso",
        financials: { total: 1000, paid: 2000, cost: 0 },
        items: [],
      };
      console.assert(getRefundCredit(demoRefund) === 1500, "Refund credit failed");
    } catch (e) {
      console.warn("Self-tests skipped:", e);
    }
  }, []);

// 2. Estado para controlar edición
const [isEditing, setIsEditing] = useState(false);
const [orderToEdit, setOrderToEdit] = useState(null);

// 3. Manejador
const handleEditRequest = (order) => {
    setOrderToEdit(order);
    setSelectedOrderId(null); // Cerramos el detalle
    setIsEditing(true);       // Abrimos el modal de edición (que es el NewOrderModal reutilizado)
};

// --- 5. LOGICA DE NEGOCIO ---
  const createOrder = async (newOrder) => {
    try {
      // Preparamos los datos (aunque el Modal ya los manda casi listos, esto asegura compatibilidad)
      const payload = {
        client_id: newOrder.clientId ? Number(newOrder.clientId) : null,
        client_name: newOrder.clientName,
        phone: newOrder.phone,
        email: newOrder.email,
        address: newOrder.address,
        deadline: newOrder.deadline || null,
        status: newOrder.status || "ACTIVO", // Usamos el estándar de BD
        notes: newOrder.notes || "",
        financials: { total: Number(newOrder.financials?.total || 0) },
        items: (newOrder.items || []).map((it) => ({
          product_id: it.productId || null,
          name: it.name,
          qty: Number(it.qty),
          unit_price: Number(it.unitPrice),
        })),
        initial_payment: Number(newOrder.financials?.paid || 0),
      };

      // CORRECCIÓN CRÍTICA AQUÍ:
      // Usamos la ruta limpia "/orders". api.js se encarga del resto.
      const created = await apiPost("/orders", payload);
      
      if (!created || (created.error)) throw new Error(created?.error || "Error al crear");

      // Recargamos todo para actualizar las vistas
      await Promise.all([loadClients(), loadOrdersByScope("active"), loadOrdersByScope("history")]);
      return created;
    } catch (e) {
      console.error(e);
      alert(`No se pudo crear: ${e.message}`);
    }
  };
  
  // --- 6. RETORNOS CONDICIONALES (AHORA SÍ, DESPUÉS DE LOS HOOKS) ---
  if (auth.loadingAuth) return <div style={{ padding: 20 }}>Cargando sesión...</div>;
  if (!auth.isLoggedIn) return <ErrorBoundary><LoginScreen /></ErrorBoundary>;

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
        <Sidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          isLoadingData={isLoadingData}
          viewMode={viewMode}
          setViewMode={setViewMode}
          loadOrdersByScope={loadOrdersByScope}
          loadProducts={loadProducts}
          setIsNewOrderOpen={setIsNewOrderOpen}
          onLogout={() => auth.logout?.()}
        />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <PageHeader viewMode={viewMode} />

          <div className="flex-1 overflow-hidden relative">
            {viewMode === "dashboard" && (
              <DashboardView
                metrics={metrics}
                recentOrders={recentOrders}
                money={money}
                onGoDebt={() => setViewMode("debt")}
                onSelectOrder={setSelectedOrderId}
                setViewMode={setViewMode}
                setSelectedOrderId={setSelectedOrderId}
                STATUS_CONFIG={STATUS_CONFIG}
              />
            )}

            {viewMode === "kanban" && (
              <KanbanView
                orders={allOrders}
                productionStates={productionStates} // <-- CORRECCIÓN: Ahora pasamos los estados
                updateOrder={updateOrder}
                setSelectedOrderId={setSelectedOrderId}
              />
            )}

            {viewMode === "active" && (
              <ActiveOrdersView orders={activeOrders} setSelectedOrderId={setSelectedOrderId} productionStates={productionStates} />
            )}

            {viewMode === "history" && (
              <HistoryOrdersView orders={historyOrders} setSelectedOrderId={setSelectedOrderId} />
            )}

            {viewMode === "clients" && (
              <ClientsView
                clients={clients}
                orders={allOrders}
                onOpenClient={setSelectedClientId}
                money={money}
                getBalance={getBalance}
                getRefundCredit={getRefundCredit}
              />
            )}

            {viewMode === "debt" && (
              <DebtView orders={allOrders} onOpenOrder={setSelectedOrderId} />
            )}

            {viewMode === "manufacturing" && (
              <ManufacturingView />
            )}

            {viewMode === "finance" && <FinanceView />}
          </div>
        </div>

        {/* Modales */}

        {isNewOrderOpen && (
          <NewOrderModal
            onClose={() => setIsNewOrderOpen(false)}
            products={products}
            productsLoading={productsLoading}
            productsError={productsError}
            clients={clients}
            money={money}
            orderToEdit={isEditing ? orderToEdit : null}
            onEditOrder={editOrderFull}
            onCreateOrder={createOrder}
            onAfterCreateOrder={() => setViewMode("kanban")}
          />
        )}

        {selectedOrder && (
          <OrderDetailModal
            order={selectedOrder}
            orders={allOrders}
            viewMode={viewMode}
            onClose={() => setSelectedOrderId(null)}
            onEdit={handleEditRequest}
            onOpenClient={setSelectedClientId}
            updateOrder={updateOrder}
            refreshOrdersScope={refreshOrdersScope}
            setViewMode={setViewMode}
          />
        )}

        {selectedClient && (
          <ClientProfileModal
            client={selectedClient}
            orders={allOrders}
            money={money}
            getBalance={getBalance}
            getRefundCredit={getRefundCredit}
            STATUS_CONFIG={STATUS_CONFIG}
            onSelectOrder={setSelectedOrderId}
            onClose={() => setSelectedClientId(null)}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}