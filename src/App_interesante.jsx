import React, { useMemo, useState, useEffect } from "react";
import {
  LayoutDashboard,
  Kanban,
  Plus,
  FileText,
  MessageCircle,
  Users,
  Menu,
  Phone,
  TrendingUp,
  Wallet,
  ShoppingBag,
  Clock,
  Lock,
  LogOut,
  AlertCircle,
  X,
  CheckCircle2,
  Ban,
  Truck,
  Undo2,
} from "lucide-react";

/**
 * Atrevido Manager
 * - Mantiene la plataforma base (login + sidebar + dashboard + kanban + lista + clientes + deuda + históricos)
 * - Cambios solicitados en este turno:
 *   1) Botón "Cerrar pedido" en detalle: solo si no hay deuda; permite cerrar como Completado (default) o Cancelado.
 *   2) Nuevo estado "Entregado" antes de "Completado". Representa pedido entregado pero aún con deuda.
 *   3) Si un pedido está en "Reembolso":
 *        - Aparece en lista de deudas con saldo a favor (negativo) = 75% de lo pagado
 *        - Color morado + alerta de que hay que pagar ese monto.
 */

// ---------- CONFIG ESTADOS ----------
const WORKFLOW_STEPS = [
  "Solicitud Recibida",
  "Detalles y Cotización",
  "En Diseño",
  "Impresión DTF",
  "Producción",
  "Listo para entrega",
  "Entregado",
  "Completado",
  "Cancelado",
  "Reembolso",
];

const KANBAN_STEPS = [
  "Solicitud Recibida",
  "Detalles y Cotización",
  "En Diseño",
  "Impresión DTF",
  "Producción",
  "Listo para entrega",
  "Entregado",
];

