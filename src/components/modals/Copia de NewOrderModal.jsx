import React, { useMemo, useState } from "react";
import Modal from "../Modal";
import { KANBAN_STEPS } from "../../config/workflow";

export default function NewOrderModal({
  onClose,
  products,
  productsLoading,
  productsError,

  // data + helpers desde App
  clients,
  money,

  // acciones desde App
  onCreateOrder,      // (form) => Promise | void
  onAfterCreateOrder, // opcional: para cambiar vista, etc
}) {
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
    return clients.filter((c) => (c.name || "").toLowerCase().includes(t));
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
      const nextItems = prev.items.map((it, i) =>
        i === idx ? { ...it, qty: Math.max(1, Number(qty) || 1) } : it
      );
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

  const save = async () => {
    if (!form.clientName.trim()) {
      alert("Falta el nombre del cliente");
      return;
    }
    if (form.items.length === 0) {
      alert("Agrega al menos un producto");
      return;
    }

    try {
      await onCreateOrder?.(form);
      onAfterCreateOrder?.();
      onClose();
    } catch (e) {
      console.error(e);
      alert(`No se pudo crear el pedido: ${String(e?.message || e)}`);
    }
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
              {productsLoading && <p className="text-sm text-slate-400 italic">Cargando productos...</p>}
              {productsError && <p className="text-sm text-red-600 font-medium">{productsError}</p>}
              {!productsLoading && !productsError && products.length === 0 && (
                <p className="text-sm text-slate-400 italic">No hay productos activos en la BD.</p>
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
}