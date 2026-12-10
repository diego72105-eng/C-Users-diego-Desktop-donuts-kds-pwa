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
      paidAmount: form.paymentStatus === 'abona' ? paidNum : form.paymentStatus === 'pagado' ? totalNum : 0,
      pendingBalance: calculatedBalance,
      billedInSigo: Boolean(form.billedInSigo),
      deliveryDriver: form.deliveryType === 'domicilio' ? form.deliveryDriver : 'Sin asignar',
      deliveryCost: form.deliveryType === 'domicilio' ? parseFloat(form.deliveryCost) || 0 : 0,
      status: form.status
    };

    onClose();
    try {
      await onSave(payload, editingOrder?.id);
    } catch (error) {
      console.error('Error al guardar pedido:', error);
      alert('Ocurrió un error al sincronizar con Firebase. Revisa tu conexión.');
    }
  };