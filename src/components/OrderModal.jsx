import React, { useState, useEffect } from 'react';
import { X, Save, Copy, Check, Store, Bike, Receipt, DollarSign } from 'lucide-react';
import { getLocalDateString, buildSigoBillingText } from '../utils/helpers';

const INITIAL_FORM = {
  deliveryDate: getLocalDateString(),
  deliveryTime: '15:00',
  deliveryType: 'retiro',
  recipientName: '',
  recipientPhone: '',
  address: '',
  reference: '',
  orderDetails: '',
  billingType: 'consumidor_final',
  billingData: {
    businessName: '',
    taxId: '',
    email: '',
    city: 'Latacunga',
    phone: ''
  },
  paymentStatus: 'no_pagado',
  totalAmount: '',
  paidAmount: '',
  pendingBalance: 0,
  billedInSigo: false,
  deliveryDriver: 'Sin asignar',
  deliveryCost: '',
  status: 'agendado'
};

export default function OrderModal({ isOpen, onClose, onSave, editingOrder }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [copiedSigo, setCopiedSigo] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingOrder) {
      setForm({
        ...INITIAL_FORM,
        ...editingOrder,
        totalAmount: editingOrder.totalAmount ?? '',
        paidAmount: editingOrder.paidAmount ?? '',
        deliveryCost: editingOrder.deliveryCost ?? '',
        billingData: {
          ...INITIAL_FORM.billingData,
          ...(editingOrder.billingData || {})
        }
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        deliveryDate: getLocalDateString()
      });
    }
  }, [editingOrder, isOpen]);

  const totalNum = parseFloat(form.totalAmount) || 0;
  const paidNum = parseFloat(form.paidAmount) || 0;
  const calculatedBalance =
    form.paymentStatus === 'abona'
      ? Math.max(0, Number((totalNum - paidNum).toFixed(2)))
      : form.paymentStatus === 'no_pagado'
      ? totalNum
      : 0;

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleBillingChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      billingData: {
        ...prev.billingData,
        [field]: value
      }
    }));
  };

  const handleCopySigoModal = async () => {
    const text = buildSigoBillingText(form);
    await navigator.clipboard.writeText(text);
    setCopiedSigo(true);
    setTimeout(() => setCopiedSigo(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.recipientName.trim() || !form.recipientPhone.trim() || !form.orderDetails.trim()) {
      alert('Por favor completa el nombre, teléfono y detalle del pedido.');
      return;
    }

    const payload = {
      deliveryDate: form.deliveryDate,
      deliveryTime: form.deliveryTime,
      deliveryType: form.deliveryType,
      recipientName: form.recipientName.trim(),
      recipientPhone: form.recipientPhone.trim(),
      address: form.deliveryType === 'domicilio' ? form.address.trim() : '',
      reference: form.deliveryType === 'domicilio' ? form.reference.trim() : '',
      orderDetails: form.orderDetails.trim(),
      billingType: form.billingType,
      billingData:
        form.billingType === 'factura_datos'
          ? {
              businessName: form.billingData.businessName.trim(),
              taxId: form.billingData.taxId.trim(),
              email: form.billingData.email.trim(),
              city: form.billingData.city.trim(),
              phone: form.billingData.phone.trim()
            }
          : null,
      paymentStatus: form.paymentStatus,
      totalAmount: totalNum,
      paidAmount:
        form.paymentStatus === 'abona'
          ? paidNum
          : form.paymentStatus === 'pagado'
          ? totalNum
          : 0,
      pendingBalance: calculatedBalance,
      billedInSigo: Boolean(form.billedInSigo),
      deliveryDriver: form.deliveryType === 'domicilio' ? form.deliveryDriver : 'Sin asignar',
      deliveryCost: form.deliveryType === 'domicilio' ? parseFloat(form.deliveryCost) || 0 : 0,
      status: form.status
    };

    setSaving(true);
    onClose();
    try {
      await onSave(payload, editingOrder?.id);
    } catch (error) {
      console.error('Error al guardar pedido:', error);
      alert('Ocurrió un error al sincronizar con Firebase. Revisa tu conexión.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-pink-600 text-white flex items-center justify-between shrink-0">
          <h2 className="text-lg font-extrabold tracking-tight">
            {editingOrder ? 'Editar Pedido' : 'Nuevo Pedido — DONUTTERAPIA LATACUNGA'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-pink-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Fecha Entrega/Retiro *
              </label>
              <input
                type="date"
                required
                value={form.deliveryDate}
                onChange={(e) => handleChange('deliveryDate', e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-pink-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Hora Exacta *
              </label>
              <input
                type="time"
                required
                value={form.deliveryTime}
                onChange={(e) => handleChange('deliveryTime', e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-pink-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Modalidad *
              </label>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleChange('deliveryType', 'retiro')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${
                    form.deliveryType === 'retiro'
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  Retiro
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('deliveryType', 'domicilio')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${
                    form.deliveryType === 'domicilio'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Bike className="w-3.5 h-3.5" />
                  Envío
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Datos de Entrega / Recepción
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre de quien recibe/retira *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: María Fernanda López"
                  value={form.recipientName}
                  onChange={(e) => handleChange('recipientName', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-pink-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Teléfono de contacto *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ej: 0991234567"
                  value={form.recipientPhone}
                  onChange={(e) => handleChange('recipientPhone', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-pink-500 focus:outline-none"
                />
              </div>
            </div>

            {form.deliveryType === 'domicilio' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-purple-900 mb-1">
                    Dirección exacta *
                  </label>
                  <input
                    type="text"
                    required={form.deliveryType === 'domicilio'}
                    placeholder="Calle principal, secundaria, # casa o Edif."
                    value={form.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    className="w-full bg-white border border-purple-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-purple-900 mb-1">
                    Referencia para el repartidor
                  </label>
                  <input
                    type="text"
                    placeholder="Frente al parque, portón negro..."
                    value={form.reference}
                    onChange={(e) => handleChange('reference', e.target.value)}
                    className="w-full bg-white border border-purple-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detalle del Pedido (Sabores, cajas, dedicatoria, extras) *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Ej: Caja x12 surtida (4 Oreo, 4 Nutella, 4 Glaseadas). Tarjeta: ¡Feliz Cumpleaños!"
              value={form.orderDetails}
              onChange={(e) => handleChange('orderDetails', e.target.value)}
              className="w-full border border-slate-300 rounded-xl p-3 text-sm font-medium focus:ring-2 focus:ring-pink-500 focus:outline-none"
            />
          </div>

          <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1">
                <DollarSign className="w-4 h-4" />
                Control de Pagos
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'pagado', label: 'Pagado' },
                { id: 'no_pagado', label: 'Aún no paga' },
                { id: 'abona', label: 'Abona' }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleChange('paymentStatus', st.id)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                    form.paymentStatus === st.id
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Valor Total Pedido ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.totalAmount}
                  onChange={(e) => handleChange('totalAmount', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {form.paymentStatus === 'abona' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Monto Abonado ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={form.paidAmount}
                      onChange={(e) => handleChange('paidAmount', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-amber-900 mb-1">
                      Saldo Pendiente ($)
                    </label>
                    <div className="w-full bg-amber-100 border border-amber-300 rounded-xl px-3 py-2 text-sm font-extrabold text-amber-900">
                      ${calculatedBalance.toFixed(2)}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-orange-50/60 p-4 rounded-xl border border-orange-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-orange-900 flex items-center gap-1">
                <Receipt className="w-4 h-4" />
                Facturación Ecuador & Contifico SIGO
              </h3>

              <label className="inline-flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-orange-300 shadow-2xs">
                <input
                  type="checkbox"
                  checked={form.billedInSigo}
                  onChange={(e) => handleChange('billedInSigo', e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
                />
                <span className="text-xs font-extrabold text-slate-800">
                  Facturado en Contifico SIGO
                </span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleChange('billingType', 'consumidor_final')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  form.billingType === 'consumidor_final'
                    ? 'bg-slate-800 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Consumidor Final
              </button>
              <button
                type="button"
                onClick={() => handleChange('billingType', 'factura_datos')}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  form.billingType === 'factura_datos'
                    ? 'bg-slate-800 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                Factura con Datos
              </button>
            </div>

            {form.billingType === 'factura_datos' && (
              <div className="space-y-3 pt-2 border-t border-orange-200">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopySigoModal}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white transition"
                  >
                    {copiedSigo ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedSigo ? '¡Datos copiados!' : 'Copiar datos para SIGO'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nombres / Razón Social *
                    </label>
                    <input
                      type="text"
                      required={form.billingType === 'factura_datos'}
                      value={form.billingData.businessName}
                      onChange={(e) => handleBillingChange('businessName', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cédula / RUC *
                    </label>
                    <input
                      type="text"
                      required={form.billingType === 'factura_datos'}
                      placeholder="10 o 13 dígitos"
                      value={form.billingData.taxId}
                      onChange={(e) => handleBillingChange('taxId', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Correo electrónico *
                    </label>
                    <input
                      type="email"
                      required={form.billingType === 'factura_datos'}
                      value={form.billingData.email}
                      onChange={(e) => handleBillingChange('email', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Ciudad
                      </label>
                      <input
                        type="text"
                        value={form.billingData.city}
                        onChange={(e) => handleBillingChange('city', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Teléfono
                      </label>
                      <input
                        type="tel"
                        value={form.billingData.phone}
                        onChange={(e) => handleBillingChange('phone', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-pink-600 hover:bg-pink-700 disabled:opacity-50 flex items-center gap-2 shadow-md transition"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : editingOrder ? 'Guardar Cambios' : 'Crear Pedido'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
} //
