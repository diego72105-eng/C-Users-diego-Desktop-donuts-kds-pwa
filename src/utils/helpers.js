/**
 * Obtiene la fecha local actual en formato YYYY-MM-DD (sin desfase UTC)
 */
export function getLocalDateString(dateObj = new Date()) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formatea fecha YYYY-MM-DD a DD/MM
 */
export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [, month, day] = dateStr.split('-');
  return `${day}/${month}`;
}

/**
 * Calcula el nivel de urgencia según la fecha/hora de entrega y el estado actual
 */
export function getTimeUrgency(deliveryDate, deliveryTime, status, now = new Date()) {
  if (status === 'entregado') {
    return { level: 'delivered', label: 'Completado', minutesDiff: 9999 };
  }

  if (!deliveryDate || !deliveryTime) {
    return { level: 'normal', label: 'Sin hora', minutesDiff: 9999 };
  }

  const [year, month, day] = deliveryDate.split('-').map(Number);
  const [hours, minutes] = deliveryTime.split(':').map(Number);
  const targetDate = new Date(year, month - 1, day, hours, minutes, 0);

  const diffMs = targetDate.getTime() - now.getTime();
  const minutesDiff = Math.floor(diffMs / 60000);

  if (minutesDiff < 0) {
    const overdue = Math.abs(minutesDiff);
    const hrs = Math.floor(overdue / 60);
    const mins = overdue % 60;
    return {
      level: 'critical',
      label: hrs > 0 ? `RETRASADO (${hrs}h ${mins}m)` : `RETRASADO (${mins}m)`,
      minutesDiff
    };
  }

  if (minutesDiff <= 15) {
    return {
      level: 'critical',
      label: minutesDiff === 0 ? '¡ENTREGAR AHORA!' : `¡En ${minutesDiff} min!`,
      minutesDiff
    };
  }

  if (minutesDiff <= 45) {
    return {
      level: 'warning',
      label: `En ${minutesDiff} min`,
      minutesDiff
    };
  }

  if (minutesDiff <= 60) {
    return {
      level: 'normal',
      label: `En ${minutesDiff} min`,
      minutesDiff
    };
  }

  const hrsLeft = Math.floor(minutesDiff / 60);
  const minsLeft = minutesDiff % 60;
  return {
    level: 'normal',
    label: hrsLeft >= 24 ? `${formatShortDate(deliveryDate)} ${deliveryTime}` : `En ${hrsLeft}h ${minsLeft}m`,
    minutesDiff
  };
}

/**
 * Genera el mensaje formateado para copiar y pegar en el chat de WhatsApp del repartidor
 */
export function buildWhatsAppDeliveryMessage(order) {
  const saldo = Number(order.pendingBalance || 0);
  let pagoTexto = '✅ PAGADO (No cobrar al cliente)';

  if (order.paymentStatus === 'no_pagado') {
    const total = Number(order.totalAmount || 0);
    pagoTexto = total > 0
      ? `💵 COBRAR AL CLIENTE: $${total.toFixed(2)}`
      : '💵 PENDIENTE DE PAGO (Verificar monto en tienda)';
  } else if (order.paymentStatus === 'abona') {
    pagoTexto = `💵 COBRAR SALDO PENDIENTE: $${saldo.toFixed(2)}`;
  }

  const lineas = [
    `🍩 *NUEVO ENVÍO - TIENDA DE DONUTS*`,
    `⏰ *Hora entrega:* ${order.deliveryTime} (${formatShortDate(order.deliveryDate)})`,
    `👤 *Recibe:* ${order.recipientName}`,
    `📞 *Teléfono:* ${order.recipientPhone}`,
    `📍 *Dirección:* ${order.address || 'Sin dirección registrada'}`,
    order.reference ? `🧭 *Referencia:* ${order.reference}` : null,
    `💰 *Cobro:* ${pagoTexto}`,
    order.deliveryCost > 0 ? `🛵 *Tarifa carrera acordada:* $${Number(order.deliveryCost).toFixed(2)}` : null
  ].filter(Boolean);

  return lineas.join('\n');
}

/**
 * Genera texto limpio para pegar rápidamente en Contifico SIGO
 */
export function buildSigoBillingText(order) {
  if (order.billingType === 'consumidor_final') {
    return 'CONSUMIDOR FINAL - 9999999999999';
  }
  const b = order.billingData || {};
  return [
    `Razón Social: ${b.businessName || ''}`,
    `Cédula/RUC: ${b.taxId || ''}`,
    `Correo: ${b.email || ''}`,
    `Teléfono: ${b.phone || ''}`,
    `Ciudad: ${b.city || ''}`
  ].join('\n');
}