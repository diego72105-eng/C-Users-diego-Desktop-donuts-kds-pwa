import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy
} from 'firebase/firestore';
import { db } from './firebase/config';
import OrderCard from './components/OrderCard';
import OrderModal from './components/OrderModal';
import { getLocalDateString } from './utils/helpers';
import {
  Plus,
  Search,
  Calendar,
  Receipt,
  CheckCircle2,
  Clock,
  Flame,
  PackageCheck,
  Wifi
} from 'lucide-react';

const COLUMNS = [
  {
    id: 'agendado',
    title: '1. Agendado / Pendiente',
    icon: Clock,
    headerBg: 'bg-slate-800 text-white',
    badgeBg: 'bg-slate-700 text-slate-100'
  },
  {
    id: 'preparacion',
    title: '2. En Preparación',
    icon: Flame,
    headerBg: 'bg-amber-600 text-white',
    badgeBg: 'bg-amber-700 text-amber-50'
  },
  {
    id: 'listo',
    title: '3. Listo / Esperando Delivery',
    icon: PackageCheck,
    headerBg: 'bg-blue-600 text-white',
    badgeBg: 'bg-blue-700 text-blue-50'
  },
  {
    id: 'entregado',
    title: '4. Entregado',
    icon: CheckCircle2,
    headerBg: 'bg-emerald-600 text-white',
    badgeBg: 'bg-emerald-700 text-emerald-50'
  }
];

