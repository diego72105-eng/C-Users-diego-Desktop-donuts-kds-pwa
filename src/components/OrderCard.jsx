import React, { useState } from 'react';
import {
  Clock,
  Store,
  Bike,
  Phone,
  MapPin,
  Copy,
  Check,
  Edit3,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Receipt,
  DollarSign,
  AlertTriangle
} from 'lucide-react';
import {
  getTimeUrgency,
  buildWhatsAppDeliveryMessage,
  buildSigoBillingText,
  formatShortDate
} from '../utils/helpers';

const STATUS_FLOW = [
  { id: 'agendado', label: 'Agendado', nextLabel: 'Preparar' },
  { id: 'preparacion', label: 'En Prep.', nextLabel: 'Marcar Listo' },
  { id: 'listo', label: 'Listo', nextLabel: 'Entregado' },
  { id: 'entregado', label: 'Entregado', nextLabel: null }
];

export default function OrderCard({
  order,
  now,
  onStatusChange,
  onUpdateField,
  onEdit,
  onDelete
}) {
  const [copiedWa, setCopiedWa] = useState(false);
  const [copiedSigo, setCopiedSigo] = useState(false);

  const safeStatus = order.status || 'agendado';
  const urgency = getTimeUrgency(order.deliveryDate, order.deliveryTime, safeStatus, now);
  const currentIdx = STATUS_FLOW.findIndex((s) => s.id === safeStatus);
  const activeIdx = currentIdx === -1 ? 0 : currentIdx;
  const prevStatus = activeIdx > 0 ? STATUS_FLOW[activeIdx - 1] : null;
  const nextStatus = activeIdx < STATUS_FLOW.length - 1 ? STATUS_FLOW[activeIdx + 1] : null;

  const isDelivery = order.deliveryType === 'domicilio';

  let borderStyle = 'border-l-4 border-l-emerald-500 border-slate-200';
  let timeBadgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';

  if (urgency.level === 'delivered') {
    borderStyle = 'border-l-4 border-l-slate-400 border-slate-200 opacity-85';
    timeBadgeStyle = 'bg-slate-100 text-slate-600 border-slate-200';
  } else if (urgency.level === 'critical') {
    borderStyle = 'border-2 border-red-500 border-l-8 border-l-red-600 urgent-card-blink bg-red-50/30';
    timeBadgeStyle = 'bg-red-600 text-white border-red-700 font-bold animate-pulse-fast';
  } else if (urgency.level === 'warning') {
    borderStyle = 'border-l-4 border-l-amber-500 border-amber-300 bg-amber-50/20';
    timeBadgeStyle = 'bg-amber-100 text-amber-800 border-amber-300 font-semibold';
  }

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppDeliveryMessage(order);
    await navigator.clipboard.writeText(text);
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2000);
  };

  const handleCopySigo = async () => {
    const text = buildSigoBillingText(order);
    await navigator.clipboard.writeText(text);
    setCopiedSigo(true);
    setTimeout(() => setCopiedSigo(false), 2000);
  };

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border p-3.5 transition-all flex flex-col gap-2.5 ${borderStyle}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-base font-extrabold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg">
            <Clock className="w-4 h-4 text-pink-600" />
            {order.deliveryTime}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {formatShortDate(order.deliveryDate)}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full border ${timeBadgeStyle}`}>
            {urgency.level === 'critical' && (
              <AlertTriangle className="w-3 h-3 inline mr-1 -mt-0.5" />
            )}
            {urgency.label}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(order)}
            title="Editar pedido"
            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(order)}
            title="Eliminar pedido"
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {isDelivery ? (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md bg-purple-100 text-purple-800">
            <Bike className="w-3.5 h-3.5" />
            Domicilio
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md bg-sky-100 text-sky-800">
            <Store className="w-3.5 h-3.5" />
            Retiro en Tienda
          </span>
        )}

        {order.paymentStatus === 'pagado' && (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
            <DollarSign className="w-3 h-3" />
            Pagado {order.totalAmount > 0 ? `($${Number(order.totalAmount).toFixed(2)})` : ''}
          </span>
        )}
        {order.paymentStatus === 'no_pagado' && (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
            <DollarSign className="w-3 h-3" />
            Por Cobrar {order.totalAmount > 0 ? `$${Number(order.totalAmount).toFixed(2)}` : ''}
          </span>
        )}
        {order.paymentStatus === 'abona' && (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
            <DollarSign className="w-3 h-3" />
            Saldo: ${Number(order.pendingBalance || 0).toFixed(2)}
          </span>
        )}

        <button
          type="button"
          onClick={() => onUpdateField(order.id, { billedInSigo: !order.billedInSigo })}
          className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md border transition cursor-pointer ${
            order.billedInSigo
              ? 'bg-teal-50 text-teal-800 border-teal-300'
              : 'bg-orange-100 text-orange-800 border-orange-300 hover:bg-orange-200'
          }`}
          title="Clic para marcar/desmarcar como facturado en Contifico SIGO"
        >
          <Receipt className="w-3 h-3" />
          {order.billedInSigo ? 'SIGO: Facturado ✓' : 'SIGO: Pendiente'}
        </button>
      </div>

      <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="font-bold text-slate-900 text-sm leading-tight">
            {order.recipientName}
          </p>
          <a
            href={`tel:${order.recipientPhone}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline shrink-0"
          >
            <Phone className="w-3 h-3" />
            {order.recipientPhone}
          </a>
        </div>

        {isDelivery && (order.address || order.reference) && (
          <div className="text-xs text-slate-600 flex items-start gap-1 pt-0.5">
            <MapPin className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-medium text-slate-800">{order.address}</span>
              {order.reference && (
                <span className="block text-slate-500 italic">Ref: {order.reference}</span>
              )}
            </div>
          </div>
        )}

        {order.billingType === 'factura_datos' && (
          <div className="pt-1 mt-1 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 truncate">
              🧾 <strong>{order.billingData?.taxId}</strong> - {order.billingData?.businessName}
            </span>
            <button
              type="button"
              onClick={handleCopySigo}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded font-medium shrink-0 transition"
            >
              {copiedSigo ? (
                <Check className="w-3 h-3 text-emerald-700" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              {copiedSigo ? 'Copiado' : 'SIGO'}
            </button>
          </div>
        )}
      </div>

      <div className="bg-pink-50/60 border border-pink-100 rounded-lg p-2.5">
        <p className="text-sm text-slate-800 whitespace-pre-line font-medium leading-snug">
          {order.orderDetails}
        </p>
      </div>

      {isDelivery && (
        <div className="bg-purple-50/70 border border-purple-200/80 rounded-lg p-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-purple-800 mb-0.5">
                Repartidor
              </label>
              <select
                value={order.deliveryDriver || 'Sin asignar'}
                onChange={(e) => onUpdateField(order.id, { deliveryDriver: e.target.value })}
                className="w-full text-xs font-semibold bg-white border border-purple-300 rounded-md px-2 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="Sin asignar">Sin asignar</option>
                <option value="Delivery 1">Delivery 1</option>
                <option value="Delivery 2">Delivery 2</option>
                <option value="Delivery 3">Delivery 3</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-purple-800 mb-0.5">
                Costo Envío ($)
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                placeholder="0.00"
                value={order.deliveryCost === 0 ? '' : order.deliveryCost}
                onChange={(e) =>
                  onUpdateField(order.id, {
                    deliveryCost: e.target.value === '' ? 0 : parseFloat(e.target.value)
                  })
                }
                className="w-full text-xs font-semibold bg-white border border-purple-300 rounded-md px-2 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm ${
              copiedWa
                ? 'bg-emerald-600 text-white'
                : 'bg-[#25D366] hover:bg-[#1ebe5d] text-white'
            }`}
          >
            {copiedWa ? (
              <>
                <Check className="w-4 h-4" />
                ¡Datos copiados para WhatsApp!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copiar para WhatsApp Delivery
              </>
            )}
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        {prevStatus && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, prevStatus.id)}
            title={`Regresar a ${prevStatus.label}`}
            className="p-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-600 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        {nextStatus ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, nextStatus.id)}
            className={`flex-1 py-2.5 px-3 rounded-lg font-bold text-xs sm:text-sm text-white flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.99] ${
              nextStatus.id === 'preparacion'
                ? 'bg-amber-600 hover:bg-amber-700'
                : nextStatus.id === 'listo'
                ? 'bg-blue-600 hover:bg-blue-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            <span>{nextStatus.nextLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex-1 py-2 px-3 rounded-lg bg-slate-100 text-slate-500 text-xs font-bold text-center">
            ✓ Pedido Finalizado
          </div>
        )}
      </div>
    </div>
  );
}