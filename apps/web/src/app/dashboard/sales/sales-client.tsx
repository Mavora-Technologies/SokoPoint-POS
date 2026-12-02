'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShoppingCart,
  Search,
  Loader2,
  CheckCircle2,
  Receipt,
  Calendar,
  CreditCard,
  RefreshCw,
  Download,
  X,
  Eye,
  Ban,
  RotateCcw,
  Building2,
  Printer,
  AlertCircle,
  Banknote,
  Smartphone,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import api from '../../../lib/api';

interface OrderLineItem {
  id?: string;
  productId?: string;
  name?: string;
  productName?: string;
  sku?: string;
  quantity: number;
  unitPrice?: number;
  price?: number;
  total?: number;
  subtotal?: number;
}

interface OrderRecord {
  id: string;
  orderNum?: string;
  orderNumber?: string;
  receiptNumber?: string;
  tenantId?: string;
  branchId?: string;
  branchName?: string;
  branch?: { id?: string; name?: string } | string | null;
  customer?: string | { id?: string; name?: string; phone?: string } | null;
  customerName?: string;
  cashierName?: string;
  cashier?: { firstName?: string; lastName?: string; name?: string } | null;
  subtotal?: number;
  tax?: number;
  vatAmount?: number;
  discount?: number;
  total: number;
  totalAmount?: number;
  status?: string;
  method?: string;
  paymentMethod?: string;
  paymentRef?: string;
  mpesaReceiptNumber?: string;
  notes?: string;
  items?: OrderLineItem[];
  orderItems?: OrderLineItem[];
  createdAt?: string;
  updatedAt?: string;
  date?: string;
}

interface BranchOption {
  id: string;
  name: string;
}

interface TenantSession {
  tenantId: string;
  branchId: string;
  businessName: string;
  currency: string;
  role: string;
}

interface SyncMessage {
  type: 'ORDER_CREATED' | 'ORDER_UPDATED' | 'TENANT_CHANGED';
  tenantId: string;
  orderId?: string;
  timestamp: number;
}

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

function normalizeOrder(raw: any): OrderRecord {
  const customerName =
    raw?.customerName ||
    (typeof raw?.customer === 'string' ? raw.customer : raw?.customer?.name) ||
    'Walk-in Customer';

  const branchName =
    raw?.branchName ||
    (typeof raw?.branch === 'string' ? raw.branch : raw?.branch?.name) ||
    '';

  const cashierName =
    raw?.cashierName ||
    raw?.cashier?.name ||
    [raw?.cashier?.firstName, raw?.cashier?.lastName].filter(Boolean).join(' ') ||
    '';

  const rawNum =
    raw?.orderNum || raw?.orderNumber || raw?.receiptNumber || raw?.id || '';

  return {
    id: String(raw?.id ?? ''),
    orderNum: String(rawNum),
    tenantId: raw?.tenantId ? String(raw.tenantId) : undefined,
    branchId: raw?.branchId ? String(raw.branchId) : undefined,
    branchName,
    customer: customerName,
    customerName,
    cashierName,
    subtotal: raw?.subtotal !== undefined ? Number(raw.subtotal) : undefined,
    tax:
      raw?.tax !== undefined
        ? Number(raw.tax)
        : raw?.vatAmount !== undefined
        ? Number(raw.vatAmount)
        : undefined,
    discount: raw?.discount !== undefined ? Number(raw.discount) : undefined,
    total: Number(raw?.total ?? raw?.totalAmount ?? 0),
    status: String(raw?.status || 'COMPLETED').toUpperCase(),
    method: String(raw?.method || raw?.paymentMethod || 'CASH').toUpperCase(),
    paymentRef: raw?.paymentRef || raw?.mpesaReceiptNumber || '',
    notes: raw?.notes || '',
    items: Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw?.orderItems)
      ? raw.orderItems
      : [],
    createdAt: raw?.createdAt || raw?.date || undefined,
    updatedAt: raw?.updatedAt || undefined,
  };
}

function getStatusBadgeStyle(status: string) {
  switch (status.toUpperCase()) {
    case 'COMPLETED':
    case 'PAID':
      return 'bg-blue-50 text-[#0554F4] ring-[#0554F4]/25';
    case 'PENDING':
    case 'CREDIT':
    case 'UNPAID':
      return 'bg-amber-50 text-amber-800 ring-amber-600/25';
    case 'REFUNDED':
      return 'bg-purple-50 text-purple-700 ring-purple-600/25';
    case 'VOIDED':
    case 'CANCELLED':
      return 'bg-red-50 text-red-700 ring-red-600/25';
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-400/25';
  }
}

