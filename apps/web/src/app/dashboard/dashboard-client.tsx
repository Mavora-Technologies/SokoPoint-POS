'use client';

import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  TrendingUp,
  Receipt,
  ShoppingBag,
  Package,
  Wallet,
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  Users,
  BarChart3,
  Settings,
  HelpCircle,
  Store,
  UserCog,
  Percent,
  Plug,
  Activity,
  Box,
  Search,
  Bell,
  Plus,
  Clock,
  ChefHat,
  XCircle,
  CheckCircle2,
  Menu,
  AlertCircle,
  LogIn,
  ShieldCheck,
  PhoneCall,
} from 'lucide-react';
import { format, subDays, isAfter, isBefore, startOfDay, endOfDay, parseISO } from 'date-fns';
import api from '../../lib/api';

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
  items?: { productName?: string; name?: string; quantity: number; subtotal?: number; unitPrice?: number }[];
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
  createdAt?: string;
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

const TIME_PILLS = [
  { label: '7 Days', filter: 'Past 7 Days' },
  { label: '30 Days', filter: 'Past 30 Days' },
  { label: '90 Days', filter: 'Past 90 Days' },
  { label: '1 Year', filter: 'Past 1 Year' },
] as const;

export default function DashboardClient() {
  const [rawData, setRawData] = useState<{
    orders: RawOrder[];
    products: RawProduct[];
    customers: RawCustomer[];
    expenses: RawExpense[];
    availableBranches: string[];
  }>({
    orders: [],
    products: [],
    customers: [],
    expenses: [],
    availableBranches: ['Nairobi Main Branch'],
  });

  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tenantName, setTenantName] = useState('SokoPoint Enterprise');
  const [userName, setUserName] = useState('Sarah Wanjiku');
  const [userRole, setUserRole] = useState('Store Manager');
  const [currency, setCurrency] = useState('KSh');
  const [activeTab, setActiveTab] = useState('Executive Overview');
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [branchOpen, setBranchOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState('All Branch Locations');

  const [channelOpen, setChannelOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState('All Sales Channels');

  const [timeOpen, setTimeOpen] = useState(false);
  const [selectedTime, setSelectedTime] = useState('Past 30 Days');

  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const branchRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (branchRef.current && !branchRef.current.contains(event.target as Node)) setBranchOpen(false);
      if (channelRef.current && !channelRef.current.contains(event.target as Node)) setChannelOpen(false);
      if (timeRef.current && !timeRef.current.contains(event.target as Node)) setTimeOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setAuthError(null);

      let unauthorizedHit = false;
      const safeGet = async (url: string) => {
        try {
          return await api.get(url);
        } catch (err: any) {
          if (err?.response?.status === 401) unauthorizedHit = true;
          return { data: { data: [] } };
        }
      };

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
      if (profile?.name || profile?.fullName) setUserName(profile.name || profile.fullName);
      if (profile?.role) setUserRole(profile.role);

      const orders: RawOrder[] = Array.isArray(ordersRes.data?.data) ? ordersRes.data.data : [];
      const products: RawProduct[] = Array.isArray(productsRes.data?.data) ? productsRes.data.data : [];
      const customers: RawCustomer[] = Array.isArray(customersRes.data?.data) ? customersRes.data.data : [];
      const expenses: RawExpense[] = Array.isArray(expensesRes.data?.data) ? expensesRes.data.data : [];
      const branchesList: RawBranch[] = Array.isArray(branchesRes.data?.data) ? branchesRes.data.data : [];

      const branchNamesFromApi = branchesList
        .map((b) => b.name || b.branchName)
        .filter((n): n is string => Boolean(n));
      const branchNamesFromOrders = orders
        .map((o) => o.branchName)
        .filter((n): n is string => Boolean(n));

      const mergedBranches = [
        'All Branch Locations',
        ...Array.from(new Set([...branchNamesFromApi, ...branchNamesFromOrders])),
      ];

      setRawData({
        orders,
        products,
        customers,
        expenses,
        availableBranches: mergedBranches,
      });
    } catch (error) {
      console.error('Failed to fetch tenant telemetry:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // --- LIVE TENANT-ISOLATED TELEMETRY AGGREGATION ---
  const data = useMemo(() => {
    const now = new Date();
    let rangeStart = startOfDay(now);
    let rangeEnd = endOfDay(now);

    if (selectedTime === 'Yesterday') {
      rangeStart = startOfDay(subDays(now, 1));
      rangeEnd = endOfDay(subDays(now, 1));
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
      rangeEnd = endOfDay(parseISO(endDate));
    }

    const q = searchQuery.trim().toLowerCase();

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
        if (isBefore(dt, rangeStart) || isAfter(dt, rangeEnd)) return false;
      }
      if (q) {
        const matchesOrder =
          (o.orderNumber || '').toLowerCase().includes(q) ||
          (o.paymentMethod || '').toLowerCase().includes(q) ||
          (o.items || []).some((i) => (i.productName || i.name || '').toLowerCase().includes(q));
        if (!matchesOrder) return false;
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
    const completedOrders = filteredOrders.filter((o) => (o.status || 'completed').toLowerCase() === 'completed').length;
    const pendingOrders = filteredOrders.filter((o) => (o.status || '').toLowerCase() === 'pending').length;
    const preparingOrders = filteredOrders.filter((o) => (o.status || '').toLowerCase() === 'preparing').length;
    const cancelledOrders = filteredOrders.filter((o) =>
      ['cancelled', 'canceled', 'voided'].includes((o.status || '').toLowerCase())
    ).length;

    const itemsSold = filteredOrders.reduce(
      (sum, o) => sum + (o.items || []).reduce((itemSum, item) => itemSum + Number(item.quantity || 0), 0),
      0
    );

    const totalStockItems = rawData.products.length;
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

    // Trend Data grouped by day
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

    // Channel Mix (In-Store / Online / Delivery)
    const channelMap: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      const rawCh = (o.channel || 'In-Store').toLowerCase();
      const key = rawCh.includes('online')
        ? 'Online'
        : rawCh.includes('delivery')
        ? 'Delivery'
        : 'In-Store';
      channelMap[key] = (channelMap[key] || 0) + Number(o.total || 0);
    });
    const channelData = Object.entries(channelMap).map(([channel, amount]) => ({ channel, amount }));

    // Top Selling Products
    const productMap: Record<string, { name: string; sold: number; rev: number }> = {};
    filteredOrders.forEach((o) => {
      (o.items || []).forEach((item) => {
        const name = item.productName || item.name || 'Retail Item';
        if (!productMap[name]) productMap[name] = { name, sold: 0, rev: 0 };
        productMap[name].sold += Number(item.quantity || 1);
        productMap[name].rev += Number(item.subtotal || Number(item.unitPrice || 0) * Number(item.quantity || 1));
      });
    });
    const topSelling = Object.values(productMap)
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 5);

    // Recent Activities
    const recentActivities = [
      ...filteredOrders.slice(0, 3).map((o) => ({
        id: o.id,
        title: `New order #${o.orderNumber || o.id.slice(0, 6)} - ${currency} ${Number(o.total || 0).toLocaleString()}`,
        time: o.createdAt ? format(parseISO(o.createdAt), 'HH:mm') : 'Just now',
        dot: 'bg-blue-600',
      })),
      ...lowStockProducts.slice(0, 1).map((p) => ({
        id: p.id,
        title: `Stock alert: Low stock - ${p.name}`,
        time: 'Live',
        dot: 'bg-amber-500',
      })),
    ];

    const auditTrail = filteredOrders.slice(0, 4).map((o) => ({
      event: `RECEIPT ${o.orderNumber || o.id.slice(0, 8)}`,
      user: `${(o.paymentMethod || 'CASH').toUpperCase()} • ${currency} ${Number(o.total || 0).toLocaleString()}`,
      timestamp: o.createdAt ? format(parseISO(o.createdAt), 'HH:mm') : 'Live',
    }));

    return {
      totalSales,
      netRevenue,
      vatAmount,
      transactionCount,
      wholesaleOrders,
      completedOrders,
      pendingOrders,
      preparingOrders,
      cancelledOrders,
      itemsSold,
      totalStockItems,
      lowStockItems,
      outOfStockItems,
      stockValuation,
      totalCustomers,
      outstandingCredit,
      totalExpenses,
      cashSales,
      trendData,
      channelData,
      topSelling,
      recentActivities,
      auditTrail,
    };
  }, [rawData, selectedBranch, selectedChannel, selectedTime, startDate, endDate, currency, searchQuery]);

  // --- DYNAMIC SVG AREA GRAPH ---
  const isGraphEmpty = data.trendData.length === 0 || data.totalSales === 0;
  const svgWidth = 760;
  const svgHeight = 250;
  const pad = { top: 24, right: 20, bottom: 34, left: 56 };
  const chartW = svgWidth - pad.left - pad.right;
  const chartH = svgHeight - pad.top - pad.bottom;

  const maxSalesValue = isGraphEmpty ? 0 : Math.max(...data.trendData.map((d) => Number(d.sales)), 10);
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((pct) => ({
    y: pad.top + chartH - pct * chartH,
    val: maxSalesValue * pct,
  }));

  const points = data.trendData.map((item, index) => ({
    x: pad.left + (data.trendData.length > 1 ? (index / (data.trendData.length - 1)) * chartW : chartW / 2),
    y: pad.top + chartH - (Number(item.sales) / (maxSalesValue || 1)) * chartH,
    label: item.label,
    sales: Number(item.sales),
  }));

  const peakPoint = useMemo(() => {
    if (points.length === 0) return null;
    return points.reduce((best, cur) => (cur.sales > best.sales ? cur : best), points[0]);
  }, [points]);

  let linePath = '';
  let areaPath = '';
  if (!isGraphEmpty && points.length > 1) {
    linePath = `M ${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cp1x = p0.x + (p1.x - p0.x) / 3;
      const cp2x = p1.x - (p1.x - p0.x) / 3;
      linePath += ` C ${cp1x},${p0.y} ${cp2x},${p1.y} ${p1.x},${p1.y}`;
    }
    areaPath = `${linePath} L ${points[points.length - 1].x},${pad.top + chartH} L ${points[0].x},${pad.top + chartH} Z`;
  } else if (!isGraphEmpty && points.length === 1) {
    linePath = `M ${points[0].x - 28},${points[0].y} L ${points[0].x + 28},${points[0].y}`;
    areaPath = `M ${points[0].x - 28},${pad.top + chartH} L ${points[0].x - 28},${points[0].y} L ${points[0].x + 28},${points[0].y} L ${points[0].x + 28},${pad.top + chartH} Z`;
  }

  // --- DYNAMIC DONUT CHART ---
  const channelTotal = data.channelData.reduce((sum, ch) => sum + Number(ch.amount || 0), 0);
  const donutSegments = useMemo(() => {
    if (data.channelData.length === 0 || channelTotal === 0) return [];
    let currentOffset = 0;
    const circumference = 2 * Math.PI * 40;
    const colors = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b'];

    return data.channelData.map((ch, i) => {
      const percentage = Number(ch.amount) / channelTotal;
      const strokeDasharray = `${percentage * circumference} ${circumference}`;
      const strokeDashoffset = -currentOffset;
      currentOffset += percentage * circumference;
      return { ...ch, percentage, strokeDasharray, strokeDashoffset, color: colors[i % colors.length] };
    });
  }, [data.channelData, channelTotal]);

  const navGroups = [
    {
      title: 'Sales & Operations',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
        { label: 'Point of Sale (POS)', icon: Receipt, href: '/dashboard/pos' },
        { label: 'Orders & Sales', icon: ShoppingBag, href: '/dashboard/sales' },
        { label: 'Inventory', icon: Package, href: '/dashboard/inventory' },
        { label: 'Products & Pricing', icon: Box, href: '/dashboard/products' },
        { label: 'Customers & Loyalty', icon: Users, href: '/dashboard/customers' },
        { label: 'Promotions & Discounts', icon: Percent, href: '/dashboard/promotions' },
      ],
    },
    {
      title: 'Business Management',
      items: [
        { label: 'Branches & Stores', icon: Store, href: '/dashboard/branches' },
        { label: 'Staff Management', icon: UserCog, href: '/dashboard/staff' },
        { label: 'Reports & Analytics', icon: BarChart3, href: '/dashboard/reports' },
        { label: 'Finance & Payments', icon: Wallet, href: '/dashboard/finance' },
      ],
    },
    {
      title: 'System Settings',
      items: [
        { label: 'Settings', icon: Settings, href: '/dashboard/settings' },
        { label: 'Integrations', icon: Plug, href: '/dashboard/integrations' },
        { label: 'Help & Support', icon: HelpCircle, href: '/dashboard/support' },
      ],
    },
  ];

  const tabs = [
    { name: 'Executive Overview', icon: TrendingUp },
    { name: 'Retail & Wholesale', icon: ShoppingBag },
    { name: 'Inventory & Procurement', icon: Package },
    { name: 'Treasury & Compliance', icon: ShieldCheck },
  ];

  const initials = userName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#f4f7fb] text-slate-800 font-sans antialiased">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/50 z-40 lg:hidden"
        />
      )}

      {/* Left Brand Sidebar (Matches 3rd Screenshot) */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0 bg-gradient-to-b from-[#0b4fd6] via-[#0c43b8] to-[#082c7d] text-white flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0b4fd6] flex items-center justify-center font-black shadow-sm shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-base font-black tracking-tight leading-none">SokoPoint POS</div>
              <div className="text-[11px] text-blue-100/90 mt-1 truncate">Sell smarter. Manage better.</div>
            </div>
          </div>

          {/* Navigation Groups */}
          <nav className="px-3 py-4 space-y-5 overflow-y-auto max-h-[calc(100vh-175px)]">
            {navGroups.map((group) => (
              <div key={group.title}>
                <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-200/80">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeNav === item.label;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => {
                          setActiveNav(item.label);
                          setSidebarOpen(false);
                        }}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-white text-[#0b4fd6] shadow-sm'
                            : 'text-blue-50/90 hover:bg-white/10'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Support Footer Card */}
        <div className="p-3.5 border-t border-white/10">
          <div className="rounded-xl bg-white/10 backdrop-blur-sm p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-400/20 border border-emerald-300/30 flex items-center justify-center text-emerald-200 shrink-0">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-blue-100">Support</div>
              <div className="text-xs font-extrabold tracking-tight text-white truncate">0795 707823</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Branch Dropdown */}
            <div className="relative" ref={branchRef}>
              <button
                onClick={() => setBranchOpen(!branchOpen)}
                className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700"
              >
                <Store className="w-3.5 h-3.5 text-[#0b4fd6]" />
                <span className="truncate max-w-[170px] sm:max-w-[220px]">{selectedBranch}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {branchOpen && (
                <div className="absolute top-full left-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 max-h-60 overflow-y-auto">
                  {rawData.availableBranches.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => {
                        setSelectedBranch(opt);
                        setBranchOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs transition-colors ${
                        selectedBranch === opt ? 'bg-[#0b4fd6] text-white font-semibold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Bar */}
            <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 w-72 lg:w-80">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, orders, or customers..."
                className="bg-transparent text-xs text-slate-700 placeholder:text-slate-400 outline-none w-full"
              />
              <span className="text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded shrink-0">
                Ctrl+K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard/pos"
              className="hidden sm:inline-flex items-center gap-1.5 bg-[#0b4fd6] hover:bg-[#093ea8] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-colors"
            >
              <Receipt className="w-3.5 h-3.5" /> Open POS
            </Link>

            {/* Channel Filter */}
            <div className="relative hidden xl:block" ref={channelRef}>
              <button
                onClick={() => setChannelOpen(!channelOpen)}
                className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span className="truncate max-w-[140px]">{selectedChannel}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {channelOpen && (
                <div className="absolute top-full right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5">
                  {['All Sales Channels', 'In-Store', 'Online', 'Wholesale', 'Delivery'].map((opt) => (
                    <button
                      key={opt}
                      onClick={() => {
                        setSelectedChannel(opt);
                        setChannelOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs ${
                        selectedChannel === opt ? 'bg-[#0b4fd6] text-white font-semibold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Time Filter Dropdown */}
            <div className="relative hidden sm:block" ref={timeRef}>
              <button
                onClick={() => setTimeOpen(!timeOpen)}
                className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>{selectedTime}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
              {timeOpen && (
                <div className="absolute top-full right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5">
                  {['Today', 'Yesterday', 'Past 7 Days', 'Past 30 Days', 'Past 90 Days', 'Past 1 Year', 'Custom Range'].map(
                    (opt) => (
                      <button
                        key={opt}
                        onClick={() => {
                          setSelectedTime(opt);
                          setShowCustomPicker(opt === 'Custom Range');
                          setTimeOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs ${
                          selectedTime === opt ? 'bg-[#0b4fd6] text-white font-semibold' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            <button
              onClick={fetchDashboardData}
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              aria-label="Refresh telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button className="relative p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50" aria-label="Notifications">
              <Bell className="w-4 h-4" />
              {data.lowStockItems > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {Math.min(data.lowStockItems, 9)}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-[#0b4fd6] text-white text-xs font-bold flex items-center justify-center">
                {initials}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-bold text-slate-900">{userName}</div>
                <div className="text-[10px] text-slate-500">{userRole}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-5 max-w-[1600px] w-full mx-auto">
          {/* Session Warning Banner */}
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

          {/* Custom Date Range Picker */}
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
                  if (startDate && endDate) fetchDashboardData();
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

          {/* Hero Banner (3rd Screenshot Style) */}
          <section className="rounded-2xl bg-gradient-to-r from-[#0b4fd6] via-[#1366f1] to-[#1d8cf8] text-white p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-100/90 mb-1">
                {tenantName} • {selectedBranch}
              </div>
              <h1 className="text-2xl font-black tracking-tight">{activeTab}</h1>
              <p className="text-xs sm:text-sm text-blue-100 mt-1">
                Welcome back, {userName.split(' ')[0]}. Here&apos;s what&apos;s happening at your store today.
              </p>
              <div className="inline-flex items-center gap-1.5 mt-3 text-xs text-blue-50/90 bg-white/10 px-3 py-1 rounded-lg">
                <Clock className="w-3.5 h-3.5" />
                <span>{format(new Date(), 'EEE, MMM dd, yyyy • HH:mm')}</span>
              </div>
            </div>

            <div className="flex flex-col items-start md:items-end gap-2.5">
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

          {/* Sub-View Tabs */}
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

          {/* 5-Card KPI Strip (3rd Screenshot Style) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500">Total Sales</div>
                <div className="text-lg font-black text-slate-900 truncate">
                  {currency} {loading ? '...' : Math.round(data.totalSales).toLocaleString()}
                </div>
                <div className="text-[11px] font-bold text-emerald-600">
                  VAT: {currency} {Math.round(data.vatAmount).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-cyan-500 text-white flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500">Total Orders</div>
                <div className="text-lg font-black text-slate-900">
                  {loading ? '...' : data.transactionCount.toLocaleString()}
                </div>
                <div className="text-[11px] font-bold text-emerald-600">{data.wholesaleOrders} Wholesale</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500">Active Customers</div>
                <div className="text-lg font-black text-slate-900">
                  {loading ? '...' : data.totalCustomers.toLocaleString()}
                </div>
                <div className="text-[11px] font-bold text-blue-600">
                  Credit: {currency} {Math.round(data.outstandingCredit).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500">Items Sold</div>
                <div className="text-lg font-black text-slate-900">
                  {loading ? '...' : data.itemsSold.toLocaleString()}
                </div>
                <div className="text-[11px] font-bold text-rose-600">{data.lowStockItems} Low Alerts</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500">Net Revenue</div>
                <div className="text-lg font-black text-slate-900 truncate">
                  {currency} {loading ? '...' : Math.round(data.netRevenue).toLocaleString()}
                </div>
                <div className="text-[11px] font-bold text-emerald-600">
                  Stock: {currency} {Math.round(data.stockValuation).toLocaleString()}
                </div>
              </div>
            </div>
          </section>

          {/* Main 3-Column Analytics Row */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Sales Trend Area Chart */}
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

              <div className="flex-1 min-h-[250px] relative">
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
                      <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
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

                    <path d={areaPath} fill="url(#salesAreaGrad)" />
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
                      <g transform={`translate(${Math.min(Math.max(peakPoint.x, 110), svgWidth - 110)}, ${Math.max(peakPoint.y - 34, 18)})`}>
                        <rect x="-54" y="-14" width="108" height="22" rx="6" fill="#0f172a" />
                        <text x="0" y="1" textAnchor="middle" className="fill-white text-[10px] font-bold">
                          {currency} {Math.round(peakPoint.sales).toLocaleString()}
                        </text>
                      </g>
                    )}
                  </svg>
                )}
              </div>
            </div>

            {/* Sales by Channel Donut */}
            <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Sales by Channel</h2>
                <p className="text-xs text-slate-500">Order channel breakdown</p>
              </div>

              <div className="my-4 flex flex-col items-center justify-center relative">
                <svg viewBox="0 0 120 120" className="w-40 h-40 -rotate-90">
                  <circle cx="60" cy="60" r="40" fill="none" stroke="#f1f5f9" strokeWidth="16" />
                  {donutSegments.map((seg, i) => (
                    <circle
                      key={i}
                      cx="60"
                      cy="60"
                      r="40"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={seg.strokeDasharray}
                      strokeDashoffset={seg.strokeDashoffset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-[10px] font-bold uppercase text-slate-400">{currency}</span>
                  <span className="text-sm font-black text-slate-900">{Math.round(channelTotal).toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500">Total</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {donutSegments.length === 0 ? (
                  <div className="text-slate-400 text-center py-2">No channel data</div>
                ) : (
                  donutSegments.map((seg) => (
                    <div key={seg.channel} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600 font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                        {seg.channel}
                      </span>
                      <span className="font-bold text-slate-900">{Math.round(seg.percentage * 100)}%</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Top Products */}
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
                    <div key={item.name} className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 last:border-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-blue-50 text-[#0b4fd6] text-[10px] font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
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

          {/* Bottom 3-Column Operations Row (3rd Screenshot Style) */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Today's Orders */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-extrabold text-slate-900">Today&apos;s Orders</h2>
                <Link href="/dashboard/sales" className="text-xs font-bold text-[#0b4fd6] hover:underline">
                  View Live →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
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
                  <ChefHat className="w-4 h-4 text-purple-600 mx-auto mb-1" />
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

            {/* Recent Activities */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-extrabold text-slate-900">Recent Activities</h2>
                <span className="text-[11px] font-semibold text-slate-400">Live Telemetry</span>
              </div>
              <div className="space-y-3">
                {data.recentActivities.length === 0 ? (
                  <div className="text-xs text-slate-400 py-6 text-center">No recent activity yet.</div>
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

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="mb-4">
                <h2 className="text-sm font-extrabold text-slate-900">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/dashboard/pos"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 text-xs font-bold text-slate-800 transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#0b4fd6]" /> New Sale
                </Link>
                <Link
                  href="/dashboard/products"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 text-xs font-bold text-slate-800 transition-colors"
                >
                  <Box className="w-4 h-4 text-[#0b4fd6]" /> Add Product
                </Link>
                <Link
                  href="/dashboard/sales"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 text-xs font-bold text-slate-800 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-[#0b4fd6]" /> View Orders
                </Link>
                <Link
                  href="/dashboard/inventory"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 py-3 text-xs font-bold text-slate-800 transition-colors"
                >
                  <Package className="w-4 h-4 text-[#0b4fd6]" /> Manage Stock
                </Link>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