export default function App() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  const [dateFilter, setDateFilter] = useState('hoy');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyPendingSigo, setOnlyPendingSigo] = useState(false);
  const [mobileTab, setMobileTab] = useState('agendado');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'pedidos'), orderBy('deliveryDate', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data()
        }));
        setOrders(docs);
        setLoading(false);
      },
      (error) => {
        console.error('Error escuchando Firestore:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleSaveOrder = async (payload, orderId) => {
    if (orderId) {
      const ref = doc(db, 'pedidos', orderId);
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp()
      });
    } else {
      await addDoc(collection(db, 'pedidos'), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    const ref = doc(db, 'pedidos', orderId);
    await updateDoc(ref, {
      status: newStatus,
      updatedAt: serverTimestamp()
    });
  };

  const handleUpdateField = async (orderId, partialData) => {
    const ref = doc(db, 'pedidos', orderId);
    await updateDoc(ref, {
      ...partialData,
      updatedAt: serverTimestamp()
    });
  };

  const handleDeleteOrder = async (order) => {
    const ok = window.confirm(
      `¿Eliminar el pedido de "${order.recipientName}" (${order.deliveryTime})?`
    );
    if (!ok) return;
    await deleteDoc(doc(db, 'pedidos', order.id));
  };

  const filteredOrders = useMemo(() => {
    const todayStr = getLocalDateString(now);
    const tomorrowDate = new Date(now);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowStr = getLocalDateString(tomorrowDate);

    return orders
      .filter((order) => {
        if (dateFilter === 'hoy' && order.deliveryDate !== todayStr) return false;
        if (dateFilter === 'manana' && order.deliveryDate !== tomorrowStr) return false;
        if (dateFilter === 'proximos' && order.deliveryDate < todayStr) return false;

        if (onlyPendingSigo && order.billedInSigo) return false;

        if (searchQuery.trim() !== '') {
          const q = searchQuery.toLowerCase().trim();
          const nameMatch = (order.recipientName || '').toLowerCase().includes(q);
          const phoneMatch = (order.recipientPhone || '').toLowerCase().includes(q);
          const detailMatch = (order.orderDetails || '').toLowerCase().includes(q);
          if (!nameMatch && !phoneMatch && !detailMatch) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const dtA = `${a.deliveryDate || '9999-99-99'}T${a.deliveryTime || '23:59'}`;
        const dtB = `${b.deliveryDate || '9999-99-99'}T${b.deliveryTime || '23:59'}`;
        return dtA.localeCompare(dtB);
      });
  }, [orders, dateFilter, searchQuery, onlyPendingSigo, now]);

  const pendingSigoCount = useMemo(
    () => filteredOrders.filter((o) => !o.billedInSigo).length,
    [filteredOrders]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-pink-600 text-white flex items-center justify-center font-black text-xl shadow-xs">
                🍩
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
                    DONUTTERAPIA LATACUNGA
                  </h1>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    <Wifi className="w-3 h-3" />
                    En vivo
                  </span>
                </div>
                <p className="text-xs text-slate-500 hidden sm:block">
                  Sincronizado en tiempo real • Control SIGO & Delivery
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setEditingOrder(null);
                setIsModalOpen(true);
              }}
              className="bg-pink-600 hover:bg-pink-700 active:scale-95 text-white font-extrabold text-sm px-4 py-2.5 rounded-xl shadow-md flex items-center gap-1.5 transition"
            >
              <Plus className="w-5 h-5" />
              <span>Nuevo Pedido</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0 mr-1" />
              {[
                { id: 'hoy', label: 'Hoy' },
                { id: 'manana', label: 'Mañana' },
                { id: 'proximos', label: 'Próximos días' },
                { id: 'todos', label: 'Todos' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setDateFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                    dateFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <div className="h-5 w-px bg-slate-300 mx-1 shrink-0" />

              <button
                onClick={() => setOnlyPendingSigo(!onlyPendingSigo)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 border transition ${
                  onlyPendingSigo
                    ? 'bg-orange-600 text-white border-orange-700'
                    : 'bg-orange-50 text-orange-800 border-orange-200 hover:bg-orange-100'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                Faltan SIGO ({pendingSigoCount})
              </button>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar cliente, teléfono o sabor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-pink-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 lg:hidden pt-1">
            {COLUMNS.map((col) => {
              const count = filteredOrders.filter((o) => o.status === col.id).length;
              const isSelected = mobileTab === col.id;
              return (
                <button
                  key={col.id}
                  onClick={() => setMobileTab(col.id)}
                  className={`py-2 px-1 rounded-lg text-[11px] font-extrabold text-center transition border ${
                    isSelected
                      ? 'bg-pink-600 text-white border-pink-700 shadow-2xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <span className="block truncate">{col.title.split('. ')[1]}</span>
                  <span className="text-xs">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-5">
        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-500 font-semibold">
            Conectando con la base de datos en tiempo real...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
            {COLUMNS.map((col) => {
              const Icon = col.icon;
              const colOrders = filteredOrders.filter((o) => o.status === col.id);

              return (
                <section
                  key={col.id}
                  className={`bg-slate-200/70 rounded-2xl p-2.5 flex flex-col gap-2.5 min-h-[70vh] ${
                    mobileTab !== col.id ? 'hidden lg:flex' : 'flex'
                  }`}
                >
                  <div
                    className={`px-3.5 py-2.5 rounded-xl flex items-center justify-between shadow-2xs ${col.headerBg}`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 shrink-0" />
                      <h2 className="font-extrabold text-sm tracking-tight">{col.title}</h2>
                    </div>
                    <span className={`text-xs font-black px-2.5 py-0.5 rounded-full ${col.badgeBg}`}>
                      {colOrders.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {colOrders.length === 0 ? (
                      <div className="text-center py-10 px-4 border-2 border-dashed border-slate-300 rounded-xl text-slate-400 text-xs font-medium">
                        No hay pedidos en esta etapa
                      </div>
                    ) : (
                      colOrders.map((order) => (
                        <OrderCard
                          key={order.id}
                          order={order}
                          now={now}
                          onStatusChange={handleStatusChange}
                          onUpdateField={handleUpdateField}
                          onEdit={(ord) => {
                            setEditingOrder(ord);
                            setIsModalOpen(true);
                          }}
                          onDelete={handleDeleteOrder}
                        />
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      <OrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveOrder}
        editingOrder={editingOrder}
      />
    </div>
  );
}