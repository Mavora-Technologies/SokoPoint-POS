'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  TrendingUp,
  Receipt,
  ShoppingBag,
  Package,
  Wallet,
  ArrowRight,
  Activity,
  Box,
  ShieldCheck,
  Users,
  Scale,
  AlertCircle,
  LogIn,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  BarChart3,
  Settings,
  Truck,
  FileCheck2,
  Landmark,
} from 'lucide-react';
import { format, subDays, isAfter, isBefore, startOfDay, endOfDay, parseISO } from 'date-fns';
import api from '../../lib/api';

interface OrderItem {
  productName?: string;
  name?: string;
  quantity: number;
  subtotal?: number;
  unitPrice?: number;
}

interface RawOrder {
  id: string;
  orderNumber?: string;
  total: string | number;
  tax?: string | number;
  paymentMethod?: string;
  channel?: string;
  status?: string;
  branchId?: string;
  branchName?: string;
  createdAt?: string;
  items?: OrderItem[];
}

interface RawProduct {
  id: string;
  name: string;
  stock?: number;
  minimumStock?: number;
  reorderLevel?: number;
  costPrice?: string | number;
  sellingPrice?: string | number;
}

interface RawCustomer {
  id: string;
  name?: string;
  creditBalance?: string | number;
}

interface RawExpense {
  id: string;
  amount: string | number;
  status?: string;
  createdAt?: string;
}

interface RawBranch {
  id: string;
  name?: string;
  branchName?: string;
}

interface DashboardRawState {
  orders: RawOrder[];
  products: RawProduct[];
  customers: RawCustomer[];
  expenses: RawExpense[];
  availableBranches: string[];
}

const TIME_PILLS = [
  { label: '7 Days', filter: 'Past 7 Days' },
  { label: '30 Days', filter: 'Past 30 Days' },
  { label: '90 Days', filter: 'Past 90 Days' },
  { label: '1 Year', filter: 'Past 1 Year' },
] as const;

const SPARKLINES = [
  'M0 24 Q 18 14, 36 20 T 72 12 T 108 16 L 108 32 L 0 32 Z',
  'M0 22 Q 20 26, 40 16 T 80 18 T 108 8 L 108 32 L 0 32 Z',
  'M0 26 Q 24 18, 48 22 T 92 10 L 108 14 L 108 32 L 0 32 Z',
  'M0 20 Q 26 28, 52 14 T 108 10 L 108 32 L 0 32 Z',
  'M0 25 Q 22 12, 44 19 T 88 11 L 108 7 L 108 32 L 0 32 Z',
];

function getHttpStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const res = (error as { response?: { status?: number } }).response;
    return res?.status;
  }
  return undefined;
}

