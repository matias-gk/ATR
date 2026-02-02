import React, { useMemo, useState, useEffect, useCallback } from "react";
import { STATUS_CONFIG } from "./config/workflow";
import { money } from "./utils/money";
import { getBalance, getRefundCredit } from "./utils/orders";
import { apiPost } from "./utils/api";
import ErrorBoundary from "./components/ErrorBoundary";
import { useAuth } from "./context/AuthContext.jsx";
import LoginScreen from "./components/LoginScreen.jsx";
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
import TendersView from "./views/TendersView";
import EditClientModal from "./components/modals/EditClientModal";

import { useMetrics } from "./hooks/useMetrics";
import { useProducts } from "./hooks/useProducts";
import { useClients } from "./hooks/useClients";
import { useOrders } from "./hooks/useOrders";

export default function AtrevidoManager() {
  const auth = useAuth();

  // --- 1. TODOS LOS HOOKS DE ESTADO (SIEMPRE ARRIBA) ---
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [viewMode, setViewMode] = useState("dashboard");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState(null);

  // Estados de modales
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);

  // Estados de edición (MOVIDOS AQUÍ ARRIBA PARA CUMPLIR REGLAS DE REACT)
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingClient, setIsEditingClient] = useState(false);
  const [orderToEdit, setOrderToEdit] = useState(null);
  const [clientToEdit, setClientToEdit] = useState(null);

  // Estados de navegación interna
  const [manufacturingTab, setManufacturingTab] = useState("dashboard");

  // --- 2. HOOKS PERSONALIZADOS ---
  const { products, productsLoading, productsError, loadProducts } = useProducts();
  const { clients, loadClients, updateClient } = useClients();

  const {
    activeOrders,
    historyOrders,
    loadOrdersByScope,
    refreshOrdersScope,
    updateOrder,
    productionStates,
    loadProductionStates,
    editOrderFull, // Asegúrate de que useOrders exporte esto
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

  // --- 4. MANEJADORES (HANDLERS) ---

  // Manejador para abrir la edición desde el detalle
  const handleEditRequest = (order) => {
    setOrderToEdit(order);
    setSelectedOrderId(null); // Cerramos el detalle
    setIsEditing(true);       // Activamos modo edición
    // NOTA: No necesitamos setIsNewOrderOpen(true) porque cambiaremos la condición abajo
  };

  const handleEditClient = (client) => {
    setClientToEdit(client);
    setIsEditingClient(true);
  };


  const createOrder = async (newOrder) => {
    try {
      const payload = {
        client_id: newOrder.clientId ? Number(newOrder.clientId) : null,
        client_name: newOrder.clientName,
        phone: newOrder.phone,
        email: newOrder.email,
        address: newOrder.address,
        deadline: newOrder.deadline || null,
        status: newOrder.status || "ACTIVO",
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

      const created = await apiPost("/orders", payload);

      if (!created || (created.error)) throw new Error(created?.error || "Error al crear");

      await Promise.all([loadClients(), loadOrdersByScope("active"), loadOrdersByScope("history")]);
      return created;
    } catch (e) {
      console.error(e);
      alert(`No se pudo crear: ${e.message}`);
    }
  };

  // --- 5. EFFECTS ---

  useEffect(() => {
    if (auth.isLoggedIn) {
      loadProductionStates();
      loadOrdersByScope("active");
    }
  }, [auth.isLoggedIn, loadProductionStates, loadOrdersByScope]);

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

  // --- 6. RENDER ---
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
          setIsNewOrderOpen={setIsNewOrderOpen} // El sidebar solo abre "Nuevo"
          onLogout={() => auth.logout?.()}
          manufacturingTab={manufacturingTab}
          setManufacturingTab={setManufacturingTab}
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
                productionStates={productionStates}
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
              <ManufacturingView activeTab={manufacturingTab} onTabChange={setManufacturingTab} />
            )}


            {viewMode === "finance" && <FinanceView />}

            {viewMode === "tenders" && <TendersView />}
          </div>
        </div>

        {/* --- MODALES --- */}

        {/* CORRECCIÓN PRINCIPAL: MOSTRAR SI ES NUEVO O SI ES EDICIÓN */}
        {(isNewOrderOpen || isEditing) && (
          <NewOrderModal
            onClose={() => {
              setIsNewOrderOpen(false); // Apagamos nuevo
              setIsEditing(false);      // Apagamos edición
              setOrderToEdit(null);     // Limpiamos datos
            }}
            products={products}
            productsLoading={productsLoading}
            productsError={productsError}
            clients={clients}
            money={money}

            // Lógica de edición
            orderToEdit={isEditing ? orderToEdit : null}
            onEditOrder={editOrderFull}

            // Lógica de creación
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
            onEdit={handleEditRequest} // Pasamos la función corregida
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
            onEdit={handleEditClient}
            onClose={() => setSelectedClientId(null)}
          />
        )}

        {isEditingClient && clientToEdit && (
          <EditClientModal
            client={clientToEdit}
            onClose={() => {
              setIsEditingClient(false);
              setClientToEdit(null);
            }}
            onUpdate={updateClient}
          />
        )}

      </div>
    </ErrorBoundary>
  );
}