export default function SalesClient() {
  const [isMounted, setIsMounted] = useState(false);
  const [session, setSession] = useState<TenantSession | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  // Dynamic filters (all driven by user input + DB data)
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Slide-over inspection & bidirectional mutation state
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [actionNote, setActionNote] = useState('');
  const [settleMethod, setSettleMethod] = useState('MPESA');
  const [settleRef, setSettleRef] = useState('');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Broadcast helper scoped strictly to the active tenant
  const broadcastSync = useCallback(
    (type: SyncMessage['type'], orderId?: string) => {
      if (typeof window === 'undefined' || !session?.tenantId) return;
      if ('BroadcastChannel' in window) {
        try {
          const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
          const payload: SyncMessage = {
            type,
            tenantId: session.tenantId,
            orderId,
            timestamp: Date.now(),
          };
          channel.postMessage(payload);
          channel.close();
        } catch {
          // Ignore unsupported browser environments
        }
      }
    },
    [session?.tenantId]
  );

  // 1. Hydrate verified multi-tenant context directly from /auth/me (no hardcoded tenant/business info)
  const loadTenantContext = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      const profile = res.data?.data || res.data || {};
      const resolvedTenantId = String(
        profile.tenantId || localStorage.getItem('tenantId') || ''
      );

      if (resolvedTenantId) {
        localStorage.setItem('tenantId', resolvedTenantId);
      }

      setSession({
        tenantId: resolvedTenantId,
        branchId: String(profile.branchId || ''),
        businessName: String(profile.businessName || ''),
        currency: String(profile.currency || 'KES'),
        role: String(profile.role || '').toUpperCase(),
      });
    } catch (err: any) {
      // Fallback to verified local session only if /auth/me is temporarily unreachable
      try {
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        const storedTenant =
          localStorage.getItem('tenantId') || storedUser?.tenantId || '';
        if (storedTenant) {
          setSession({
            tenantId: String(storedTenant),
            branchId: String(storedUser?.branchId || ''),
            businessName: String(storedUser?.businessName || ''),
            currency: 'KES',
            role: String(storedUser?.role || '').toUpperCase(),
          });
        } else {
          setErrorBanner('Active tenant session missing. Please sign in again.');
        }
      } catch {
        setErrorBanner('Unable to verify tenant session.');
      }
    }
  }, []);

  // 2. Fetch tenant-scoped branches directly from DB
  const loadBranches = useCallback(async () => {
    try {
      const res = await api.get('/branches');
      const raw = res.data?.data?.branches || res.data?.data || res.data || [];
      if (Array.isArray(raw)) {
        setBranches(
          raw
            .filter((b: any) => b?.id && b?.name)
            .map((b: any) => ({ id: String(b.id), name: String(b.name) }))
        );
      }
    } catch {
      // Single-branch or restricted role: keep branches empty rather than mocking
      setBranches([]);
    }
  }, []);

  // 3. Fetch live tenant-isolated sales orders from DB
  const fetchOrders = useCallback(
    async (silent = false) => {
      if (!session?.tenantId) return;
      try {
        if (silent) {
          setIsSyncing(true);
        } else {
          setIsLoading(true);
        }
        setErrorBanner('');

        const params: Record<string, string> = {};
        if (statusFilter !== 'ALL') params.status = statusFilter;
        if (methodFilter !== 'ALL') params.method = methodFilter;
        if (branchFilter !== 'ALL') params.branchId = branchFilter;
        if (dateFrom) params.from = dateFrom;
        if (dateTo) params.to = dateTo;
        if (searchQuery.trim()) params.search = searchQuery.trim();

        const res = await api.get('/orders', { params });
        const rawList =
          res.data?.data?.orders ||
          res.data?.orders ||
          res.data?.data ||
          res.data ||
          [];

        const normalized = Array.isArray(rawList)
          ? rawList
              .map(normalizeOrder)
              // Client-side defense-in-depth tenant isolation check
              .filter(
                (o) => !o.tenantId || String(o.tenantId) === session.tenantId
              )
          : [];

        setOrders(normalized);
        setLastSyncedAt(new Date());

        // Keep open detail drawer synced if the order updated remotely
        setSelectedOrder((prev) => {
          if (!prev) return null;
          const updated = normalized.find((o) => o.id === prev.id);
          return updated ? { ...prev, ...updated, items: prev.items } : prev;
        });
      } catch (err: any) {
        console.error('Failed to sync sales orders:', err);
        setErrorBanner(
          err?.response?.data?.message ||
            'Failed to load sales ledger from server. Check your connection and retry.'
        );
      } finally {
        setIsLoading(false);
        setIsSyncing(false);
      }
    },
    [
      session?.tenantId,
      statusFilter,
      methodFilter,
      branchFilter,
      dateFrom,
      dateTo,
      searchQuery,
    ]
  );

  // Initial context load
  useEffect(() => {
    if (!isMounted) return;
    void loadTenantContext();
    void loadBranches();
  }, [isMounted, loadTenantContext, loadBranches]);

  // Fetch whenever tenant context or server-side filters change (debounced for search)
  useEffect(() => {
    if (!session?.tenantId) return;
    const timer = setTimeout(() => {
      void fetchOrders(false);
    }, 200);
    return () => clearTimeout(timer);
  }, [session?.tenantId, fetchOrders]);

  // Bidirectional Real-Time Sync: BroadcastChannel + Tab Focus + Periodic Polling
  useEffect(() => {
    if (!isMounted || !session?.tenantId) return;

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<SyncMessage>) => {
        const msg = event.data;
        if (!msg) return;
        // Strict tenant isolation across browser tabs
        if (msg.type === 'TENANT_CHANGED' && msg.tenantId !== session.tenantId) {
          setOrders([]);
          setSelectedOrder(null);
          void loadTenantContext();
          return;
        }
        if (
          msg.tenantId === session.tenantId &&
          (msg.type === 'ORDER_CREATED' || msg.type === 'ORDER_UPDATED')
        ) {
          void fetchOrders(true);
        }
      };
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchOrders(true);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'tenantId' && e.newValue !== session.tenantId) {
        setOrders([]);
        setSelectedOrder(null);
        void loadTenantContext();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('storage', handleStorage);

    const interval = autoSync
      ? setInterval(() => {
          if (document.visibilityState === 'visible') {
            void fetchOrders(true);
          }
        }, 30000)
      : null;

    return () => {
      channel?.close();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('storage', handleStorage);
      if (interval) clearInterval(interval);
    };
  }, [isMounted, session?.tenantId, autoSync, fetchOrders, loadTenantContext]);

  // Fetch full single order detail (line items, tax, cashier) live from DB
  const openOrderDetail = async (order: OrderRecord) => {
    setSelectedOrder(order);
    setActionNote('');
    setSettleRef(order.paymentRef || '');
    setSettleMethod(order.method || 'MPESA');
    setIsLoadingDetail(true);

    try {
      const res = await api.get(`/orders/${order.id}`);
      const detailRaw = res.data?.data || res.data;
      if (detailRaw && detailRaw.id) {
        const normalized = normalizeOrder(detailRaw);
        if (!normalized.tenantId || normalized.tenantId === session?.tenantId) {
          setSelectedOrder(normalized);
        }
      }
    } catch {
      // Keep summary record if detail endpoint is unavailable
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Bidirectional write-back: update order status (COMPLETED / REFUNDED / VOIDED)
  const handleStatusMutation = async (
    targetStatus: 'COMPLETED' | 'REFUNDED' | 'VOIDED'
  ) => {
    if (!selectedOrder) return;

    if (
      (targetStatus === 'REFUNDED' || targetStatus === 'VOIDED') &&
      !actionNote.trim()
    ) {
      setErrorBanner(
        `Please enter a reason before marking order as ${targetStatus.toLowerCase()}.`
      );
      return;
    }

    setIsMutating(true);
    setErrorBanner('');
    setFeedbackBanner('');

    const payload: Record<string, any> = {
      status: targetStatus,
      reason: actionNote.trim() || undefined,
      notes: actionNote.trim() || undefined,
    };

    if (targetStatus === 'COMPLETED') {
      payload.method = settleMethod;
      payload.paymentMethod = settleMethod;
      if (settleRef.trim()) {
        payload.paymentRef = settleRef.trim();
        payload.mpesaReceiptNumber = settleRef.trim();
      }
    }

    try {
      let res;
      try {
        res = await api.patch(`/orders/${selectedOrder.id}/status`, payload);
      } catch (err: any) {
        if (err?.response?.status === 404) {
          res = await api.patch(`/orders/${selectedOrder.id}`, payload);
        } else {
          throw err;
        }
      }

      const updatedRaw = res.data?.data || res.data;
      const updatedOrder = updatedRaw?.id
        ? normalizeOrder(updatedRaw)
        : {
            ...selectedOrder,
            status: targetStatus,
            method: targetStatus === 'COMPLETED' ? settleMethod : selectedOrder.method,
            paymentRef:
              targetStatus === 'COMPLETED' && settleRef.trim()
                ? settleRef.trim()
                : selectedOrder.paymentRef,
            notes: actionNote.trim() || selectedOrder.notes,
          };

      setSelectedOrder((prev) =>
        prev ? { ...prev, ...updatedOrder, items: updatedOrder.items?.length ? updatedOrder.items : prev.items } : null
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, ...updatedOrder } : o))
      );

      setActionNote('');
      setFeedbackBanner(
        `Order ${selectedOrder.orderNum || selectedOrder.id} synced as ${targetStatus}.`
      );

      // Broadcast update to POS, Dashboard, and Inventory tabs for this tenant
      broadcastSync('ORDER_UPDATED', selectedOrder.id);

      // Re-fetch authoritative DB state
      void fetchOrders(true);
    } catch (err: any) {
      console.error('Order status sync failed:', err);
      setErrorBanner(
        err?.response?.data?.message ||
          `Failed to update order status to ${targetStatus}.`
      );
    } finally {
      setIsMutating(false);
    }
  };

  // Client-side filtering layered cleanly over live DB response
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && (order.status || '') !== statusFilter) {
        return false;
      }
      if (methodFilter !== 'ALL' && (order.method || '') !== methodFilter) {
        return false;
      }
      if (branchFilter !== 'ALL' && (order.branchId || '') !== branchFilter) {
        return false;
      }
      if (dateFrom && order.createdAt) {
        const orderDay = new Date(order.createdAt).toISOString().slice(0, 10);
        if (orderDay < dateFrom) return false;
      }
      if (dateTo && order.createdAt) {
        const orderDay = new Date(order.createdAt).toISOString().slice(0, 10);
        if (orderDay > dateTo) return false;
      }
      if (!q) return true;

      const orderId = (order.orderNum || order.id || '').toLowerCase();
      const customer = (order.customerName || '').toLowerCase();
      const method = (order.method || '').toLowerCase();
      const ref = (order.paymentRef || '').toLowerCase();
      const branch = (order.branchName || '').toLowerCase();

      return (
        orderId.includes(q) ||
        customer.includes(q) ||
        method.includes(q) ||
        ref.includes(q) ||
        branch.includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter, methodFilter, branchFilter, dateFrom, dateTo]);

  // Dynamic KPIs derived strictly from live tenant records
  const summary = useMemo(() => {
    let grossCompleted = 0;
    let completedCount = 0;
    let mpesaTotal = 0;
    let cashTotal = 0;
    let pendingCount = 0;

    for (const o of filteredOrders) {
      const amount = Number(o.total || 0);
      const status = (o.status || '').toUpperCase();
      const method = (o.method || '').toUpperCase();

      if (status === 'COMPLETED' || status === 'PAID') {
        grossCompleted += amount;
        completedCount += 1;
        if (method.includes('MPESA') || method.includes('M-PESA')) {
          mpesaTotal += amount;
        } else if (method.includes('CASH')) {
          cashTotal += amount;
        }
      } else if (status === 'PENDING' || status === 'CREDIT' || status === 'UNPAID') {
        pendingCount += 1;
      }
    }

    return {
      grossCompleted,
      completedCount,
      mpesaTotal,
      cashTotal,
      pendingCount,
    };
  }, [filteredOrders]);

  // Dynamic payment methods & statuses discovered from live records
  const availableMethods = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => {
      if (o.method) set.add(o.method.toUpperCase());
    });
    return Array.from(set).sort();
  }, [orders]);

  const availableStatuses = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => {
      if (o.status) set.add(o.status.toUpperCase());
    });
    return Array.from(set).sort();
  }, [orders]);

  // Export live filtered ledger to CSV
  const handleExportCsv = () => {
    if (filteredOrders.length === 0) return;
    const headers = [
      'Order Number',
      'Date',
      'Branch',
      'Customer',
      'Payment Method',
      'Payment Ref',
      'Status',
      `Total (${session?.currency || 'KES'})`,
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNum || o.id,
      o.createdAt ? new Date(o.createdAt).toISOString() : '',
      o.branchName || '',
      o.customerName || 'Walk-in Customer',
      o.method || '',
      o.paymentRef || '',
      o.status || '',
      Number(o.total || 0).toFixed(2),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sokopoint-sales-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Print clean 80mm thermal receipt from live selected order
  const handlePrintReceipt = () => {
    if (!selectedOrder) return;
    const currency = session?.currency || 'KES';
    const itemsHtml =
      selectedOrder.items && selectedOrder.items.length > 0
        ? selectedOrder.items
            .map((item) => {
              const name = item.productName || item.name || 'Item';
              const unit = Number(item.unitPrice ?? item.price ?? 0);
              const lineTotal = Number(
                item.total ?? item.subtotal ?? unit * Number(item.quantity || 1)
              );
              return `<tr>
                <td style="padding:4px 0;">${name}<br/><small>${item.quantity} x ${unit.toFixed(2)}</small></td>
                <td style="text-align:right;vertical-align:top;padding:4px 0;">${lineTotal.toFixed(2)}</td>
              </tr>`;
            })
            .join('')
        : `<tr><td colspan="2" style="padding:6px 0;color:#555;">Line items recorded on POS ledger</td></tr>`;

    const win = window.open('', '_blank', 'width=360,height=640');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>Receipt ${selectedOrder.orderNum || selectedOrder.id}</title>
          <style>
            body { font-family: monospace; width: 76mm; margin: 0 auto; padding: 12px; color: #000; font-size: 12px; }
            h2, p { margin: 2px 0; text-align: center; }
            hr { border: none; border-top: 1px dashed #333; margin: 8px 0; }
            table { width: 100%; border-collapse: collapse; }
          </style>
        </head>
        <body>
          <h2>${session?.businessName || 'SokoPoint POS'}</h2>
          ${selectedOrder.branchName ? `<p>${selectedOrder.branchName}</p>` : ''}
          <p>Order: ${selectedOrder.orderNum || selectedOrder.id}</p>
          <p>${selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString() : ''}</p>
          <hr/>
          <p style="text-align:left;">Customer: ${selectedOrder.customerName || 'Walk-in Customer'}</p>
          <p style="text-align:left;">Method: ${selectedOrder.method || 'CASH'}${selectedOrder.paymentRef ? ` (${selectedOrder.paymentRef})` : ''}</p>
          <p style="text-align:left;">Status: ${selectedOrder.status}</p>
          <hr/>
          <table>${itemsHtml}</table>
          <hr/>
          <table>
            <tr>
              <td><strong>TOTAL</strong></td>
              <td style="text-align:right;"><strong>${currency} ${Number(selectedOrder.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
            </tr>
          </table>
          <hr/>
          <p>Powered by SokoPoint POS</p>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  if (!isMounted) {
    return (
      <div className="flex justify-center items-center min-h-[100dvh] w-full bg-[#F4F7FB]">
        <Loader2 className="h-10 w-10 animate-spin text-[#0554F4]" />
      </div>
    );
  }

  const currency = session?.currency || 'KES';

  return (
    <div className="w-full min-h-[100dvh] bg-[#F4F7FB] overflow-x-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6">
        {/* Edge-to-Edge Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="p-2.5 bg-blue-100 rounded-xl text-[#0554F4] border border-blue-200 shrink-0">
                <ShoppingCart className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#041F56] truncate">
                Sales Ledger
              </h2>
              {session?.tenantId && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-blue-200 text-[11px] font-bold text-[#041F56]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0554F4]" />
                  {session.businessName || 'Tenant Workspace'}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 font-medium">
              Real-time tenant-isolated transaction history with two-way status settlement, refunds, and receipt sync.
            </p>
          </div>

          {/* Live Sync & Export Controls */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoSync((prev) => !prev)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all inline-flex items-center gap-2 cursor-pointer ${
                autoSync
                  ? 'bg-blue-50 text-[#0554F4] border-blue-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
              title="Toggle 30-second live synchronization"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  autoSync ? 'bg-[#0554F4] animate-pulse' : 'bg-slate-400'
                }`}
              />
              {autoSync ? 'Live Sync On' : 'Live Sync Paused'}
            </button>

            <button
              type="button"
              onClick={() => void fetchOrders(true)}
              disabled={isSyncing || isLoading}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white hover:bg-blue-50 text-[#041F56] border border-blue-200 inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#0554F4] ${isSyncing ? 'animate-spin' : ''}`}
              />
              {lastSyncedAt
                ? `Synced ${lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                : 'Refresh'}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredOrders.length === 0}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#0554F4] hover:bg-[#0441c4] text-white shadow-sm inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Live Status Banners */}
        {errorBanner && (
          <div className="w-full bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner('')}
              className="text-red-500 hover:text-red-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {feedbackBanner && (
          <div className="w-full bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#0554F4] shrink-0" />
              <span>{feedbackBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackBanner('')}
              className="text-slate-500 hover:text-[#041F56] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Dynamic Live KPI Strip (Computed Strictly from Fetched DB Records) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
          <div className="bg-white rounded-2xl p-5 border border-blue-100 shadow-xs flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Settled Revenue
              </p>
              <p className="text-xl sm:text-2xl font-black text-[#041F56] mt-1">
                {currency}{' '}
                {summary.grossCompleted.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {summary.completedCount} completed orders
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-blue-50 text-[#0554F4] flex items-center justify-center shrink-0">
              <Receipt className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-blue-100 shadow-xs flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                M-Pesa Collections
              </p>
              <p className="text-xl sm:text-2xl font-black text-[#041F56] mt-1">
                {currency}{' '}
                {summary.mpesaTotal.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-slate-500 mt-1">Verified mobile tenders</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-sky-50 text-[#0EA5E9] flex items-center justify-center shrink-0">
              <Smartphone className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-blue-100 shadow-xs flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Cash Drawer Sales
              </p>
              <p className="text-xl sm:text-2xl font-black text-[#041F56] mt-1">
                {currency}{' '}
                {summary.cashTotal.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-slate-500 mt-1">Physical till cash</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-blue-50 text-[#0554F4] flex items-center justify-center shrink-0">
              <Banknote className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-blue-100 shadow-xs flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Pending / Credit Orders
              </p>
              <p className="text-xl sm:text-2xl font-black text-[#041F56] mt-1">
                {summary.pendingCount}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Out of {filteredOrders.length} matching records
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Main Ledger Card */}
        <div className="bg-white rounded-2xl lg:rounded-3xl shadow-sm ring-1 ring-blue-100 overflow-hidden flex flex-col w-full">
          {/* Multi-Filter Toolbar */}
          <div className="p-4 sm:p-5 border-b border-blue-100/80 bg-[#F8FAFC] w-full space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 w-full">
              <div className="relative md:col-span-5">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search order #, customer, payment ref, or branch..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-blue-100 rounded-xl focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] text-sm outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="md:col-span-2 px-3 py-2.5 bg-white border border-blue-100 rounded-xl text-xs sm:text-sm font-semibold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none"
              >
                <option value="ALL">All Statuses</option>
                {availableStatuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="md:col-span-2 px-3 py-2.5 bg-white border border-blue-100 rounded-xl text-xs sm:text-sm font-semibold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none"
              >
                <option value="ALL">All Methods</option>
                {availableMethods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              {branches.length > 0 ? (
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="md:col-span-3 px-3 py-2.5 bg-white border border-blue-100 rounded-xl text-xs sm:text-sm font-semibold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none"
                >
                  <option value="ALL">All Tenant Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="md:col-span-3 grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    aria-label="From date"
                    className="px-2.5 py-2.5 bg-white border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none"
                  />
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    aria-label="To date"
                    className="px-2.5 py-2.5 bg-white border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none"
                  />
                </div>
              )}
            </div>

            {branches.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">From:</span>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-blue-100 rounded-lg text-xs font-semibold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">To:</span>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-blue-100 rounded-lg text-xs font-semibold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none"
                  />
                </div>
                {(searchQuery ||
                  statusFilter !== 'ALL' ||
                  methodFilter !== 'ALL' ||
                  branchFilter !== 'ALL' ||
                  dateFrom ||
                  dateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('ALL');
                      setMethodFilter('ALL');
                      setBranchFilter('ALL');
                      setDateFrom('');
                      setDateTo('');
                    }}
                    className="text-xs font-bold text-[#0554F4] hover:underline cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="flex flex-col justify-center items-center h-[42vh] w-full gap-3">
              <Loader2 className="h-10 w-10 animate-spin text-[#0554F4]" />
              <p className="text-sm font-semibold text-slate-500">
                Fetching live tenant transactions...
              </p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[42vh] text-slate-500 p-6 text-center">
              <div className="h-20 w-20 bg-blue-50/70 rounded-full flex items-center justify-center mb-4 border border-blue-100">
                <Receipt className="h-10 w-10 text-blue-300" />
              </div>
              <p className="text-lg font-bold text-[#041F56]">
                No sales transactions found
              </p>
              <p className="mt-1.5 text-sm text-slate-500 max-w-md">
                Completed sales from your POS terminal will appear here automatically in real time.
              </p>
            </div>
          ) : (
            <div className="w-full">
              {/* MOBILE / TABLET VIEW: Card Layout (zero horizontal scroll) */}
              <div className="block lg:hidden divide-y divide-blue-50">
                {filteredOrders.map((order) => {
                  const displayOrderNum = (order.orderNum || order.id).replace(
                    'VORA-',
                    'SOKO-'
                  );
                  const displayStatus = order.status || 'COMPLETED';

                  return (
                    <div
                      key={order.id}
                      onClick={() => void openOrderDetail(order)}
                      className="p-4 sm:p-5 hover:bg-blue-50/40 transition-colors space-y-3 cursor-pointer"
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div className="min-w-0">
                          <span className="text-sm font-mono font-extrabold text-[#0554F4] block truncate">
                            {displayOrderNum}
                          </span>
                          <h4 className="text-base font-bold text-[#041F56] mt-0.5 truncate">
                            {order.customerName}
                          </h4>
                          {order.branchName && (
                            <span className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5">
                              <Building2 className="h-3 w-3 text-slate-400" />
                              {order.branchName}
                            </span>
                          )}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ring-1 ring-inset shrink-0 ${getStatusBadgeStyle(
                            displayStatus
                          )}`}
                        >
                          {displayStatus === 'COMPLETED' && (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {displayStatus}
                        </span>
                      </div>

                      <div className="flex flex-wrap justify-between text-xs text-slate-500 gap-2 pt-1">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString()
                            : 'N/A'}
                        </span>
                        <span className="flex items-center gap-1.5 uppercase font-bold text-slate-700">
                          <CreditCard className="h-3.5 w-3.5 text-[#0554F4]" />
                          {order.method}
                        </span>
                      </div>

                      <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                        <span className="text-xs font-bold text-[#0554F4] inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" /> Inspect &amp; Manage
                        </span>
                        <span className="text-base font-black text-[#041F56]">
                          {currency}{' '}
                          {Number(order.total || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DESKTOP VIEW: Edge-to-Edge Table */}
              <div className="hidden lg:block w-full overflow-x-auto">
                <table className="w-full divide-y divide-blue-100">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="py-4 pl-6 pr-3 text-left text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                        Order ID &amp; Date
                      </th>
                      <th className="px-3 py-4 text-left text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                        Customer &amp; Branch
                      </th>
                      <th className="px-3 py-4 text-left text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                        Payment Method
                      </th>
                      <th className="px-3 py-4 text-left text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-3 py-4 text-right text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                        Total Amount
                      </th>
                      <th className="py-4 pl-3 pr-6 text-right text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredOrders.map((order) => {
                      const displayOrderNum = (order.orderNum || order.id).replace(
                        'VORA-',
                        'SOKO-'
                      );
                      const displayStatus = order.status || 'COMPLETED';

                      return (
                        <tr
                          key={order.id}
                          onClick={() => void openOrderDetail(order)}
                          className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
                        >
                          <td className="py-4 pl-6 pr-3 text-sm align-middle">
                            <div className="font-mono font-extrabold text-[#0554F4]">
                              {displayOrderNum}
                            </div>
                            <div className="flex items-center text-slate-400 mt-1 text-xs font-medium">
                              <Calendar className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleString()
                                : 'N/A'}
                            </div>
                          </td>
                          <td className="px-3 py-4 text-sm align-middle">
                            <div className="font-bold text-[#041F56]">
                              {order.customerName}
                            </div>
                            {order.branchName && (
                              <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <Building2 className="h-3 w-3 text-slate-400" />
                                {order.branchName}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-4 text-sm align-middle">
                            <div className="flex items-center gap-2 uppercase font-bold text-slate-700">
                              <CreditCard className="h-4 w-4 text-[#0554F4] shrink-0" />
                              {order.method}
                            </div>
                            {order.paymentRef && (
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                Ref: {order.paymentRef}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-4 text-sm align-middle">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ring-1 ring-inset whitespace-nowrap ${getStatusBadgeStyle(
                                displayStatus
                              )}`}
                            >
                              {displayStatus === 'COMPLETED' && (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              {displayStatus}
                            </span>
                          </td>
                          <td className="px-3 py-4 text-sm font-black text-[#041F56] text-right align-middle whitespace-nowrap">
                            {currency}{' '}
                            {Number(order.total || 0).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </td>
                          <td className="py-4 pl-3 pr-6 text-right align-middle whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void openOrderDetail(order);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#0554F4] bg-blue-50 hover:bg-[#0554F4] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" /> Manage
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bidirectional Order Detail & Sync Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#041F56]/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="p-5 sm:p-6 bg-[#041F56] text-white flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
                  Live Transaction Record
                </span>
                <h3 className="text-lg sm:text-xl font-black font-mono truncate mt-0.5">
                  {(selectedOrder.orderNum || selectedOrder.id).replace(
                    'VORA-',
                    'SOKO-'
                  )}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  title="Print 80mm Receipt"
                >
                  <Printer className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 bg-[#F4F7FB] p-4 rounded-2xl border border-blue-100 text-xs sm:text-sm">
                <div>
                  <span className="text-slate-500 block text-[11px] font-bold uppercase">
                    Customer
                  </span>
                  <span className="font-bold text-[#041F56]">
                    {selectedOrder.customerName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px] font-bold uppercase">
                    Status
                  </span>
                  <span
                    className={`mt-0.5 inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold ring-1 ring-inset ${getStatusBadgeStyle(
                      selectedOrder.status || 'COMPLETED'
                    )}`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px] font-bold uppercase">
                    Payment Method
                  </span>
                  <span className="font-bold text-[#041F56] uppercase">
                    {selectedOrder.method}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px] font-bold uppercase">
                    Date &amp; Time
                  </span>
                  <span className="font-semibold text-slate-700">
                    {selectedOrder.createdAt
                      ? new Date(selectedOrder.createdAt).toLocaleString()
                      : 'N/A'}
                  </span>
                </div>
                {selectedOrder.branchName && (
                  <div>
                    <span className="text-slate-500 block text-[11px] font-bold uppercase">
                      Branch
                    </span>
                    <span className="font-bold text-[#041F56]">
                      {selectedOrder.branchName}
                    </span>
                  </div>
                )}
                {selectedOrder.paymentRef && (
                  <div>
                    <span className="text-slate-500 block text-[11px] font-bold uppercase">
                      Payment Reference
                    </span>
                    <span className="font-mono font-bold text-[#0554F4]">
                      {selectedOrder.paymentRef}
                    </span>
                  </div>
                )}
              </div>

              {/* Line Items */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Order Line Items
                </h4>
                {isLoadingDetail ? (
                  <div className="flex items-center gap-2 py-6 justify-center text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#0554F4]" />
                    Loading line items from database...
                  </div>
                ) : selectedOrder.items && selectedOrder.items.length > 0 ? (
                  <div className="border border-blue-100 rounded-2xl divide-y divide-slate-100 overflow-hidden">
                    {selectedOrder.items.map((item, idx) => {
                      const unit = Number(item.unitPrice ?? item.price ?? 0);
                      const lineTotal = Number(
                        item.total ??
                          item.subtotal ??
                          unit * Number(item.quantity || 1)
                      );
                      return (
                        <div
                          key={item.id || idx}
                          className="p-3.5 flex items-center justify-between gap-3 text-sm bg-white"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#041F56] truncate">
                              {item.productName || item.name || 'SKU Item'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.quantity} &times; {currency}{' '}
                              {unit.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                              })}
                            </p>
                          </div>
                          <span className="font-extrabold text-[#041F56] whitespace-nowrap">
                            {currency}{' '}
                            {lineTotal.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    No itemized line details returned for this order record.
                  </p>
                )}

                {/* Totals */}
                <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#041F56]">
                    Grand Total
                  </span>
                  <span className="text-xl font-black text-[#0554F4]">
                    {currency}{' '}
                    {Number(selectedOrder.total || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>

              {/* Two-Way Sync Actions (Write Back to Database) */}
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Sync Order Action to Database
                </h4>

                {(selectedOrder.status === 'PENDING' ||
                  selectedOrder.status === 'CREDIT' ||
                  selectedOrder.status === 'UNPAID') && (
                  <div className="space-y-3 p-4 rounded-2xl bg-blue-50/60 border border-blue-200">
                    <p className="text-xs font-bold text-[#041F56]">
                      Settle Pending / Credit Order
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <select
                        value={settleMethod}
                        onChange={(e) => setSettleMethod(e.target.value)}
                        className="px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs font-bold text-[#041F56] outline-none"
                      >
                        <option value="MPESA">M-PESA</option>
                        <option value="CASH">CASH</option>
                        <option value="CARD">CARD</option>
                        <option value="BANK">BANK TRANSFER</option>
                      </select>
                      <input
                        type="text"
                        value={settleRef}
                        onChange={(e) => setSettleRef(e.target.value)}
                        placeholder="M-Pesa / Receipt Ref"
                        className="px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs text-[#041F56] outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => void handleStatusMutation('COMPLETED')}
                      className="w-full py-2.5 rounded-xl bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {isMutating ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Mark Settled &amp; Completed
                    </button>
                  </div>
                )}

                {selectedOrder.status !== 'VOIDED' &&
                  selectedOrder.status !== 'REFUNDED' && (
                    <div className="space-y-3">
                      <textarea
                        rows={2}
                        value={actionNote}
                        onChange={(e) => setActionNote(e.target.value)}
                        placeholder="Required audit reason for refund or void (e.g. Damaged item returned by customer)..."
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs sm:text-sm text-[#041F56] focus:bg-white focus:ring-2 focus:ring-[#0554F4] outline-none resize-none"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleStatusMutation('REFUNDED')}
                          className="py-2.5 px-3 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Issue Refund
                        </button>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleStatusMutation('VOIDED')}
                          className="py-2.5 px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Void Order
                        </button>
                      </div>
                    </div>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}