export default function DashboardClient() {
  const [rawData, setRawData] = useState<DashboardRawState>({
    orders: [],
    products: [],
    customers: [],
    expenses: [],
    availableBranches: ['All Branch Locations'],
  });

  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tenantName, setTenantName] = useState('SokoPoint Enterprise');
  const [currency, setCurrency] = useState('KES');
  const [activeTab, setActiveTab] = useState('Executive Overview');

  const [selectedBranch, setSelectedBranch] = useState('All Branch Locations');
  const [selectedChannel, setSelectedChannel] = useState('All Sales Channels');
  const [selectedTime, setSelectedTime] = useState('Past 30 Days');

  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setAuthError(null);

    let unauthorizedHit = false;
    const safeGet = async (url: string) => {
      try {
        return await api.get(url);
      } catch (err: unknown) {
        if (getHttpStatus(err) === 401) unauthorizedHit = true;
        return { data: { data: [] } };
      }
    };

    try {
      const [meRes, ordersRes, productsRes, customersRes, expensesRes, branchesRes] = await Promise.all([
        safeGet('/auth/me'),
        safeGet('/orders'),
        safeGet('/products'),
        safeGet('/customers'),
        safeGet('/expenses'),
        safeGet('/branches'),
      ]);

      if (unauthorizedHit) {
        setAuthError('Session expired or invalid token (401). Please sign in again to load live tenant telemetry.');
      }

      const profile = meRes?.data?.data;
      if (profile?.businessName) setTenantName(profile.businessName);
      if (profile?.currency) setCurrency(profile.currency);

      const orders: RawOrder[] = Array.isArray(ordersRes.data?.data) ? ordersRes.data.data : [];
      const products: RawProduct[] = Array.isArray(productsRes.data?.data) ? productsRes.data.data : [];
      const customers: RawCustomer[] = Array.isArray(customersRes.data?.data) ? customersRes.data.data : [];
      const expenses: RawExpense[] = Array.isArray(expensesRes.data?.data) ? expensesRes.data.data : [];
      const branchesList: RawBranch[] = Array.isArray(branchesRes.data?.data) ? branchesRes.data.data : [];

      const branchNamesFromApi = branchesList
        .map((b) => b.name || b.branchName)
        .filter((n): n is string => Boolean(n));
      const branchNamesFromOrders = orders.map((o) => o.branchName).filter((n): n is string => Boolean(n));

      setRawData({
        orders,
        products,
        customers,
        expenses,
        availableBranches: [
          'All Branch Locations',
          ...Array.from(new Set([...branchNamesFromApi, ...branchNamesFromOrders])),
        ],
      });
    } catch (error: unknown) {
      console.error('Failed to fetch tenant telemetry:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDashboardData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchDashboardData]);

  const data = useMemo(() => {
    const now = new Date();
    let rangeStart = startOfDay(now);
    const rangeEnd = endOfDay(now);

    if (selectedTime === 'Yesterday') {
      rangeStart = startOfDay(subDays(now, 1));
    } else if (selectedTime === 'Past 7 Days') {
      rangeStart = startOfDay(subDays(now, 7));
    } else if (selectedTime === 'Past 30 Days') {
      rangeStart = startOfDay(subDays(now, 30));
    } else if (selectedTime === 'Past 90 Days') {
      rangeStart = startOfDay(subDays(now, 90));
    } else if (selectedTime === 'Past 1 Year') {
      rangeStart = startOfDay(subDays(now, 365));
    } else if (selectedTime === 'Custom Range' && startDate && endDate) {
      rangeStart = startOfDay(parseISO(startDate));
    }

    const effectiveEnd =
      selectedTime === 'Yesterday'
        ? endOfDay(subDays(now, 1))
        : selectedTime === 'Custom Range' && endDate
        ? endOfDay(parseISO(endDate))
        : rangeEnd;

    const filteredOrders = rawData.orders.filter((o) => {
      if (selectedBranch !== 'All Branch Locations' && o.branchName && o.branchName !== selectedBranch) {
        return false;
      }
      if (selectedChannel !== 'All Sales Channels') {
        const orderChannel = (o.channel || 'In-Store').toLowerCase();
        if (!orderChannel.includes(selectedChannel.toLowerCase())) return false;
      }
      if (o.createdAt) {
        const dt = parseISO(o.createdAt);
        if (isBefore(dt, rangeStart) || isAfter(dt, effectiveEnd)) return false;
      }
      return true;
    });

    const totalSales = filteredOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const vatAmount = filteredOrders.reduce(
      (sum, o) => sum + (o.tax !== undefined ? Number(o.tax) : Number(o.total || 0) * (16 / 116)),
      0
    );
    const totalExpenses = rawData.expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const netRevenue = Math.max(0, totalSales - totalExpenses);

    const transactionCount = filteredOrders.length;
    const wholesaleOrders = filteredOrders.filter((o) => (o.channel || '').toLowerCase() === 'wholesale').length;
    const retailOrders = Math.max(0, transactionCount - wholesaleOrders);
    const completedOrders = filteredOrders.filter(
      (o) => (o.status || 'completed').toLowerCase() === 'completed'
    ).length;
    const pendingOrders = filteredOrders.filter((o) => (o.status || '').toLowerCase() === 'pending').length;
    const preparingOrders = filteredOrders.filter((o) => (o.status || '').toLowerCase() === 'preparing').length;
    const cancelledOrders = filteredOrders.filter((o) =>
      ['cancelled', 'canceled', 'voided'].includes((o.status || '').toLowerCase())
    ).length;

    const itemsSold = filteredOrders.reduce(
      (sum, o) => sum + (o.items || []).reduce((acc, item) => acc + Number(item.quantity || 0), 0),
      0
    );

    const lowStockProducts = rawData.products.filter(
      (p) => Number(p.stock ?? 0) <= Number(p.reorderLevel || p.minimumStock || 5)
    );
    const lowStockItems = lowStockProducts.length;
    const outOfStockItems = rawData.products.filter((p) => Number(p.stock ?? 0) <= 0).length;
    const stockValuation = rawData.products.reduce(
      (sum, p) => sum + Number(p.stock ?? 0) * Number(p.costPrice || p.sellingPrice || 0),
      0
    );

    const totalCustomers = rawData.customers.length;
    const outstandingCredit = rawData.customers.reduce((sum, c) => sum + Number(c.creditBalance || 0), 0);
    const cashSales = filteredOrders
      .filter((o) => (o.paymentMethod || 'cash').toLowerCase() === 'cash')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const mpesaSales = filteredOrders
      .filter((o) => (o.paymentMethod || '').toLowerCase().includes('mpesa'))
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    const trendMap: Record<string, { sortKey: number; label: string; sales: number }> = {};
    filteredOrders.forEach((o) => {
      if (!o.createdAt) return;
      const dt = parseISO(o.createdAt);
      const key = format(dt, 'yyyy-MM-dd');
      const label = format(dt, 'MMM dd');
      if (!trendMap[key]) {
        trendMap[key] = { sortKey: dt.getTime(), label, sales: 0 };
      }
      trendMap[key].sales += Number(o.total || 0);
    });
    const trendData = Object.values(trendMap)
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(({ label, sales }) => ({ label, sales }));

    const channelTotals = { 'In-Store': 0, Online: 0, Delivery: 0 };
    filteredOrders.forEach((o) => {
      const ch = (o.channel || 'In-Store').toLowerCase();
      const amount = Number(o.total || 0);
      if (ch.includes('online')) channelTotals.Online += amount;
      else if (ch.includes('delivery')) channelTotals.Delivery += amount;
      else channelTotals['In-Store'] += amount;
    });

    const productMap: Record<string, { name: string; sold: number; rev: number }> = {};
    filteredOrders.forEach((o) => {
      (o.items || []).forEach((item) => {
        const name = item.productName || item.name || 'Retail Item';
        if (!productMap[name]) productMap[name] = { name, sold: 0, rev: 0 };
        productMap[name].sold += Number(item.quantity || 1);
        productMap[name].rev += Number(
          item.subtotal ?? Number(item.unitPrice || 0) * Number(item.quantity || 1)
        );
      });
    });
    const topSelling = Object.values(productMap)
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 5);

    const recentActivities = [
      ...filteredOrders.slice(0, 3).map((o) => ({
        id: o.id,
        title: `New order #${o.orderNumber || o.id.slice(0, 6)} • ${currency} ${Number(o.total || 0).toLocaleString()}`,
        time: o.createdAt ? format(parseISO(o.createdAt), 'HH:mm') : 'Live',
        dot: 'bg-blue-600',
      })),
      ...lowStockProducts.slice(0, 1).map((p) => ({
        id: p.id,
        title: `Stock alert: Low stock - ${p.name}`,
        time: 'Alert',
        dot: 'bg-amber-500',
      })),
    ];

    const auditTrail = filteredOrders.slice(0, 5).map((o) => ({
      id: o.id,
      receipt: o.orderNumber || o.id.slice(0, 8),
      tender: (o.paymentMethod || 'CASH').toUpperCase(),
      amount: Number(o.total || 0),
      time: o.createdAt ? format(parseISO(o.createdAt), 'HH:mm') : 'Live',
    }));

    return {
      totalSales,
      netRevenue,
      vatAmount,
      transactionCount,
      retailOrders,
      wholesaleOrders,
      completedOrders,
      pendingOrders,
      preparingOrders,
      cancelledOrders,
      itemsSold,
      totalSkus: rawData.products.length,
      lowStockProducts,
      lowStockItems,
      outOfStockItems,
      stockValuation,
      totalCustomers,
      outstandingCredit,
      totalExpenses,
      cashSales,
      mpesaSales,
      trendData,
      channelTotals,
      topSelling,
      recentActivities,
      auditTrail,
    };
  }, [rawData, selectedBranch, selectedChannel, selectedTime, startDate, endDate, currency]);

  const isGraphEmpty = data.trendData.length === 0 || data.totalSales === 0;
  const svgWidth = 760;
  const svgHeight = 240;
  const pad = { top: 26, right: 20, bottom: 32, left: 56 };
  const chartW = svgWidth - pad.left - pad.right;
  const chartH = svgHeight - pad.top - pad.bottom;

  const maxSalesValue = isGraphEmpty ? 0 : Math.max(...data.trendData.map((d) => d.sales), 10);
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((pct) => ({
    y: pad.top + chartH - pct * chartH,
    val: maxSalesValue * pct,
  }));

  const points = data.trendData.map((item, idx) => ({
    x:
      pad.left +
      (data.trendData.length > 1 ? (idx / (data.trendData.length - 1)) * chartW : chartW / 2),
    y: pad.top + chartH - (item.sales / (maxSalesValue || 1)) * chartH,
    label: item.label,
    sales: item.sales,
  }));

  const peakPoint = useMemo(() => {
    if (points.length === 0) return null;
    return points.reduce((best, cur) => (cur.sales > best.sales ? cur : best), points[0]);
  }, [points]);

  const { linePath, areaPath } = useMemo(() => {
    if (isGraphEmpty || points.length === 0) return { linePath: '', areaPath: '' };
    if (points.length === 1) {
      const p = points[0];
      const lp = `M ${p.x - 28},${p.y} L ${p.x + 28},${p.y}`;
      const ap = `${lp} L ${p.x + 28},${pad.top + chartH} L ${p.x - 28},${pad.top + chartH} Z`;
      return { linePath: lp, areaPath: ap };
    }
    let lp = `M ${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cp1x = p0.x + (p1.x - p0.x) / 3;
      const cp2x = p1.x - (p1.x - p0.x) / 3;
      lp += ` C ${cp1x},${p0.y} ${cp2x},${p1.y} ${p1.x},${p1.y}`;
    }
    const ap = `${lp} L ${points[points.length - 1].x},${pad.top + chartH} L ${points[0].x},${pad.top + chartH} Z`;
    return { linePath: lp, areaPath: ap };
  }, [isGraphEmpty, points, pad.top, chartH]);

  const channelTotal =
    data.channelTotals['In-Store'] + data.channelTotals.Online + data.channelTotals.Delivery;

  const channelLegend = useMemo(() => {
    const circumference = 2 * Math.PI * 40;
    const defs = [
      { label: 'In-Store', amount: data.channelTotals['In-Store'], color: '#2563eb' },
      { label: 'Online', amount: data.channelTotals.Online, color: '#10b981' },
      { label: 'Delivery', amount: data.channelTotals.Delivery, color: '#8b5cf6' },
    ];
    let offset = 0;
    return defs.map((item) => {
      const pct = channelTotal > 0 ? item.amount / channelTotal : 0;
      const dasharray = `${pct * circumference} ${circumference}`;
      const dashoffset = -offset;
      offset += pct * circumference;
      return { ...item, pct, dasharray, dashoffset };
    });
  }, [data.channelTotals, channelTotal]);

  const kpiCards = [
    {
      label: 'Total Sales',
      value: `${currency} ${loading ? '...' : Math.round(data.totalSales).toLocaleString()}`,
      sub: `VAT: ${currency} ${Math.round(data.vatAmount).toLocaleString()}`,
      icon: ShoppingBag,
      tile: 'bg-blue-600 text-white',
      wave: 'fill-blue-500/10',
      subColor: 'text-emerald-600',
    },
    {
      label: 'Total Orders',
      value: loading ? '...' : data.transactionCount.toLocaleString(),
      sub: `${data.wholesaleOrders} Wholesale`,
      icon: Receipt,
      tile: 'bg-cyan-500 text-white',
      wave: 'fill-cyan-500/10',
      subColor: 'text-emerald-600',
    },
    {
      label: 'Active Customers',
      value: loading ? '...' : data.totalCustomers.toLocaleString(),
      sub: `Credit: ${currency} ${Math.round(data.outstandingCredit).toLocaleString()}`,
      icon: Users,
      tile: 'bg-violet-600 text-white',
      wave: 'fill-violet-500/10',
      subColor: 'text-blue-600',
    },
    {
      label: 'Items Sold',
      value: loading ? '...' : data.itemsSold.toLocaleString(),
      sub: `${data.lowStockItems} Low Alerts`,
      icon: Package,
      tile: 'bg-emerald-500 text-white',
      wave: 'fill-emerald-500/10',
      subColor: 'text-rose-600',
    },
    {
      label: 'Net Revenue',
      value: `${currency} ${loading ? '...' : Math.round(data.netRevenue).toLocaleString()}`,
      sub: `Stock: ${currency} ${Math.round(data.stockValuation).toLocaleString()}`,
      icon: Wallet,
      tile: 'bg-amber-500 text-white',
      wave: 'fill-amber-500/10',
      subColor: 'text-emerald-600',
    },
  ];

  const tabs = [
    { name: 'Executive Overview', icon: TrendingUp },
    { name: 'Retail & Wholesale', icon: ShoppingBag },
    { name: 'Inventory & Procurement', icon: Package },
    { name: 'Treasury & Compliance', icon: ShieldCheck },
  ];

  return (
    <div className="w-full space-y-5 text-slate-800">
      {/* Compact Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            aria-label="Branch location"
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-blue-500"
          >
            {rawData.availableBranches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            aria-label="Sales channel"
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-blue-500"
          >
            {['All Sales Channels', 'In-Store', 'Online', 'Wholesale', 'Delivery'].map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          <select
            value={selectedTime}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedTime(val);
              setShowCustomPicker(val === 'Custom Range');
            }}
            aria-label="Date range"
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-blue-500"
          >
            {['Today', 'Yesterday', 'Past 7 Days', 'Past 30 Days', 'Past 90 Days', 'Past 1 Year', 'Custom Range'].map(
              (opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              )
            )}
          </select>
        </div>

        <button
          onClick={() => void fetchDashboardData()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sync Telemetry
        </button>
      </div>

      {authError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-rose-700">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {authError}
          </span>
          <Link
            href="/login"
            className="px-3 py-1.5 bg-[#0b4fd6] text-white rounded-lg inline-flex items-center gap-1.5 hover:bg-[#093ea8]"
          >
            <LogIn className="w-3.5 h-3.5" /> Sign In Again
          </Link>
        </div>
      )}

      {showCustomPicker && (
        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-sm flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-700">Custom Range:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
          />
          <button
            onClick={() => {
              if (startDate && endDate) void fetchDashboardData();
            }}
            className="bg-[#0b4fd6] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold"
          >
            Apply
          </button>
          <button
            onClick={() => {
              setShowCustomPicker(false);
              setSelectedTime('Past 30 Days');
            }}
            className="text-xs text-slate-500 underline ml-auto"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b4fd6] via-[#1366f1] to-[#1d8cf8] text-white p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-100/90 mb-1">
            {tenantName} • {selectedBranch}
          </div>
          <h1 className="text-2xl font-black tracking-tight">{activeTab}</h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            Consolidated operations across Retail POS, Wholesale, Stock Custody, and KRA eTIMS.
          </p>
          <div className="inline-flex items-center gap-1.5 mt-3 text-xs text-blue-50 bg-white/15 px-3 py-1 rounded-lg">
            <Clock className="w-3.5 h-3.5" />
            <span>{format(new Date(), 'EEE, MMM dd, yyyy • HH:mm')}</span>
          </div>
        </div>

        <div className="relative flex flex-col items-start md:items-end gap-2.5">
          <div className="text-right hidden md:block">
            <div className="text-sm font-extrabold">Sell smarter. Manage better.</div>
            <div className="text-xs text-blue-100">Real-time multi-branch analytics</div>
          </div>
          <Link
            href="/dashboard/reports"
            className="inline-flex items-center gap-1.5 bg-white text-[#0b4fd6] hover:bg-blue-50 px-4 py-2 rounded-lg text-xs font-extrabold shadow-sm transition-colors"
          >
            View Reports <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.name;
          return (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-colors ${
                isActive
                  ? 'bg-[#0f172a] text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.name}
            </button>
          );
        })}
      </div>

      {/* 5-Card KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5"
            >
              <svg
                viewBox="0 0 108 32"
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 w-full"
                preserveAspectRatio="none"
              >
                <path d={SPARKLINES[idx % SPARKLINES.length]} className={card.wave} />
              </svg>
              <div className={`relative w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.tile}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="relative min-w-0">
                <div className="text-[11px] font-semibold text-slate-500 truncate">{card.label}</div>
                <div className="text-lg font-black text-slate-900 truncate">{card.value}</div>
                <div className={`text-[11px] font-bold truncate ${card.subColor}`}>{card.sub}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* --- TAB 1: EXECUTIVE OVERVIEW --- */}
      {activeTab === 'Executive Overview' && (
        <>
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Sales Trend</h2>
                  <p className="text-xs text-slate-500">Daily sales performance</p>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {TIME_PILLS.map((pill) => {
                    const active = selectedTime === pill.filter;
                    return (
                      <button
                        key={pill.label}
                        onClick={() => setSelectedTime(pill.filter)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                          active ? 'bg-[#0b4fd6] text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 min-h-[240px] relative">
                {loading ? (
                  <div className="h-full min-h-[240px] flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    Syncing telemetry...
                  </div>
                ) : isGraphEmpty ? (
                  <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200 p-6 text-center">
                    <Activity className="w-6 h-6 text-slate-300 mb-2" />
                    No sales records in this window yet.
                  </div>
                ) : (
                  <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id="refinedSalesArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.26" />
                        <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>

                    {gridLines.map((gl, idx) => (
                      <g key={idx}>
                        <line
                          x1={pad.left}
                          y1={gl.y}
                          x2={svgWidth - pad.right}
                          y2={gl.y}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={pad.left - 10}
                          y={gl.y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-semibold"
                        >
                          {gl.val >= 1000 ? `${Math.round(gl.val / 1000)}K` : Math.round(gl.val)}
                        </text>
                      </g>
                    ))}

                    <path d={areaPath} fill="url(#refinedSalesArea)" />
                    <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />

                    {points.map((pt, idx) => (
                      <g key={idx}>
                        <circle cx={pt.x} cy={pt.y} r="4" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
                        <text
                          x={pt.x}
                          y={svgHeight - 8}
                          textAnchor="middle"
                          className="fill-slate-400 text-[10px] font-semibold"
                        >
                          {pt.label}
                        </text>
                      </g>
                    ))}

                    {peakPoint && (
                      <g
                        transform={`translate(${Math.min(Math.max(peakPoint.x, 110), svgWidth - 110)}, ${Math.max(
                          peakPoint.y - 34,
                          18
                        )})`}
                      >
                        <rect x="-56" y="-14" width="112" height="22" rx="6" fill="#0f172a" />
                        <text x="0" y="1" textAnchor="middle" className="fill-white text-[10px] font-bold">
                          {currency} {Math.round(peakPoint.sales).toLocaleString()}
                        </text>
                      </g>
                    )}
                  </svg>
                )}
              </div>
            </div>

            <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Sales by Channel</h2>
                <p className="text-xs text-slate-500">Order channel breakdown</p>
              </div>

              <div className="my-4 flex flex-col items-center justify-center relative">
                <svg viewBox="0 0 120 120" className="w-40 h-40 -rotate-90">
                  <circle cx="60" cy="60" r="40" fill="none" stroke="#f1f5f9" strokeWidth="16" />
                  {channelLegend.map((seg) =>
                    seg.pct > 0 ? (
                      <circle
                        key={seg.label}
                        cx="60"
                        cy="60"
                        r="40"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={seg.dasharray}
                        strokeDashoffset={seg.dashoffset}
                      />
                    ) : null
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-[10px] font-bold uppercase text-slate-400">{currency}</span>
                  <span className="text-sm font-black text-slate-900">{Math.round(channelTotal).toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500">Total</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {channelLegend.map((seg) => (
                  <div key={seg.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-slate-600 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                      {seg.label}
                    </span>
                    <span className="font-bold text-slate-900">{Math.round(seg.pct * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Top Products</h2>
                  <p className="text-xs text-slate-500">By revenue</p>
                </div>
                <Link href="/dashboard/products" className="text-xs font-bold text-[#0b4fd6] hover:underline">
                  View All →
                </Link>
              </div>

              <div className="space-y-3 flex-1">
                {data.topSelling.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl p-4 text-center">
                    No product sales recorded yet.
                  </div>
                ) : (
                  data.topSelling.map((item, idx) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 last:border-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-blue-50 text-[#0b4fd6] text-[10px] font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                          <Box className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 truncate">{item.name}</div>
                          <div className="text-[10px] text-slate-500">{item.sold} sold</div>
                        </div>
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 shrink-0">
                        {currency} {Math.round(item.rev).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-extrabold text-slate-900">Today&apos;s Orders</h2>
                <Link href="/dashboard/sales" className="text-xs font-bold text-[#0b4fd6] hover:underline">
                  View Live →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                  <div className="text-lg font-black text-emerald-700">{data.completedOrders}</div>
                  <div className="text-[11px] font-semibold text-emerald-700">Completed</div>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-center">
                  <Clock className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                  <div className="text-lg font-black text-amber-700">{data.pendingOrders}</div>
                  <div className="text-[11px] font-semibold text-amber-700">Pending</div>
                </div>
                <div className="rounded-xl bg-purple-50 border border-purple-100 p-3 text-center">
                  <Scale className="w-4 h-4 text-purple-600 mx-auto mb-1" />
                  <div className="text-lg font-black text-purple-700">{data.preparingOrders}</div>
                  <div className="text-[11px] font-semibold text-purple-700">Preparing</div>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-100 p-3 text-center">
                  <XCircle className="w-4 h-4 text-rose-600 mx-auto mb-1" />
                  <div className="text-lg font-black text-rose-700">{data.cancelledOrders}</div>
                  <div className="text-[11px] font-semibold text-rose-700">Cancelled</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-extrabold text-slate-900">Recent Activities</h2>
                <span className="text-[11px] font-semibold text-slate-400">Live Telemetry</span>
              </div>
              <div className="space-y-3">
                {data.recentActivities.length === 0 ? (
                  <div className="text-xs text-slate-400 py-8 text-center">No recent activity yet.</div>
                ) : (
                  data.recentActivities.map((act) => (
                    <div key={act.id} className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${act.dot}`} />
                        <span className="font-semibold text-slate-700 truncate">{act.title}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">{act.time}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="mb-4">
                <h2 className="text-sm font-extrabold text-slate-900">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Link
                  href="/dashboard/pos"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 px-2 text-[11px] font-bold text-slate-800 transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#0b4fd6]" /> New Sale
                </Link>
                <Link
                  href="/dashboard/products"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 px-2 text-[11px] font-bold text-slate-800 transition-colors"
                >
                  <Box className="w-4 h-4 text-[#0b4fd6]" /> Add Product
                </Link>
                <Link
                  href="/dashboard/sales"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 px-2 text-[11px] font-bold text-slate-800 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-[#0b4fd6]" /> View Orders
                </Link>
                <Link
                  href="/dashboard/inventory"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 px-2 text-[11px] font-bold text-slate-800 transition-colors"
                >
                  <Package className="w-4 h-4 text-[#0b4fd6]" /> Manage Stock
                </Link>
                <Link
                  href="/dashboard/reports"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 px-2 text-[11px] font-bold text-slate-800 transition-colors"
                >
                  <BarChart3 className="w-4 h-4 text-[#0b4fd6]" /> View Reports
                </Link>
                <Link
                  href="/dashboard/settings"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 px-2 text-[11px] font-bold text-slate-800 transition-colors"
                >
                  <Settings className="w-4 h-4 text-[#0b4fd6]" /> Settings
                </Link>
              </div>
            </div>
          </section>
        </>
      )}

      {/* --- TAB 2: RETAIL & WHOLESALE --- */}
      {activeTab === 'Retail & Wholesale' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-extrabold text-slate-900">Retail Checkout Lanes</span>
              <ShoppingBag className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{data.retailOrders} Receipts</div>
            <p className="text-xs text-slate-500 mt-1">Completed retail POS transactions in selected range.</p>
            <Link href="/dashboard/pos" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0b4fd6] hover:underline">
              Launch POS Terminal <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-extrabold text-slate-900">Wholesale &amp; B2B Orders</span>
              <Truck className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{data.wholesaleOrders} Orders</div>
            <p className="text-xs text-slate-500 mt-1">Bulk dispatch and trade accounts scoped to branch.</p>
            <Link href="/dashboard/wholesale" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0b4fd6] hover:underline">
              Open Wholesale Desk <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-extrabold text-slate-900">Customer Credit &amp; Tabs</span>
              <Users className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {currency} {Math.round(data.outstandingCredit).toLocaleString()}
            </div>
            <p className="text-xs text-slate-500 mt-1">Across {data.totalCustomers} registered accounts.</p>
            <Link href="/dashboard/credit" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0b4fd6] hover:underline">
              Manage Credit Ledger <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* --- TAB 3: INVENTORY & PROCUREMENT --- */}
      {activeTab === 'Inventory & Procurement' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">Stock Health</h2>
              <Link href="/dashboard/inventory" className="text-xs font-bold text-[#0b4fd6] hover:underline">
                Inventory Ledger →
              </Link>
            </div>
            <div className="flex justify-between text-xs py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">Tracked SKUs</span>
              <span className="font-black text-slate-900">{data.totalSkus}</span>
            </div>
            <div className="flex justify-between text-xs py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">Below Reorder Par</span>
              <span className="font-black text-rose-600">{data.lowStockItems}</span>
            </div>
            <div className="flex justify-between text-xs py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">Out of Stock</span>
              <span className="font-black text-amber-600">{data.outOfStockItems}</span>
            </div>
            <div className="flex justify-between text-xs py-2">
              <span className="text-slate-500 font-semibold">Valuation (Cost)</span>
              <span className="font-black text-slate-900">
                {currency} {Math.round(data.stockValuation).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-extrabold text-slate-900">Reorder Queue</h2>
              <Link href="/dashboard/inventory/procurement/orders" className="text-xs font-bold text-[#0b4fd6] hover:underline">
                Purchase Orders →
              </Link>
            </div>
            {data.lowStockProducts.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center border border-dashed border-slate-200 rounded-xl">
                All tracked SKUs are above reorder thresholds.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.lowStockProducts.slice(0, 6).map((prod) => (
                  <div key={prod.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="font-bold text-slate-800 truncate">{prod.name}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold shrink-0">
                      {Number(prod.stock ?? 0)} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* --- TAB 4: TREASURY & COMPLIANCE --- */}
      {activeTab === 'Treasury & Compliance' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">Cash Tender</div>
                <div className="text-xl font-black text-slate-900 mt-1">
                  {currency} {Math.round(data.cashSales).toLocaleString()}
                </div>
              </div>
              <Landmark className="w-5 h-5 text-blue-600" />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">M-Pesa Settlement</div>
                <div className="text-xl font-black text-emerald-600 mt-1">
                  {currency} {Math.round(data.mpesaSales).toLocaleString()}
                </div>
              </div>
              <FileCheck2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400">Expenses &amp; 16% VAT</div>
                <div className="text-xl font-black text-slate-900 mt-1">
                  {currency} {Math.round(data.totalExpenses).toLocaleString()} / {Math.round(data.vatAmount).toLocaleString()}
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-extrabold text-slate-900">Live Governance &amp; Custody Audit Trail</h2>
              <Link href="/dashboard/finance/control" className="text-xs font-bold text-[#0b4fd6] hover:underline">
                Cash Registers →
              </Link>
            </div>
            {data.auditTrail.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center border border-dashed border-slate-200 rounded-xl">
                No receipts signed in this window.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.auditTrail.map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">RECEIPT {entry.receipt}</div>
                      <div className="text-[11px] text-slate-500">
                        {entry.tender} • {currency} {Math.round(entry.amount).toLocaleString()}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400 shrink-0">{entry.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
