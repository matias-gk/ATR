import React, { useState } from "react";
import Modal from "../Modal";

const Input = ({ label, name, type = "text", value, onChange }) => (
    <div>
        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
        <input
            type={type}
            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
            value={value || ""}
            onChange={(e) => onChange(name, e.target.value)}
        />
    </div>
);

const Select = ({ label, name, options, value, onChange }) => (
    <div>
        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
        <select
            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
            value={value || ""}
            onChange={(e) => onChange(name, e.target.value)}
        >
            {options.map((opt) => (
                <option key={opt} value={opt}>
                    {opt}
                </option>
            ))}
        </select>
    </div>
);

export default function EditClientModal({ client, onClose, onUpdate }) {
    const [formData, setFormData] = useState({
        nombre: client.nombre || client.name || "",
        rut: client.rut || "",
        telefono: client.phone || client.telefono || "",
        email: client.email || "",
        direccion: client.address || client.direccion || "",
        comuna: client.comuna || "",
        instagram: client.instagram || "",
        notas: client.notas || "",
        tipo: client.tipo || "Particular",
        razon_social: client.razon_social || "",
        giro: client.giro || "",
        origen: client.origen || "",
        estado: client.estado || "Activo",
    });

    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await onUpdate(client.id, formData);
            onClose();
        } catch (error) {
            alert("Error al actualizar cliente: " + error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleFieldChange = (name, value) => {
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    return (
        <Modal title={`Editar: ${formData.nombre}`} onClose={onClose}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Nombre / Razón Social" name="nombre" value={formData.nombre} onChange={handleFieldChange} />
                    <Input label="RUT" name="rut" value={formData.rut} onChange={handleFieldChange} />
                    <Input label="Teléfono" name="telefono" value={formData.telefono} onChange={handleFieldChange} />
                    <Input label="Email" name="email" type="email" value={formData.email} onChange={handleFieldChange} />
                    <div className="md:col-span-2">
                        <Input label="Dirección" name="direccion" value={formData.direccion} onChange={handleFieldChange} />
                    </div>
                    <Input label="Comuna" name="comuna" value={formData.comuna} onChange={handleFieldChange} />
                    <Input label="Instagram" name="instagram" value={formData.instagram} onChange={handleFieldChange} />
                    <Select label="Tipo" name="tipo" options={["Particular", "Empresa", "Revendedor"]} value={formData.tipo} onChange={handleFieldChange} />
                    <Select label="Estado" name="estado" options={["Activo", "Inactivo", "Potencial"]} value={formData.estado} onChange={handleFieldChange} />
                </div>

                {formData.tipo === "Empresa" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <Input label="Razón Social (Legal)" name="razon_social" value={formData.razon_social} onChange={handleFieldChange} />
                        <Input label="Giro" name="giro" value={formData.giro} onChange={handleFieldChange} />
                    </div>
                )}

                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Notas / Observaciones</label>
                    <textarea
                        className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm h-24"
                        value={formData.notas}
                        onChange={(e) => handleFieldChange("notas", e.target.value)}
                    />

                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-bold transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all disabled:opacity-50"
                    >
                        {saving ? "Guardando..." : "Guardar Cambios"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