const STATUS_CONFIG = {
  "Solicitud Recibida": { color: "bg-gray-100 text-gray-700 border-gray-200" },
  "Detalles y Cotización": { color: "bg-blue-50 text-blue-700 border-blue-200" },
  "En Diseño": { color: "bg-purple-50 text-purple-700 border-purple-200" },
  "Impresión DTF": { color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  "Producción": { color: "bg-orange-50 text-orange-700 border-orange-200" },
  "Listo para entrega": { color: "bg-green-50 text-green-700 border-green-200" },
  "Entregado": { color: "bg-amber-50 text-amber-800 border-amber-200" },
  "Completado": { color: "bg-green-100 text-green-800 border-green-300" },
  "Cancelado": { color: "bg-red-50 text-red-700 border-red-200" },
  "Reembolso": { color: "bg-purple-100 text-purple-800 border-purple-300" },
};

// ---------- HELPERS ----------
function money(n) {
  return `$${Math.round(n).toLocaleString()}`;
}

function getBalance(order) {
  // Balance > 0 => falta por cobrar
  // Balance <= 0 => al día (o saldo a favor si negativo, pero eso lo tratamos aparte)
  return (order?.financials?.total ?? 0) - (order?.financials?.paid ?? 0);
}

function getRefundCredit(order) {
  // Para Reembolso: saldo a favor (lo que debemos pagar) = 75% de lo pagado
  if (!order || order.status !== "Reembolso") return 0;
  const paid = order.financials?.paid ?? 0;
  return paid * 0.75;
}

function isHistorical(order) {
  // Históricos SOLO: Completado o Cancelado
  return order.status === "Completado" || order.status === "Cancelado";
}

function isActive(order) {
  // Activos: no históricos
  return !isHistorical(order);
}

function shouldAppearInDebtList(order) {
  const bal = getBalance(order);
  if (order.status === "Cancelado") return false;
  if (order.status === "Reembolso") return (order.financials?.paid ?? 0) > 0;
  return bal > 0;
}

function buildWaLink(phone, text) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

async function apiGet(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${url} failed (${res.status})`);
  return res.json();
}

async function apiPost(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `POST ${url} failed (${res.status})`);
  return data;
}

async function apiPatch(url, body) {
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `PATCH ${url} failed (${res.status})`);
  return data;
}

const loadProducts = async () => {
  try {
    const data = await apiGet("/api/products"); // <- endpoint que vamos a crear en PHP
    setProducts(Array.isArray(data) ? data : []);
  } catch (e) {
    console.error("Error cargando productos:", e);
    alert("No se pudieron cargar los productos");
    setProducts([]);
  }
};

// ---------- ERROR BOUNDARY ----------
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("App crashed:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 text-white p-6">
          <h1 className="text-2xl font-bold mb-2">Se cayó la app 😵</h1>
          <p className="text-slate-300 mb-4">Mira consola para el error real. Mensaje:</p>
          <pre className="bg-black/40 p-4 rounded-xl overflow-auto text-sm">{String(this.state.error)}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------- LOGIN ----------
function LoginScreen({ onLogin }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (user === "admin" && pass === "atrevido") onLogin();
    else setError("Credenciales incorrectas");
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tighter">
            ATREVIDO<span className="text-blue-600">.</span>
          </h1>
          <p className="text-slate-500 mt-2">Sistema de Gestión de Pedidos</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Usuario</label>
            <input
              type="text"
              className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 ring-blue-500 outline-none transition-all"
              placeholder="Ej: admin"
              value={user}
              onChange={(e) => setUser(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 ring-blue-500 outline-none transition-all"
              placeholder="••••••••"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
            />
          </div>
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          <button className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg flex justify-center items-center gap-2">
            <Lock size={18} /> Ingresar al Sistema
          </button>
        </form>
        <p className="text-center text-xs text-slate-400 mt-6">Atrevido Manager</p>
      </div>
    </div>
  );
}

// ---------- MODAL BASE ----------
function Modal({ title, onClose, children, footer }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h2 className="font-bold text-slate-800">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full">
            <X size={18} className="text-slate-500" />
          </button>
        </div>
        <div className="p-6 max-h-[75vh] overflow-y-auto">{children}</div>
        {footer && <div className="p-5 bg-slate-50 border-t border-slate-100">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- APP ----------
export default function AtrevidoManager() {

// --- loader de pedidos por vista ---
const loadOrdersByScope = async (scope) => {
  try {
    const data = await apiGet(`/api/orders?scope=${scope}`);
    setOrders(data);
  } catch (e) {
    console.error("Error cargando pedidos:", e);
    alert("Error cargando pedidos desde el servidor");
  }
};

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [clients, setClients] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");

  const [viewMode, setViewMode] = useState("dashboard"); // dashboard | kanban | active | history | clients | debt
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState(null);

  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);

  // ------- METRICS -------
  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => isActive(o));

    const totalPending = activeOrders.reduce((acc, o) => {
      const bal = getBalance(o);
      return acc + (bal > 0 ? bal : 0);
    }, 0);

    // liability: reembolso
    const refundLiability = orders.reduce((acc, o) => acc + getRefundCredit(o), 0);

    const weeklyProfit = orders.reduce((acc, o) => acc + ((o.financials?.total ?? 0) - (o.financials?.cost ?? 0)), 0);
    const lastWeekProfit = weeklyProfit * 0.85;
    const growth = lastWeekProfit === 0 ? 0 : ((weeklyProfit - lastWeekProfit) / lastWeekProfit) * 100;

    const productCounts = {};
    orders.forEach((order) => {
      order.items.forEach((item) => {
        productCounts[item.name] = (productCounts[item.name] || 0) + item.qty;
      });
    });
    const topProducts = Object.entries(productCounts).sort(([, a], [, b]) => b - a).slice(0, 3);

    return {
      totalActive: activeOrders.length,
      totalPending,
      refundLiability,
      weeklyProfit,
      growth,
      topProducts,
    };
  }, [orders]);

useEffect(() => {
  async function loadProducts() {
    try {
      setProductsLoading(true);
      setProductsError("");

      // OJO: como tu React corre en pos.atrevido.cl
      // esto apunta a pos.atrevido.cl/api/routes/products.php
      const res = await fetch("/api/routes/products.php");
      const json = await res.json();

      if (!json.ok) throw new Error("API returned ok=false");

      setProducts(Array.isArray(json.data) ? json.data : []);
    } catch (e) {
      console.error(e);
      setProductsError("No se pudieron cargar productos desde la BD.");
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }

  loadProducts();
}, []);

  // ------- SELF TESTS -------  
  useEffect(() => {
    try {
      const demoRefund = {
        id: "T",
        status: "Reembolso",
        financials: { total: 1000, paid: 2000, cost: 0 },
        items: [],
      };
      console.assert(getRefundCredit(demoRefund) === 1500, "Refund credit should be 75% of paid");
      console.assert(shouldAppearInDebtList(demoRefund) === true, "Refund order should appear in debt list");

      const demoDebt = { id: "D", status: "Entregado", financials: { total: 1000, paid: 200, cost: 0 }, items: [] };
      console.assert(getBalance(demoDebt) === 800, "Balance calc failed");
      console.assert(shouldAppearInDebtList(demoDebt) === true, "Debt order should appear in debt list");

      const demoClosed = { id: "C", status: "Completado", financials: { total: 1000, paid: 1000, cost: 0 }, items: [] };
      console.assert(isHistorical(demoClosed) === true, "Completado should be historical");
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn("Self-tests skipped:", e);
    }
  }, []);

  const selectedOrder = useMemo(() => orders.find((o) => o.id === selectedOrderId) || null, [orders, selectedOrderId]);
  const selectedClient = useMemo(() => clients.find((c) => c.id === selectedClientId) || null, [clients, selectedClientId]);

 useEffect(() => {
  if (!isAuthenticated) return;

  (async () => {
    try {
      setIsLoadingData(true);
      setDataError("");

      // Cargamos pedidos activos por defecto
      const [clientsDb, ordersDb] = await Promise.all([
        apiGet("/api/clients"),
        apiGet("/api/orders?scope=active"),
      ]);

      setClients(clientsDb);
      setOrders(ordersDb);
    } catch (e) {
      console.error(e);
      setDataError(String(e?.message || e));
    } finally {
      setIsLoadingData(false);
    }
  })();
}, [isAuthenticated]);

if (!isAuthenticated) {
  return (
    <ErrorBoundary>
      <LoginScreen onLogin={() => setIsAuthenticated(true)} />
    </ErrorBoundary>
  );
}

  // ------- MUTATIONS -------
  const upsertClient = (partial) => {
    setClients((prev) => {
      const idx = prev.findIndex((c) => c.id === partial.id);
      if (idx === -1) return [partial, ...prev];
      const copy = [...prev];
      copy[idx] = { ...copy[idx], ...partial };
      return copy;
    });
  };

const updateOrder = async (orderId, patch) => {
  // update optimista local
  setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));

  try {
    // si cambió estado => PATCH /api/orders/{id}/status
    if (patch.status) {
      await apiPatch(`/api/orders/${orderId}/status`, { status: patch.status });
    }
  } catch (e) {
    console.error(e);
    alert(`No se pudo actualizar el pedido: ${String(e?.message || e)}`);

    // rollback re-cargando desde server
    const ordersDb = await apiGet("/api/orders?scope=active").catch(() => null);
    if (ordersDb) setOrders(ordersDb);
  }
};

  const updateOrderFinancials = (orderId, patchFinancials) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              financials: {
                ...(o.financials || { total: 0, paid: 0, cost: 0 }),
                ...patchFinancials,
              },
            }
          : o
      )
    );
  };

const createOrder = async (newOrder) => {
  try {
    // payload para API
    const payload = {
      client_id: newOrder.clientId ? Number(String(newOrder.clientId).replace(/\D/g, "")) : 0,
      client_name: newOrder.clientName,
      phone: newOrder.phone,
      email: newOrder.email,
      address: newOrder.address,
      deadline: newOrder.deadline || null,
      status: newOrder.status || "Solicitud Recibida",
      notes: newOrder.notes || "",
      items: (newOrder.items || []).map((it) => ({
        product_id: it.productId || null,
        name: it.name,
        qty: Number(it.qty),
        unit_price: Number(it.unitPrice),
      })),
      initial_payment: Number(newOrder.financials?.paid || 0), // si quieres permitir abono inicial
    };

    const created = await apiPost("/api/orders", payload);

    // refrescar pedidos activos y clientes (por si fue cliente nuevo)
    const [clientsDb, ordersDb] = await Promise.all([
      apiGet("/api/clients"),
      apiGet("/api/orders?scope=active"),
    ]);
    setClients(clientsDb);
    setOrders(ordersDb);

    return created;
  } catch (e) {
    console.error(e);
    alert(`No se pudo crear el pedido: ${String(e?.message || e)}`);
  }
};

  // ---------- UI COMPONENTS ----------
  const Sidebar = () => (
    <div
      className={`${isSidebarOpen ? "w-64" : "w-20"} bg-white border-r border-slate-200 transition-all duration-300 flex flex-col shrink-0 z-20`}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b">
        {isSidebarOpen ? (
          <span className="font-extrabold text-slate-900 tracking-tighter text-xl">ATREVIDO.</span>
        ) : (
          <span className="font-bold text-slate-900 text-xl">A.</span>
        )}
        <button onClick={() => setIsSidebarOpen((s) => !s)}>
          <Menu className="text-slate-400" size={20} />
        </button>
      </div>

{isLoadingData && (
  <div className="p-6 text-slate-500">Cargando datos desde la base de datos…</div>
)}
{dataError && (
  <div className="p-6 text-red-600 font-medium">Error cargando datos: {dataError}</div>
)}
{!isLoadingData && !dataError && (
  <>
    {viewMode === "dashboard" && <DashboardView />}
    {viewMode === "kanban" && <KanbanView />}
    {viewMode === "active" && <ActiveOrdersView />}
    {viewMode === "history" && <HistoryOrdersView />}
    {viewMode === "clients" && <ClientsView />}
    {viewMode === "debt" && <DebtView />}
  </>
)}
      <nav className="p-4 space-y-2 flex-1">
        <button
          onClick={() => setViewMode("dashboard")}
          className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
            viewMode === "dashboard" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          <LayoutDashboard size={20} /> {isSidebarOpen && "Dashboard"}
        </button>

        <button
          onClick={() => {setViewMode("kanban"); loadOrdersByScope("active");}}
          className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
            viewMode === "kanban" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          <Kanban size={20} /> {isSidebarOpen && "Producción"}
        </button>

        <button
          onClick={() => setViewMode("active")}
          className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
            viewMode === "active" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          <ShoppingBag size={20} /> {isSidebarOpen && "Pedidos Activos"}
        </button>

        <button
          onClick={() => {
  setViewMode("history");
  loadOrdersByScope("history");}}
        className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
            viewMode === "history" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          <FileText size={20} /> {isSidebarOpen && "Históricos"}
        </button>

        <button
          onClick={() => setViewMode("clients")}
          className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
            viewMode === "clients" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          <Users size={20} /> {isSidebarOpen && "Clientes"}
        </button>

        <button
          onClick={() => {
  setViewMode("debt");
  loadOrdersByScope("debt");
}}
          className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors ${
            viewMode === "debt" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          <Wallet size={20} /> {isSidebarOpen && "Deudas"}
        </button>
      </nav>

      <div className="p-4 space-y-2 border-t border-slate-100">
        <button
          onClick={() => {
  setIsNewOrderOpen(true);
  loadProducts();
}}
          className="w-full bg-blue-600 text-white p-3 rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 font-bold"
        >
          <Plus size={20} /> {isSidebarOpen && "Nuevo"}
        </button>
        <button
          onClick={() => setIsAuthenticated(false)}
          className="w-full text-slate-400 p-2 hover:bg-red-50 hover:text-red-500 rounded-lg flex items-center justify-center gap-2 text-sm"
        >
          <LogOut size={16} /> {isSidebarOpen && "Cerrar Sesión"}
        </button>
      </div>
    </div>
  );

  const PageHeader = () => (
    <header className="h-16 bg-white border-b flex items-center justify-between px-6 shrink-0 z-10">
      <h1 className="font-bold text-lg text-slate-700">
        {viewMode === "dashboard"
          ? "Resumen Ejecutivo"
          : viewMode === "kanban"
          ? "Tablero de Producción"
          : viewMode === "active"
          ? "Pedidos Activos"
          : viewMode === "history"
          ? "Pedidos Históricos"
          : viewMode === "clients"
          ? "Cartera de Clientes"
          : "Gestión de Deudas"}
      </h1>
      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full text-xs font-medium text-slate-600">
          <div className="w-2 h-2 rounded-full bg-green-500"></div> Admin
        </div>
      </div>
    </header>
  );

  const DashboardView = () => (
    <div className="max-w-7xl mx-auto space-y-8 p-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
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

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-start justify-between">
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
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-600" /> Productos Más Vendidos
          </h3>
          <div className="space-y-4">
            {metrics.topProducts.length === 0 ? (
              <p className="text-sm text-slate-400 italic">Aún no hay ventas.</p>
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

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
          <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Clock size={20} className="text-orange-500" /> Actividad Reciente
          </h3>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {orders.slice(0, 7).map((order) => (
              <div
                key={order.id}
                onClick={() => setSelectedOrderId(order.id)}
                className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl cursor-pointer transition-colors border border-transparent hover:border-slate-100"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      STATUS_CONFIG[order.status]?.color?.split(" ")[0] || "bg-gray-400"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold text-slate-700">{order.clientName}</p>
                    <p className="text-xs text-slate-400">
                      {order.items.length} ítems • {order.status}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-medium text-slate-600">{money(order.financials.total)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // ---------- KANBAN (drag simple) ----------
  const KanbanView = () => {
    const onDragStart = (e, orderId) => {
      e.dataTransfer.setData("text/plain", orderId);
    };

    const onDrop = (e, newStatus) => {
      e.preventDefault();
      const orderId = e.dataTransfer.getData("text/plain");
      if (!orderId) return;
      updateOrder(orderId, { status: newStatus });
    };

    const onDragOver = (e) => e.preventDefault();

    return (
      <div className="h-full flex overflow-x-auto p-4 items-start">
        {KANBAN_STEPS.map((step) => (
          <div key={step} className="min-w-[300px] w-[300px] flex flex-col h-full mx-2">
            <div className={`p-3 rounded-t-lg border font-medium text-sm ${STATUS_CONFIG[step]?.color || "bg-slate-50"}`}>
              {step}
            </div>
            <div
              className="bg-slate-100 p-2 flex-1 space-y-2 overflow-y-auto rounded-b-lg border border-t-0"
              onDrop={(e) => onDrop(e, step)}
              onDragOver={onDragOver}
            >
              {orders
                .filter((o) => o.status === step)
                .map((o) => {
                  const bal = getBalance(o);
                  return (
                    <div
                      key={o.id}
                      draggable
                      onDragStart={(e) => onDragStart(e, o.id)}
                      onClick={() => setSelectedOrderId(o.id)}
                      className="bg-white p-3 rounded-lg shadow-sm cursor-pointer hover:shadow-md border border-slate-200"
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <p className="font-bold text-sm text-slate-800 truncate">{o.clientName}</p>
                          <p className="text-xs text-slate-500 line-clamp-2">
                            {o.items.map((it) => `${it.qty}x ${it.name}`).join(", ")}
                          </p>
                        </div>
                        {bal > 0 && <span className="w-2 h-2 rounded-full bg-red-500 mt-1" title="Saldo pendiente"></span>}
                      </div>
                      <div className="flex justify-between text-xs text-slate-500 mt-2">
                        <span className="font-mono">{o.id}</span>
                        <span className="font-mono">{money(o.financials.total)}</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // ---------- LISTAS (activos / históricos) ----------
  const OrdersTable = ({ rows }) => (
    <div className="p-4 h-full overflow-y-auto">
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
            <tr>
              <th className="p-4">ID</th>
              <th className="p-4">Cliente</th>
              <th className="p-4">Estado</th>
              <th className="p-4 text-right">Total</th>
              <th className="p-4 text-right">Saldo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((o) => {
              const bal = getBalance(o);
              const refund = getRefundCredit(o);
              const showRefund = o.status === "Reembolso" && refund > 0;
              return (
                <tr
                  key={o.id}
                  onClick={() => setSelectedOrderId(o.id)}
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="p-4 font-mono text-xs text-slate-500">{o.id}</td>
                  <td className="p-4 font-bold text-slate-800">{o.clientName}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${STATUS_CONFIG[o.status]?.color || "bg-slate-100"}`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="p-4 text-right font-mono">{money(o.financials.total)}</td>
                  <td className="p-4 text-right">
                    {showRefund ? (
                      <span className="text-purple-700 font-bold bg-purple-50 px-2 py-1 rounded text-xs">
                        A favor: {money(refund)}
                      </span>
                    ) : bal > 0 ? (
                      <span className="text-red-600 font-bold bg-red-50 px-2 py-1 rounded text-xs">Falta: {money(bal)}</span>
                    ) : (
                      <span className="text-green-600 text-xs font-medium">Al día</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const ActiveOrdersView = () => {
    // Activos = NO históricos. Incluye Entregado.
    // Si tiene miles de completados, se van a históricos.
    const rows = orders
      .filter((o) => isActive(o))
      // opcional: ordenar por deadline (si existe)
      .slice()
      .sort((a, b) => String(a.deadline || "").localeCompare(String(b.deadline || "")));
    return <OrdersTable rows={rows} />;
  };

  const HistoryOrdersView = () => {
    const rows = orders
      .filter((o) => isHistorical(o))
      .slice()
      .sort((a, b) => String(b.closedAt || b.deadline || "").localeCompare(String(a.closedAt || a.deadline || "")));
    return <OrdersTable rows={rows} />;
  };

  // ---------- CLIENTES ----------
  const ClientsView = () => {
    const enriched = clients.map((c) => {
      const clientOrders = orders.filter((o) => o.clientId === c.id || o.clientName === c.name);
      const totalSpent = clientOrders.reduce((acc, o) => acc + (o.financials?.total ?? 0), 0);
      const totalDebt = clientOrders.reduce((acc, o) => {
        if (o.status === "Reembolso") return acc; // deuda no, es a favor
        const bal = getBalance(o);
        return acc + (bal > 0 ? bal : 0);
      }, 0);
      const refundLiability = clientOrders.reduce((acc, o) => acc + getRefundCredit(o), 0);
      return { ...c, ordersCount: clientOrders.length, totalSpent, totalDebt, refundLiability };
    });

    return (
      <div className="p-4 max-w-7xl mx-auto h-full overflow-hidden flex flex-col">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex-1 overflow-y-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 sticky top-0">
              <tr>
                <th className="p-4">Cliente</th>
                <th className="p-4">Contacto</th>
                <th className="p-4 text-center">Pedidos</th>
                <th className="p-4 text-right">LTV</th>
                <th className="p-4 text-right">Deuda</th>
                <th className="p-4 text-right">Reembolso</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enriched.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.email || "Sin email"}</p>
                  </td>
                  <td className="p-4 text-slate-600">{c.phone || "Sin teléfono"}</td>
                  <td className="p-4 text-center">
                    <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs font-bold">{c.ordersCount}</span>
                  </td>
                  <td className="p-4 text-right font-bold text-slate-700">{money(c.totalSpent)}</td>
                  <td className="p-4 text-right">
                    {c.totalDebt > 0 ? (
                      <span className="text-red-700 font-bold bg-red-50 px-2 py-1 rounded text-xs">{money(c.totalDebt)}</span>
                    ) : (
                      <span className="text-green-600 text-xs font-medium">Al día</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    {c.refundLiability > 0 ? (
                      <span className="text-purple-800 font-bold bg-purple-50 px-2 py-1 rounded text-xs">{money(c.refundLiability)}</span>
                    ) : (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelectedClientId(c.id)}
                      className="text-blue-600 hover:text-blue-800 font-medium text-xs border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition"
                    >
                      Ver Perfil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const ClientProfileModal = ({ client, onClose }) => {
    const clientOrders = orders
      .filter((o) => o.clientId === client.id || o.clientName === client.name)
      .slice()
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

    const totalSpent = clientOrders.reduce((acc, o) => acc + (o.financials?.total ?? 0), 0);
    const totalDebt = clientOrders.reduce((acc, o) => {
      const bal = getBalance(o);
      if (o.status === "Reembolso") return acc;
      return acc + (bal > 0 ? bal : 0);
    }, 0);
    const refundLiability = clientOrders.reduce((acc, o) => acc + getRefundCredit(o), 0);

    return (
      <Modal title={`Perfil: ${client.name}`} onClose={onClose}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500 uppercase font-bold">Contacto</p>
            <div className="mt-2 space-y-1 text-sm text-slate-700">
              <p className="flex items-center gap-2"><Phone size={14} /> {client.phone || "Sin teléfono"}</p>
              <p className="text-slate-600">@ {client.email || "Sin email"}</p>
              <p className="text-slate-600">{client.address || "Sin dirección"}</p>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-xs text-blue-600 uppercase font-bold">Total Comprado (LTV)</p>
            <p className="text-2xl font-bold text-slate-900 mt-2">{money(totalSpent)}</p>
          </div>

          <div className="bg-red-50 border border-red-100 rounded-xl p-4">
            <p className="text-xs text-red-600 uppercase font-bold">Deuda / Reembolso</p>
            <p className="text-lg font-bold text-slate-900 mt-2">Deuda: {money(totalDebt)}</p>
            <p className="text-sm font-bold text-purple-700">Reembolso: {money(refundLiability)}</p>
          </div>
        </div>

        <h3 className="font-bold text-slate-800 mb-3">Pedidos</h3>
        <div className="space-y-2">
          {clientOrders.length === 0 ? (
            <p className="text-sm text-slate-400 italic">Este cliente aún no tiene pedidos.</p>
          ) : (
            clientOrders.map((o) => {
              const bal = getBalance(o);
              const refund = getRefundCredit(o);
              return (
                <div
                  key={o.id}
                  className="p-3 border border-slate-200 rounded-xl hover:border-blue-300 hover:shadow-sm cursor-pointer bg-white"
                  onClick={() => {
                    onClose();
                    setSelectedOrderId(o.id);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono bg-slate-100 px-1.5 rounded text-slate-500">{o.id}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${STATUS_CONFIG[o.status]?.color || "bg-slate-100"}`}>
                        {o.status}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-800 text-sm">{money(o.financials.total)}</p>
                      <p className="text-xs text-slate-400">Entrega: {o.deadline || "—"}</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 mt-2">{o.items.map((it) => it.name).join(", ")}</p>
                  <div className="mt-2 text-xs">
                    {o.status === "Reembolso" ? (
                      <span className="text-purple-800 font-bold bg-purple-50 px-2 py-1 rounded">Reembolsar: {money(refund)}</span>
                    ) : bal > 0 ? (
                      <span className="text-red-700 font-bold bg-red-50 px-2 py-1 rounded">Falta: {money(bal)}</span>
                    ) : (
                      <span className="text-green-700 font-bold bg-green-50 px-2 py-1 rounded">Al día</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Modal>
    );
  };

  // ---------- DEBT VIEW ----------
  const DebtView = () => {
    const debtRows = orders.filter((o) => shouldAppearInDebtList(o));

    const totalToCollect = debtRows.reduce((acc, o) => {
      if (o.status === "Reembolso") return acc;
      const bal = getBalance(o);
      return acc + (bal > 0 ? bal : 0);
    }, 0);

    const totalToRefund = debtRows.reduce((acc, o) => acc + getRefundCredit(o), 0);

    return (
      <div className="p-4 max-w-6xl mx-auto h-full overflow-hidden flex flex-col">
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-red-500 text-white p-6 rounded-2xl flex justify-between items-center shadow-lg">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2"><Wallet /> Por Cobrar</h2>
              <p className="text-red-100 opacity-90">Saldos pendientes de clientes</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-red-100 uppercase font-medium">Total</p>
              <p className="text-3xl font-extrabold">{money(totalToCollect)}</p>
            </div>
          </div>

          <div className="bg-purple-600 text-white p-6 rounded-2xl flex justify-between items-center shadow-lg">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2"><Undo2 /> Reembolsos</h2>
              <p className="text-purple-100 opacity-90">Pagos que tú debes devolver</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-purple-100 uppercase font-medium">Total</p>
              <p className="text-3xl font-extrabold">{money(totalToRefund)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex-1 overflow-y-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200 sticky top-0">
              <tr>
                <th className="p-4">Pedido / Cliente</th>
                <th className="p-4">Estado</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4 text-right">Pagado</th>
                <th className="p-4 text-right">Saldo</th>
                <th className="p-4 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {debtRows.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    ¡Excelente! No tienes saldos pendientes ni reembolsos por pagar.
                  </td>
                </tr>
              ) : (
                debtRows.map((order) => {
                  const bal = getBalance(order);
                  const refund = getRefundCredit(order);
                  const isRefund = order.status === "Reembolso";

                  const link = isRefund
                    ? buildWaLink(
                        order.phone,
                        `Hola ${order.clientName}, te confirmo que corresponde un reembolso por ${money(refund)} (75% de tu pago). En breve te comparto comprobante.`
                      )
                    : buildWaLink(
                        order.phone,
                        `Hola ${order.clientName}, recordatorio amable: tienes un saldo pendiente de ${money(bal)} por tu pedido (${order.items?.[0]?.name || "pedido"}).`
                      );

                  return (
                    <tr key={order.id} className={isRefund ? "hover:bg-purple-50/40" : "hover:bg-red-50/30"}>
                      <td className="p-4">
                        <p className="font-bold text-slate-800">{order.clientName}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {order.id} • {order.items?.[0]?.name || "(sin items)"}
                        </p>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${STATUS_CONFIG[order.status]?.color || "bg-slate-100"}`}>
                          {order.status}
                        </span>
                        {isRefund && (
                          <div className="mt-1 text-xs text-purple-700 font-bold flex items-center gap-1">
                            <AlertCircle size={14} /> Debes pagar reembolso
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right text-slate-600 font-mono">{money(order.financials.total)}</td>
                      <td className={`p-4 text-right font-mono ${isRefund ? "text-purple-700" : "text-green-600"}`}>{money(order.financials.paid)}</td>
                      <td className="p-4 text-right">
                        {isRefund ? (
                          <span className="text-purple-800 font-extrabold bg-purple-50 px-2 py-1 rounded text-xs">A favor: {money(refund)}</span>
                        ) : (
                          <span className="text-red-700 font-extrabold bg-red-50 px-2 py-1 rounded text-xs">Falta: {money(bal)}</span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        <a
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-sm ${
                            isRefund ? "bg-purple-600 hover:bg-purple-700 text-white" : "bg-green-500 hover:bg-green-600 text-white"
                          }`}
                        >
                          <MessageCircle size={14} /> {isRefund ? "Coordinar" : "Cobrar"}
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // ---------- NUEVO PEDIDO (modal) ----------
  const NewOrderModal = ({ onClose, products, productsLoading, productsError }) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [showSuggestions, setShowSuggestions] = useState(false);

    const [form, setForm] = useState({
      clientId: null,
      clientName: "",
      phone: "",
      email: "",
      address: "",
      deadline: "",
      status: "Solicitud Recibida",
      items: [],
      notes: "",
      financials: { total: 0, paid: 0, cost: 0 },
    });

    const filteredClients = useMemo(() => {
      const t = searchTerm.trim().toLowerCase();
      if (!t) return [];
      return clients.filter((c) => c.name.toLowerCase().includes(t));
    }, [clients, searchTerm]);

const addItem = (prod) => {
  setForm((prev) => {
    const nextItems = [
      ...prev.items,
      {
        productId: String(prod.id),
        name: prod.name,
        qty: 1,
        unitPrice: Number(prod.price) || 0,
      },
    ];

    const total = nextItems.reduce((acc, it) => acc + it.qty * it.unitPrice, 0);

    return {
      ...prev,
      items: nextItems,
      financials: { ...prev.financials, total },
    };
  });
};

    const updateQty = (idx, qty) => {
      setForm((prev) => {
        const nextItems = prev.items.map((it, i) => (i === idx ? { ...it, qty: Math.max(1, Number(qty) || 1) } : it));
        const total = nextItems.reduce((acc, it) => acc + it.qty * it.unitPrice, 0);
        return { ...prev, items: nextItems, financials: { ...prev.financials, total } };
      });
    };

    const selectClient = (c) => {
      setForm((prev) => ({
        ...prev,
        clientId: c.id,
        clientName: c.name,
        phone: c.phone || "",
        email: c.email || "",
        address: c.address || "",
      }));
      setSearchTerm(c.name);
      setShowSuggestions(false);
    };

    const save = () => {
      if (!form.clientName.trim()) {
        alert("Falta el nombre del cliente");
        return;
      }
      if (form.items.length === 0) {
        alert("Agrega al menos un producto");
        return;
      }
      createOrder(form);
      onClose();
      setViewMode("kanban");
    };

    return (
      <Modal
        title="Nuevo Pedido"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-100">
              Cancelar
            </button>
            <button onClick={save} className="px-6 py-2 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800">
              Guardar
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Cliente (buscar o crear)</label>
            <input
              value={searchTerm}
              onChange={(e) => {
                const v = e.target.value;
                setSearchTerm(v);
                setShowSuggestions(true);
                setForm((prev) => ({ ...prev, clientId: null, clientName: v }));
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Escribe el nombre..."
              className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 ring-blue-500 outline-none"
            />
            {showSuggestions && searchTerm.trim().length > 0 && (
              <div className="mt-2 border border-slate-200 rounded-xl overflow-hidden bg-white shadow">
                {filteredClients.length > 0 ? (
                  filteredClients.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => selectClient(c)}
                      className="w-full text-left px-4 py-3 hover:bg-blue-50 flex justify-between"
                    >
                      <span className="font-medium text-slate-800">{c.name}</span>
                      <span className="text-slate-400 text-sm">{c.phone}</span>
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-blue-700 bg-blue-50">
                    Se creará un nuevo cliente: <b>“{searchTerm}”</b>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 uppercase font-bold">Teléfono</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full mt-1 p-2 bg-slate-50 border border-slate-200 rounded text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 uppercase font-bold">Correo</label>
                <input
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full mt-1 p-2 bg-slate-50 border border-slate-200 rounded text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-slate-400 uppercase font-bold">Dirección</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full mt-1 p-2 bg-slate-50 border border-slate-200 rounded text-sm"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Fecha Entrega</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                  className="w-full p-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Estado Inicial</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full p-2 border rounded-lg bg-white"
                >
                  {KANBAN_STEPS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 mb-1">Observaciones</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                rows={5}
                className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 ring-blue-500 outline-none"
                placeholder="Notas internas, acuerdos, detalles de diseño, etc."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <h3 className="font-bold text-slate-700 mb-3">Catálogo</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
  {productsLoading && (
    <p className="text-sm text-slate-400 italic">Cargando productos...</p>
  )}

  {productsError && (
    <p className="text-sm text-red-600 font-medium">{productsError}</p>
  )}

  {!productsLoading && !productsError && products.length === 0 && (
    <p className="text-sm text-slate-400 italic">
      No hay productos activos en la BD.
    </p>
  )}

  {!productsLoading &&
    !productsError &&
    products.map((prod) => (
      <button
        key={prod.id}
        onClick={() => addItem(prod)}
        className="w-full flex justify-between items-center p-2 bg-white border border-slate-200 rounded hover:border-blue-400 hover:shadow-sm transition-all text-left"
      >
        <span className="text-sm text-slate-700">{prod.name}</span>
        <span className="text-xs font-bold text-green-700 bg-green-50 px-2 py-1 rounded">
          {money(prod.price)}
        </span>
      </button>
    ))}
</div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4">
              <h3 className="font-bold text-slate-700 mb-3">Resumen</h3>
              {form.items.length === 0 ? (
                <p className="text-sm text-slate-400 italic">Agrega productos del catálogo…</p>
              ) : (
                <div className="space-y-2">
                  {form.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center text-sm border-b border-slate-100 pb-2">
                      <div>
                        <div className="font-medium text-slate-800">{it.name}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-slate-400">Cant:</span>
                          <input
                            type="number"
                            min="1"
                            value={it.qty}
                            onChange={(e) => updateQty(idx, e.target.value)}
                            className="w-16 p-1 text-center border rounded text-xs"
                          />
                        </div>
                      </div>
                      <span className="font-mono text-slate-700">{money(it.unitPrice * it.qty)}</span>
                    </div>
                  ))}

                  <div className="pt-3 flex justify-between items-center text-lg font-bold text-slate-900">
                    <span>Total</span>
                    <span>{money(form.financials.total)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </Modal>
    );
  };

  // ---------- DETALLE PEDIDO (incluye Cerrar pedido con validación de deuda) ----------
  const OrderDetailModal = ({ order, onClose }) => {
    const [localStatus, setLocalStatus] = useState(order.status);
    const [localNotes, setLocalNotes] = useState(order.notes || "");
    const [abono, setAbono] = useState("");

    const [closeChoice, setCloseChoice] = useState("Completado");
    const [closeError, setCloseError] = useState("");

    useEffect(() => {
      setLocalStatus(order.status);
      setLocalNotes(order.notes || "");
    }, [order.id]);

    const bal = getBalance({ ...order, status: localStatus });
    const refund = getRefundCredit(order);

    const canClose = bal <= 0 && order.status !== "Reembolso"; // Reembolso no se cierra aquí

    const saveStatus = () => {
      updateOrder(order.id, { status: localStatus, notes: localNotes });
      onClose();
    };

 const applyAbono = async () => {
  const n = Number(abono);
  if (!Number.isFinite(n) || n <= 0) {
    alert("Ingresa un abono válido");
    return;
  }
  try {
    await apiPost(`/api/orders/${order.id}/payment`, { amount: n });

    // refrescar activos
    const ordersDb = await apiGet("/api/orders?scope=active");
    setOrders(ordersDb);

    setAbono("");
  } catch (e) {
    console.error(e);
    alert(`No se pudo registrar el abono: ${String(e?.message || e)}`);
  }
};

    const notifyWhatsApp = () => {
      const o = orders.find((x) => x.id === order.id) || order;
      const balanceNow = getBalance(o);
      const msg = `Hola ${o.clientName}. Tu pedido está en estado: *${o.status}*. Total: ${money(o.financials.total)}. Pagado: ${money(o.financials.paid)}. Saldo: ${money(Math.max(0, balanceNow))}.`;
      window.open(buildWaLink(o.phone, msg), "_blank");
    };

 const closeOrder = async () => {
  setCloseError("");
  try {
    const res = await apiPost(`/api/orders/${order.id}/close`, { reason: closeChoice });

    if (res?.ok) {
      // refrescar pedidos: activos e históricos según tu vista
      if (viewMode === "history") {
        const historyDb = await apiGet("/api/orders?scope=history");
        setOrders(historyDb);
      } else {
        const activeDb = await apiGet("/api/orders?scope=active");
        setOrders(activeDb);
      }
      onClose();
      setViewMode("history");
      return;
    }
  } catch (e) {
    // backend responde 409 con missing
    const msg = String(e?.message || e);
    setCloseError(msg);
  }
};


    return (
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex justify-end">
        <div className="bg-white w-full max-w-xl h-full shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300 flex flex-col">
          <div className="p-6 border-b flex justify-between items-start sticky top-0 bg-white z-10">
            <div>
              <button
                className="text-left"
                onClick={() => {
                  setSelectedClientId(order.clientId);
                }}
              >
                <h2 className="text-2xl font-bold text-slate-800 hover:text-blue-600 hover:underline">{order.clientName}</h2>
              </button>
              <div className="flex items-center gap-2 text-slate-500 text-sm mt-1">
                <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-mono">{order.id}</span>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full">
              <X size={22} className="text-slate-400" />
            </button>
          </div>

          <div className="p-6 space-y-6 flex-1">
            {/* Estado */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-slate-700 text-sm uppercase">Estado</h3>
                <span className={`px-2 py-1 rounded-full text-xs font-bold ${STATUS_CONFIG[localStatus]?.color || "bg-slate-100"}`}>{localStatus}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {WORKFLOW_STEPS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setLocalStatus(s)}
                    className={`text-xs p-2 rounded border text-left transition-all ${
                      localStatus === s ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              {order.status === "Reembolso" && (
                <div className="mt-3 p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-sm font-bold flex items-center gap-2">
                  <Undo2 size={16} /> Este pedido requiere reembolso: {money(refund)} (75% de {money(order.financials.paid)} pagado)
                </div>
              )}
            </div>

            {/* Acciones rápidas */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={notifyWhatsApp}
                className="flex items-center justify-center gap-2 bg-green-500 text-white py-3 rounded-lg font-bold hover:bg-green-600 transition shadow-lg shadow-green-200"
              >
                <MessageCircle size={18} /> Notificar
              </button>
              <button
                onClick={saveStatus}
                className="flex items-center justify-center gap-2 bg-slate-100 text-slate-700 py-3 rounded-lg font-bold hover:bg-slate-200 transition"
              >
                <CheckCircle2 size={18} /> Guardar
              </button>
            </div>

            {/* Detalle items */}
            <div className="space-y-3">
              <h3 className="font-bold text-slate-800 border-b pb-2">Detalle</h3>
              <div className="bg-white border border-slate-100 rounded-lg overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="p-3">Ítem</th>
                      <th className="p-3 text-right">Cant.</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {order.items.map((item, i) => (
                      <tr key={i}>
                        <td className="p-3 text-slate-700">{item.name}</td>
                        <td className="p-3 text-right text-slate-500">{item.qty}</td>
                        <td className="p-3 text-right font-mono text-slate-700">{money(item.unitPrice * item.qty)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Finanzas */}
              <div className="bg-slate-900 text-white p-4 rounded-xl flex justify-between items-center shadow-xl">
                <div>
                  <p className="text-xs text-slate-400 uppercase">Saldo</p>
                  {order.status === "Reembolso" ? (
                    <p className="text-xl font-bold text-purple-300">A favor: {money(refund)}</p>
                  ) : (
                    <p className={`text-xl font-bold ${bal > 0 ? "text-red-400" : "text-green-300"}`}>{bal > 0 ? `Falta ${money(bal)}` : "Al día"}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 uppercase">Total</p>
                  <p className="text-lg font-bold text-white">{money(order.financials.total)}</p>
                  <p className="text-xs text-slate-300">Pagado: {money(order.financials.paid)}</p>
                </div>
              </div>

              {/* Abono */}
              {order.status !== "Reembolso" && (
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2"><Wallet size={16} /> Abono</h4>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      value={abono}
                      onChange={(e) => setAbono(e.target.value)}
                      className="flex-1 p-2 border border-slate-200 rounded-lg"
                      placeholder="Monto abonado"
                    />
                    <button onClick={applyAbono} className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700">
                      Aplicar
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-2">Esto suma al “Pagado” y recalcula el saldo automáticamente.</p>
                </div>
              )}

              {/* Observaciones */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-800 mb-2">Observaciones</h4>
                <textarea
                  value={localNotes}
                  onChange={(e) => setLocalNotes(e.target.value)}
                  rows={5}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 ring-blue-500 outline-none"
                  placeholder="Notas internas, acuerdos, datos de diseño, etc."
                />
              </div>

              {/* Cerrar pedido */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-slate-800 flex items-center gap-2"><Truck size={16} /> Cerrar pedido</h4>
                    <p className="text-xs text-slate-500 mt-1">Mueve el pedido a Históricos (Completado o Cancelado).</p>
                  </div>
                  <select
                    value={closeChoice}
                    onChange={(e) => setCloseChoice(e.target.value)}
                    className="p-2 border border-slate-200 rounded-lg bg-white text-sm"
                    disabled={!canClose}
                    title={!canClose ? "Solo disponible si no hay deuda" : ""}
                  >
                    <option value="Completado">Completado</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                </div>

                {closeError && (
                  <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium flex items-center gap-2">
                    <AlertCircle size={16} /> {closeError}
                  </div>
                )}

                {!canClose && order.status !== "Reembolso" && bal > 0 && (
                  <div className="mt-3 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-sm font-medium flex items-center gap-2">
                    <AlertCircle size={16} /> Falta por cobrar <b>{money(bal)}</b>. No se puede cerrar.
                  </div>
                )}

                <button
                  onClick={closeOrder}
                  disabled={!canClose}
                  className={`mt-4 w-full py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition ${
                    canClose ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-slate-200 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  {closeChoice === "Completado" ? <CheckCircle2 size={18} /> : <Ban size={18} />} Cerrar pedido
                </button>

                {order.status === "Reembolso" && (
                  <div className="mt-3 p-3 bg-purple-50 border border-purple-200 text-purple-800 rounded-lg text-sm font-medium flex items-center gap-2">
                    <AlertCircle size={16} /> Los pedidos en <b>Reembolso</b> no se cierran desde aquí. Gestiona el pago del reembolso.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ---------- MAIN RENDER ----------
  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
        <Sidebar />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <PageHeader />

          <div className="flex-1 overflow-hidden relative">
            {viewMode === "dashboard" && <DashboardView />}
            {viewMode === "kanban" && <KanbanView />}
            {viewMode === "active" && <ActiveOrdersView />}
            {viewMode === "history" && <HistoryOrdersView />}
            {viewMode === "clients" && <ClientsView />}
            {viewMode === "debt" && <DebtView />}
          </div>
        </div>

        {/* Modales */}
{isNewOrderOpen && (
  <NewOrderModal
    onClose={() => setIsNewOrderOpen(false)}
    products={products}
    productsLoading={productsLoading}
    productsError={productsError}
  />
)}
        {selectedOrder && <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrderId(null)} />}

        {selectedClient && <ClientProfileModal client={selectedClient} onClose={() => setSelectedClientId(null)} />}
      </div>
    </ErrorBoundary>
  );
}