'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Truck,
  Plus,
  RefreshCw,
  Search,
  Loader2,
  X,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Tag,
  Building2,
  Package,
  Ban,
} from 'lucide-react';
import api from '../../../lib/api';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

interface WholesaleOrder {
  id: string;
  orderNum: string;
  customer: string;
  customerPin?: string;
  saleChannel: string;
  method: string;
  paymentRef?: string;
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  notes?: string;
  createdAt: string;
  items?: {
    id?: string;
    productId: string;
    productName: string;
    sku?: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
}

interface CatalogProduct {
  id: string;
  name: string;
  sku?: string;
  sellingPrice: number;
  stock: number;
  unit?: string;
}

interface CustomerOption {
  id: string;
  name: string;
  phone?: string;
}

interface BulkCartLine {
  lineId: string;
  productId: string;
  name: string;
  sku: string;
  retailPrice: number;
  maxStock: number;
  quantity: number;
  bundleTotal: number; // e.g., 3 pairs for KES 1,000 instead of 1,500
}

export default function WholesaleOrdersPage() {
  const [orders, setOrders] = useState<WholesaleOrder[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'WHOLESALE' | 'ALL'>('WHOLESALE');
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');

  const [errorBanner, setErrorBanner] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  // New Wholesale Order Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPin, setBuyerPin] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'credit' | 'bank' | 'mpesa' | 'cash' | 'card'>('credit');
  const [paymentRef, setPaymentRef] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [productPickerId, setProductPickerId] = useState('');
  const [bulkLines, setBulkLines] = useState<BulkCartLine[]>([]);

  // Order Detail Drawer
  const [selectedOrder, setSelectedOrder] = useState<WholesaleOrder | null>(null);
  const [mutatingStatus, setMutatingStatus] = useState(false);

  const broadcastSync = useCallback((type: 'ORDER_CREATED' | 'ORDER_UPDATED', orderId?: string) => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    try {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage({
        type,
        tenantId: localStorage.getItem('tenantId') || '',
        orderId,
        timestamp: Date.now(),
      });
      channel.close();
    } catch {
      // Ignore unsupported environments
    }
  }, []);

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setErrorBanner('');

      const [ordersRes, productsRes, customersRes] = await Promise.all([
        api.get('/orders'),
        api.get('/products?status=ACTIVE').catch(() => ({ data: { data: [] } })),
        api.get('/customers').catch(() => ({ data: { data: [] } })),
      ]);

      const rawOrders = ordersRes.data?.data || [];
      const rawProducts = productsRes.data?.data || [];
      const rawCustomers = customersRes.data?.data || [];

      setOrders(Array.isArray(rawOrders) ? rawOrders : []);
      setProducts(
        Array.isArray(rawProducts)
          ? rawProducts.map((p: any) => ({
              id: p.id,
              name: p.name,
              sku: p.sku || '',
              sellingPrice: Number(p.sellingPrice ?? p.price ?? 0),
              stock: Number(p.stock ?? p.reorderLevel ?? 0),
              unit: p.unit || 'pcs',
            }))
          : []
      );
      setCustomers(Array.isArray(rawCustomers) ? rawCustomers : []);
    } catch (err: any) {
      console.error('Failed to load wholesale orders:', err);
      setErrorBanner(err?.response?.data?.message || 'Failed to load wholesale orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg?.type === 'ORDER_CREATED' || msg?.type === 'ORDER_UPDATED') {
        void loadData(true);
      }
    };
    return () => channel.close();
  }, [loadData]);

  const isWholesaleOrder = (o: WholesaleOrder) => {
    const ch = (o.saleChannel || '').toLowerCase();
    return ch.includes('wholesale') || (o.orderNum || '').startsWith('WHL-');
  };

  const wholesaleOnly = useMemo(() => orders.filter(isWholesaleOrder), [orders]);

  const visibleOrders = useMemo(() => {
    const base = tab === 'WHOLESALE' ? wholesaleOnly : orders;
    const q = searchQuery.trim().toLowerCase();
    return base.filter((o) => {
      if (methodFilter !== 'ALL' && (o.method || '').toUpperCase() !== methodFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (o.orderNum || '').toLowerCase().includes(q) ||
        (o.customer || '').toLowerCase().includes(q) ||
        (o.method || '').toLowerCase().includes(q) ||
        (o.paymentRef || '').toLowerCase().includes(q)
      );
    });
  }, [tab, wholesaleOnly, orders, searchQuery, methodFilter]);

  const kpis = useMemo(() => {
    const activeWhl = wholesaleOnly.filter(
      (o) => !['VOIDED', 'CANCELLED', 'REFUNDED'].includes((o.status || '').toUpperCase())
    );
    const turnover = activeWhl.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const creditBankCount = activeWhl.filter((o) =>
      ['CREDIT', 'BANK'].includes((o.method || '').toUpperCase())
    ).length;
    const avgBulk = activeWhl.length > 0 ? turnover / activeWhl.length : 0;
    return {
      turnover,
      count: activeWhl.length,
      creditBankCount,
      avgBulk,
    };
  }, [wholesaleOnly]);

  // Add selected SKU to the Bulk Order cart
  const handleAddBulkLine = (productId: string) => {
    if (!productId) return;
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    setBulkLines((prev) => {
      const existing = prev.find((l) => l.productId === prod.id);
      if (existing) {
        const nextQty = existing.quantity + 1;
        return prev.map((l) =>
          l.productId === prod.id
            ? { ...l, quantity: nextQty, bundleTotal: Number((nextQty * prod.sellingPrice).toFixed(2)) }
            : l
        );
      }
      return [
        ...prev,
        {
          lineId: crypto.randomUUID(),
          productId: prod.id,
          name: prod.name,
          sku: prod.sku || '',
          retailPrice: prod.sellingPrice,
          maxStock: prod.stock,
          quantity: 1,
          bundleTotal: prod.sellingPrice,
        },
      ];
    });
    setProductPickerId('');
  };

  const updateLineQuantity = (lineId: string, qty: number) => {
    const safeQty = Math.max(1, Math.round(qty || 1));
    setBulkLines((prev) =>
      prev.map((l) => {
        if (l.lineId !== lineId) return l;
        // Scale bundle total proportionally to the current effective unit price
        const currentEffUnit = l.quantity > 0 ? l.bundleTotal / l.quantity : l.retailPrice;
        return {
          ...l,
          quantity: safeQty,
          bundleTotal: Number((safeQty * currentEffUnit).toFixed(2)),
        };
      })
    );
  };

  const updateLineBundleTotal = (lineId: string, newTotal: number) => {
    const safeTotal = Math.max(0, Number(newTotal) || 0);
    setBulkLines((prev) =>
      prev.map((l) => (l.lineId === lineId ? { ...l, bundleTotal: safeTotal } : l))
    );
  };

  const removeBulkLine = (lineId: string) => {
    setBulkLines((prev) => prev.filter((l) => l.lineId !== lineId));
  };

  const cartSummary = useMemo(() => {
    const retailTotal = bulkLines.reduce((sum, l) => sum + l.retailPrice * l.quantity, 0);
    const wholesaleTotal = bulkLines.reduce((sum, l) => sum + Number(l.bundleTotal || 0), 0);
    const savings = Math.max(0, retailTotal - wholesaleTotal);
    const vat = wholesaleTotal - wholesaleTotal / 1.16;
    return { retailTotal, wholesaleTotal, savings, vat };
  }, [bulkLines]);

  const handleSubmitWholesaleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkLines.length === 0) {
      setModalError('Add at least one product to create a wholesale order.');
      return;
    }

    const resolvedBuyer = buyerName.trim() || 'Wholesale Buyer';
    setSubmitting(true);
    setModalError('');

    try {
      const res = await api.post('/orders', {
        customerId: selectedCustomerId || null,
        customer: resolvedBuyer,
        customerPin: buyerPin.trim() || null,
        saleChannel: 'Wholesale Dispatch',
        method: paymentMethod,
        paymentRef: paymentRef.trim() || null,
        notes: orderNotes.trim() || null,
        items: bulkLines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          lineTotal: Number(l.bundleTotal),
          unitPrice: l.quantity > 0 ? Number((l.bundleTotal / l.quantity).toFixed(2)) : 0,
        })),
      });

      const created = res.data?.data;
      setIsCreateOpen(false);
      setBulkLines([]);
      setSelectedCustomerId('');
      setBuyerName('');
      setBuyerPin('');
      setPaymentRef('');
      setOrderNotes('');
      setTab('WHOLESALE');
      setSuccessBanner(
        `Wholesale order ${created?.orderNum || ''} created for KES ${Number(
          created?.total || cartSummary.wholesaleTotal
        ).toLocaleString('en-KE')} and synced with Inventory.`
      );
      setTimeout(() => setSuccessBanner(''), 5000);

      broadcastSync('ORDER_CREATED', created?.id);
      await loadData(true);
    } catch (err: any) {
      setModalError(err?.response?.data?.message || 'Failed to create wholesale order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: string) => {
    setMutatingStatus(true);
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      broadcastSync('ORDER_UPDATED', orderId);
      setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
      await loadData(true);
    } catch (err: any) {
      setErrorBanner(err?.response?.data?.message || 'Failed to update order status.');
    } finally {
      setMutatingStatus(false);
    }
  };

  const handlePrintInvoice = (order: WholesaleOrder) => {
    const win = window.open('', '_blank', 'width=720,height=800');
    if (!win) return;
    const rowsHtml = (order.items || [])
      .map(
        (i) => `<tr>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${i.productName} ${i.sku ? `<small style="color:#64748b">(${i.sku})</small>` : ''}</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">${i.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">KES ${Number(i.unitPrice).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">KES ${Number(i.subtotal).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
        </tr>`
      )
      .join('');

    win.document.write(`
      <html>
        <head><title>Wholesale Invoice ${order.orderNum}</title></head>
        <body style="font-family:sans-serif;padding:32px;color:#0f172a;">
          <h2 style="margin:0;color:#041F56;">WHOLESALE TAX INVOICE / DISPATCH</h2>
          <p style="margin:4px 0 16px;color:#475569;">Invoice #: <strong>${order.orderNum}</strong> &bull; Date: ${new Date(order.createdAt).toLocaleString()}</p>
          <p style="margin:4px 0;"><strong>Buyer:</strong> ${order.customer} ${order.customerPin ? `| KRA PIN: ${order.customerPin}` : ''}</p>
          <p style="margin:4px 0 20px;"><strong>Payment:</strong> ${order.method} ${order.paymentRef ? `(${order.paymentRef})` : ''} &bull; <strong>Status:</strong> ${order.status}</p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead>
              <tr style="background:#f8fafc;text-align:left;">
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;">Product</th>
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;text-align:right;">Qty</th>
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;text-align:right;">Bulk Unit Price</th>
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;text-align:right;">Bundle Total</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div style="margin-top:20px;text-align:right;font-size:14px;">
            <p style="margin:4px 0;">Net Subtotal: KES ${Number(order.subtotal || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</p>
            <p style="margin:4px 0;">VAT (16%): KES ${Number(order.tax || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</p>
            <h3 style="margin:8px 0;color:#0554F4;">GRAND TOTAL: KES ${Number(order.total || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</h3>
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="w-full min-h-[100dvh] bg-[#F4F7FB] px-4 sm:px-6 lg:px-8 py-6 space-y-5 font-sans">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-blue-100 px-6 py-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-[11px] font-bold text-[#0554F4] uppercase tracking-wider mb-1">
            Sales &amp; Wholesale &rsaquo; B2B Bulk Orders &amp; Dispatch
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#041F56] tracking-tight inline-flex items-center gap-2.5">
            <Truck className="h-6 w-6 text-[#0554F4]" />
            Wholesale &amp; Bulk Orders
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Create bulk B2B orders with custom bundle pricing (e.g. 3 pairs for KES 1,000), manage trade credit/bank settlements, and sync stock automatically.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setModalError('');
              setIsCreateOpen(true);
            }}
            className="flex-1 sm:flex-none px-5 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-blue-600/20 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Wholesale Order
          </button>
          <button
            type="button"
            onClick={() => void loadData(false)}
            className="p-2.5 bg-[#F4F7FB] hover:bg-blue-50 border border-blue-100 rounded-xl text-[#041F56] cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 text-[#0554F4] ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {successBanner && (
        <div className="bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0554F4]" /> {successBanner}
          </span>
          <button type="button" onClick={() => setSuccessBanner('')} className="cursor-pointer">
            <X className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> {errorBanner}
          </span>
          <button type="button" onClick={() => setErrorBanner('')} className="cursor-pointer">
            <X className="h-4 w-4 text-red-400" />
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">WHOLESALE TURNOVER</p>
          <p className="text-xl font-black text-[#041F56] font-mono mt-1">
            KES {Math.round(kpis.turnover).toLocaleString('en-KE')}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">WHOLESALE ORDERS</p>
          <p className="text-xl font-black text-[#0554F4] mt-1">{kpis.count}</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">CREDIT &amp; BANK ORDERS</p>
          <p className="text-xl font-black text-emerald-600 mt-1">{kpis.creditBankCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AVG BULK ORDER</p>
          <p className="text-xl font-black text-purple-600 font-mono mt-1">
            KES {Math.round(kpis.avgBulk).toLocaleString('en-KE')}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('WHOLESALE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              tab === 'WHOLESALE'
                ? 'bg-[#041F56] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Wholesale Orders ({wholesaleOnly.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              tab === 'ALL'
                ? 'bg-[#041F56] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Tenant Orders ({orders.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order #, buyer, or method..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-bold text-[#041F56] outline-none"
          >
            <option value="ALL">All Payment Methods</option>
            <option value="CREDIT">Trade Credit</option>
            <option value="BANK">Bank Transfer</option>
            <option value="MPESA">M-Pesa</option>
            <option value="CASH">Cash</option>
            <option value="CARD">Card</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#0554F4] mx-auto" />
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <Truck className="h-10 w-10 text-blue-200 mx-auto" />
            <p className="text-sm font-bold text-[#041F56]">No wholesale orders found.</p>
            <p className="text-xs text-slate-500">
              Click <strong>+ New Wholesale Order</strong> to create a bulk B2B order with custom bundle pricing.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] divide-y divide-blue-100 text-left text-xs">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-5 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">ORDER NUMBER</th>
                  <th className="px-4 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">CUSTOMER / BUYER</th>
                  <th className="px-4 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">PAYMENT</th>
                  <th className="px-4 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase text-right">TAX (16% VAT)</th>
                  <th className="px-4 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase text-right">TOTAL</th>
                  <th className="px-4 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">STATUS</th>
                  <th className="px-5 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase text-right">DATE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {visibleOrders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setSelectedOrder(o)}
                    className="hover:bg-blue-50/40 transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-3.5 font-mono font-extrabold text-[#0554F4]">
                      {o.orderNum}
                      <span className="block text-[10px] font-sans font-semibold text-slate-400">
                        {o.saleChannel}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#041F56]">{o.customer}</p>
                      {o.customerPin && (
                        <p className="text-[10px] font-mono text-slate-400">PIN: {o.customerPin}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 uppercase font-bold text-slate-700">
                      {o.method}
                      {o.paymentRef && (
                        <span className="block text-[10px] font-mono text-slate-400">
                          Ref: {o.paymentRef}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-600">
                      KES {Number(o.tax || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-black text-[#041F56]">
                      KES {Number(o.total || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase ${
                          o.status === 'COMPLETED'
                            ? 'bg-blue-50 text-[#0554F4]'
                            : o.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700'
                            : o.status === 'DISPATCHED'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-slate-500 font-mono">
                      {new Date(o.createdAt).toLocaleDateString('en-GB')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE NEW WHOLESALE / BULK ORDER MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-[#041F56]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-blue-100 w-full max-w-3xl overflow-hidden my-auto">
            <div className="px-6 py-4 bg-[#041F56] text-white flex justify-between items-center">
              <div>
                <h2 className="text-base font-extrabold flex items-center gap-2">
                  <Truck className="h-4 w-4 text-sky-400" /> New Wholesale / Bulk Bundle Order
                </h2>
                <p className="text-[11px] text-blue-200 mt-0.5">
                  Set custom bundle totals per item (e.g. 3 pairs for KES 1,000 instead of KES 1,500).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-blue-200 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitWholesaleOrder} className="p-6 space-y-5 max-h-[82dvh] overflow-y-auto">
              {modalError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" /> {modalError}
                </div>
              )}

              {/* Buyer & Settlement Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Select Registered Buyer
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedCustomerId(id);
                      const found = customers.find((c) => c.id === id);
                      if (found) setBuyerName(found.name);
                    }}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                  >
                    <option value="">-- Walk-in / Custom Buyer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Buyer / Company Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g. Kilimani Mini-Mart Ltd"
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56] outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Buyer KRA PIN (eTIMS)
                  </label>
                  <input
                    type="text"
                    value={buyerPin}
                    onChange={(e) => setBuyerPin(e.target.value.toUpperCase())}
                    placeholder="P051234567Z"
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-mono uppercase text-[#041F56] outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
                  />
                </div>
              </div>

              {/* Add Product Selector */}
              <div className="p-4 bg-[#F8FAFC] border border-blue-100 rounded-2xl space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-[#041F56] inline-flex items-center gap-1.5">
                    <Package className="h-4 w-4 text-[#0554F4]" /> Add Products &amp; Set Bulk Bundle Price
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Tip: Enter Qty (e.g. 3) then edit <strong>Bundle Total</strong> (e.g. 1000)
                  </span>
                </div>

                <select
                  value={productPickerId}
                  onChange={(e) => handleAddBulkLine(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-blue-200 rounded-xl text-xs font-bold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                >
                  <option value="">+ Choose a product from catalog to add...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.sku ? `[${p.sku}]` : ''} — Retail: KES {p.sellingPrice.toLocaleString()} (Stock: {p.stock})
                    </option>
                  ))}
                </select>

                {/* Bulk Cart Lines */}
                {bulkLines.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    {bulkLines.map((line) => {
                      const retailLineTotal = line.retailPrice * line.quantity;
                      const effectiveUnit = line.quantity > 0 ? line.bundleTotal / line.quantity : 0;
                      const lineSavings = Math.max(0, retailLineTotal - line.bundleTotal);

                      return (
                        <div
                          key={line.lineId}
                          className="bg-white border border-blue-100 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-4 min-w-0">
                            <p className="text-xs font-bold text-[#041F56] truncate">{line.name}</p>
                            <p className="text-[11px] text-slate-400">
                              Retail: KES {line.retailPrice.toLocaleString()} &bull; Stock: {line.maxStock}
                            </p>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">
                              Bulk Qty
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={line.quantity}
                              onChange={(e) => updateLineQuantity(line.lineId, Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 bg-[#F4F7FB] border border-blue-100 rounded-lg text-xs font-mono font-bold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                            />
                          </div>

                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-bold text-[#0554F4] uppercase mb-0.5">
                              Bundle Total (KES)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.bundleTotal}
                              onChange={(e) =>
                                updateLineBundleTotal(line.lineId, Number(e.target.value))
                              }
                              className="w-full px-2.5 py-1.5 bg-blue-50/50 border border-blue-200 rounded-lg text-xs font-mono font-black text-[#0554F4] outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
                            />
                          </div>

                          <div className="sm:col-span-2 text-right">
                            <p className="text-[10px] font-mono text-slate-500">
                              KES {effectiveUnit.toLocaleString('en-KE', { maximumFractionDigits: 2 })}/unit
                            </p>
                            {lineSavings > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600">
                                <Tag className="h-2.5 w-2.5" /> Save {Math.round(lineSavings).toLocaleString()}
                              </span>
                            )}
                          </div>

                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => removeBulkLine(line.lineId)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment & Reference */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Settlement Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-bold text-[#041F56] outline-none"
                  >
                    <option value="credit">Trade Credit (Pending Settlement)</option>
                    <option value="bank">Bank Transfer / EFT</option>
                    <option value="mpesa">M-Pesa Paybill / Till</option>
                    <option value="cash">Cash</option>
                    <option value="card">Corporate Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    LPO / Payment Reference
                  </label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. LPO-2026-09 or M-Pesa Ref"
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-mono text-[#041F56] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Dispatch Notes
                  </label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Optional delivery instructions"
                    className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs text-[#041F56] outline-none"
                  />
                </div>
              </div>

              {/* Totals Summary */}
              <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="space-y-0.5 text-xs">
                  <p className="text-slate-500">
                    Standard Retail Value:{' '}
                    <span className="font-mono line-through">
                      KES {cartSummary.retailTotal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </span>
                  </p>
                  {cartSummary.savings > 0 && (
                    <p className="font-bold text-emerald-700">
                      Total Wholesale Discount Saved: KES{' '}
                      {cartSummary.savings.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </p>
                  )}
                  <p className="text-slate-500">
                    Includes 16% VAT: KES{' '}
                    {cartSummary.vat.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    Wholesale Order Total
                  </span>
                  <span className="text-2xl font-black font-mono text-[#0554F4]">
                    KES {cartSummary.wholesaleTotal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || bulkLines.length === 0}
                  className="px-6 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {submitting ? 'Creating Order...' : 'Post Wholesale Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ORDER DETAIL & DISPATCH DRAWER */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#041F56]/40 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="p-5 bg-[#041F56] text-white flex justify-between items-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                  {selectedOrder.saleChannel}
                </p>
                <h3 className="text-lg font-black font-mono">{selectedOrder.orderNum}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintInvoice(selectedOrder)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
                  title="Print Wholesale Tax Invoice"
                >
                  <Printer className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="bg-[#F4F7FB] rounded-2xl p-4 border border-blue-100 space-y-1.5 text-xs">
                <p className="font-bold text-[#041F56] inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[#0554F4]" /> {selectedOrder.customer}
                </p>
                {selectedOrder.customerPin && (
                  <p className="font-mono text-slate-500">KRA PIN: {selectedOrder.customerPin}</p>
                )}
                <p className="text-slate-600">
                  Method: <strong>{selectedOrder.method}</strong> &bull; Status:{' '}
                  <strong>{selectedOrder.status}</strong>
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-extrabold uppercase text-slate-500">Bulk Line Items</h4>
                {(selectedOrder.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white border border-blue-100 rounded-xl flex justify-between items-center text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#041F56]">{item.productName}</p>
                      <p className="text-slate-500">
                        {item.quantity} &times; KES {Number(item.unitPrice).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <span className="font-mono font-black text-[#041F56]">
                      KES {Number(item.subtotal).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex justify-between items-center">
                <span className="text-xs font-extrabold text-[#041F56]">GRAND TOTAL</span>
                <span className="text-lg font-black font-mono text-[#0554F4]">
                  KES {Number(selectedOrder.total || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {selectedOrder.status !== 'VOIDED' && selectedOrder.status !== 'REFUNDED' && (
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  {selectedOrder.status !== 'COMPLETED' && (
                    <button
                      type="button"
                      disabled={mutatingStatus}
                      onClick={() => void handleUpdateOrderStatus(selectedOrder.id, 'COMPLETED')}
                      className="py-2.5 px-3 bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Settled
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={mutatingStatus}
                    onClick={() => void handleUpdateOrderStatus(selectedOrder.id, 'VOIDED')}
                    className="py-2.5 px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5" /> Void &amp; Restock
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}