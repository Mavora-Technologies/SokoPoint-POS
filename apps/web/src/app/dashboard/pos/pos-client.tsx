'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Loader2,
  CheckCircle2,
  Banknote,
  Smartphone,
  Printer,
  X,
  ChevronUp,
  User,
  UserPlus,
  LogIn,
  Store,
  Truck,
  Package,
  RefreshCw,
  Landmark,
  FileText,
  Wallet,
  Lock,
  Wifi,
  WifiOff,
  Clock,
  Building2,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import api from '../../../lib/api';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

interface Product {
  id: string;
  tenantId?: string;
  name: string;
  category?: string;
  sku?: string;
  barcode?: string;
  sellingPrice: string | number;
  wholesalePrice?: string | number;
  price?: string | number;
  stock?: number;
  minimumStock?: number;
  reorderLevel?: number;
  imageUrl?: string;
}

interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  creditBalance?: string | number;
}

interface BranchOption {
  id: string;
  name: string;
  branchCode?: string;
  isActive?: boolean;
}

interface DrawerOption {
  id: string;
  terminalName: string;
  status: string;
  branchId?: string | null;
}

interface CartItem {
  cartId: string;
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  maxStock: number;
}

interface ReceiptData {
  receiptNumber: string;
  items: CartItem[];
  total: number;
  subtotal: number;
  taxableBase: number;
  tax: number;
  method: string;
  paymentRef?: string;
  saleChannel: string;
  amountTendered?: number;
  change?: number;
  date: string;
  time: string;
  cashierName: string;
  customerName: string;
  customerPhone?: string | null;
  isRefund: boolean;
  businessName: string;
  branchName: string;
  currency: string;
}

type SaleChannel = 'Retail Checkout' | 'Wholesale Dispatch' | 'Delivery';
type PaymentMethod = 'Cash' | 'M-Pesa' | 'Card' | 'Credit' | 'Bank';

export default function POSClient() {
  const [isMounted, setIsMounted] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [autoLock, setAutoLock] = useState(false);

  const [tenantId, setTenantId] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>('');
  const [drawers, setDrawers] = useState<DrawerOption[]>([]);
  const [selectedDrawerId, setSelectedDrawerId] = useState<string>('');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [saleChannel, setSaleChannel] = useState<SaleChannel>('Retail Checkout');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [amountTendered, setAmountTendered] = useState('');
  const [isRefundMode, setIsRefundMode] = useState(false);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  // Customer linking & Quick Add Customer modal
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [newCustomerForm, setNewCustomerForm] = useState({ name: '', phone: '', email: '' });

  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [paperSize, setPaperSize] = useState<'80mm' | '58mm'>('80mm');

  // Hydrated dynamically from /auth/me
  const [cashierName, setCashierName] = useState('');
  const [cashierRole, setCashierRole] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [currency, setCurrency] = useState('KES');

  const searchInputRef = useRef<HTMLInputElement>(null);

  const getProductStock = (product: Product): number => {
    if (product.stock !== undefined && product.stock !== null) return Number(product.stock);
    if (product.reorderLevel !== undefined && product.reorderLevel !== null)
      return Number(product.reorderLevel);
    if (product.minimumStock !== undefined && product.minimumStock !== null)
      return Number(product.minimumStock);
    return 0;
  };

  const getProductImageUrl = (product: Product): string => {
    if (product.imageUrl && !product.imageUrl.includes('placehold.co')) {
      return product.imageUrl;
    }
    return `/products/${product.name}.jpg`;
  };

  const getPlaceholderImage = (name: string): string =>
    `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=eff6ff&color=041f56&size=200`;

  const broadcastSync = useCallback(
    (
      type: 'ORDER_CREATED' | 'ORDER_UPDATED' | 'BRANCH_SWITCHED',
      extra?: Record<string, any>
    ) => {
      if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
      const activeTenant = tenantId || localStorage.getItem('tenantId') || '';
      if (!activeTenant) return;
      try {
        const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.postMessage({
          type,
          tenantId: activeTenant,
          timestamp: Date.now(),
          ...extra,
        });
        channel.close();
      } catch {
        // Ignore unsupported environments
      }
    },
    [tenantId]
  );

  const loadPosContext = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setSyncing(true);
      } else {
        setLoading(true);
      }
      setAuthError(null);

      const [meRes, customersRes, productsRes, branchesRes, drawersRes] = await Promise.all([
        api.get('/auth/me').catch(() => null),
        api.get('/customers').catch(() => ({ data: { data: [] } })),
        api.get('/products?status=ACTIVE'),
        api.get('/branches').catch(() => ({ data: { data: [] } })),
        api.get('/finance/cash-drawer').catch(() => ({ data: { data: [] } })),
      ]);

      const profile = meRes?.data?.data || meRes?.data;
      const resolvedTenantId = String(
        profile?.tenantId || localStorage.getItem('tenantId') || ''
      );

      if (resolvedTenantId) {
        setTenantId(resolvedTenantId);
        localStorage.setItem('tenantId', resolvedTenantId);
      }

      if (profile) {
        setCashierName(profile.name || profile.email || 'Operator');
        setCashierRole(String(profile.role || 'CASHIER').toUpperCase().replace(/_/g, ' '));
        setBusinessName(profile.businessName || '');
        setCurrency(profile.currency || 'KES');
      }

      // Live tenant branches
      const rawBranches: BranchOption[] = Array.isArray(branchesRes?.data?.data)
        ? branchesRes.data.data
        : Array.isArray(branchesRes?.data)
        ? branchesRes.data
        : [];
      const activeBranches = rawBranches.filter((b) => b.isActive !== false);
      setBranches(activeBranches);

      const savedBranchId =
        localStorage.getItem('activeBranchId') || profile?.branchId || activeBranches[0]?.id || '';
      const matchedBranch =
        activeBranches.find((b) => b.id === savedBranchId) || activeBranches[0];
      if (matchedBranch) {
        setActiveBranchId(matchedBranch.id);
        setBranchName(matchedBranch.name);
        localStorage.setItem('activeBranchId', matchedBranch.id);
        localStorage.setItem('activeBranchName', matchedBranch.name);
      } else if (profile?.branchName) {
        setBranchName(profile.branchName);
      }

      // Live cash drawers / tills
      const rawDrawers = Array.isArray(drawersRes?.data?.data)
        ? drawersRes.data.data
        : Array.isArray(drawersRes?.data?.drawers)
        ? drawersRes.data.drawers
        : [];
      const mappedDrawers: DrawerOption[] = rawDrawers.map((d: any) => ({
        id: String(d.id),
        terminalName: String(d.terminalName || d.registerName || d.name || 'POS Terminal'),
        status: String(d.status || 'CLOSED').toUpperCase(),
        branchId: d.branchId || null,
      }));
      setDrawers(mappedDrawers);
      if (mappedDrawers.length > 0) {
        setSelectedDrawerId((prev) =>
          prev && mappedDrawers.some((d) => d.id === prev)
            ? prev
            : mappedDrawers.find((d) => d.status === 'OPEN')?.id || mappedDrawers[0].id
        );
      }

      const rawCustomers = Array.isArray(customersRes?.data?.data)
        ? customersRes.data.data
        : Array.isArray(customersRes?.data)
        ? customersRes.data
        : [];
      setCustomers(rawCustomers);

      const rawProducts: Product[] = Array.isArray(productsRes.data?.data)
        ? productsRes.data.data
        : Array.isArray(productsRes.data)
        ? productsRes.data
        : [];

      const scopedProducts = resolvedTenantId
        ? rawProducts.filter(
            (p: Product) => !p.tenantId || String(p.tenantId) === resolvedTenantId
          )
        : rawProducts;

      setProducts(scopedProducts);

      // Build dynamic category pills from DB categories + product categories
      const catSet = new Set<string>();
      const apiCategories = Array.isArray(productsRes.data?.categories)
        ? productsRes.data.categories
        : [];
      apiCategories.forEach((c: any) => {
        if (c?.name && String(c.name).trim()) catSet.add(String(c.name).trim());
      });
      scopedProducts.forEach((p) => {
        if (p.category && String(p.category).trim()) catSet.add(String(p.category).trim());
      });
      setCategories(Array.from(catSet).sort((a, b) => a.localeCompare(b)));
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 401) {
        setAuthError('Unauthorized (401): Invalid or expired token. Please sign in again.');
      } else {
        setAuthError(error?.response?.data?.message || 'Unable to load POS catalog.');
      }
      if (!silent) setProducts([]);
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);
      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      void loadPosContext(false);
    }
  }, [isMounted, loadPosContext]);

  // Bidirectional sync across tabs (orders, stock, branches, business profile)
  useEffect(() => {
    if (!isMounted || !tenantId || typeof window === 'undefined') return;

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent) => {
        const msg = event.data;
        if (!msg) return;
        if (msg.type === 'TENANT_CHANGED' && msg.tenantId !== tenantId) {
          setCart([]);
          setProducts([]);
          void loadPosContext(false);
          return;
        }
        if (msg.type === 'BRANCH_SWITCHED' && msg.branchId) {
          setActiveBranchId(msg.branchId);
          if (msg.branchName) setBranchName(msg.branchName);
          return;
        }
        if (
          (!msg.tenantId || msg.tenantId === tenantId) &&
          (msg.type === 'ORDER_UPDATED' ||
            msg.type === 'ORDER_CREATED' ||
            msg.type === 'BRANCHES_UPDATED' ||
            msg.type === 'BUSINESS_UPDATED')
        ) {
          void loadPosContext(true);
        }
      };
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadPosContext(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      channel?.close();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isMounted, tenantId, loadPosContext]);

  const handleBranchChange = (nextBranchId: string) => {
    const found = branches.find((b) => b.id === nextBranchId);
    if (!found) return;
    setActiveBranchId(found.id);
    setBranchName(found.name);
    localStorage.setItem('activeBranchId', found.id);
    localStorage.setItem('activeBranchName', found.name);
    broadcastSync('BRANCH_SWITCHED', { branchId: found.id, branchName: found.name });
  };

  const handleLockTerminal = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('soko_terminal_locked', 'true');
      window.location.reload();
    }
  };

  const activeDrawer = useMemo(
    () => drawers.find((d) => d.id === selectedDrawerId) || drawers[0] || null,
    [drawers, selectedDrawerId]
  );

  const hasOpenDrawer = drawers.some((d) => d.status === 'OPEN');

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== 'ALL') {
        if ((p.category || '').toLowerCase() !== selectedCategory.toLowerCase()) {
          return false;
        }
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  if (!isMounted) {
    return (
      <div className="min-h-screen flex items-center justify-center w-full bg-[#F4F7FB]">
        <Loader2 className="h-10 w-10 animate-spin text-[#0554F4]" />
      </div>
    );
  }

  const handleSelectCustomer = (customerId: string) => {
    setSelectedCustomerId(customerId);
    if (!customerId) {
      setCustomerName('Walk-in Customer');
      setCustomerPhone(null);
      return;
    }
    const found = customers.find((c) => c.id === customerId);
    if (found) {
      setCustomerName(found.name);
      setCustomerPhone(found.phone || null);
    }
  };

  const handleQuickAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerForm.name.trim()) return;
    try {
      setSavingCustomer(true);
      const res = await api.post('/customers', {
        name: newCustomerForm.name.trim(),
        phone: newCustomerForm.phone.trim() || undefined,
        email: newCustomerForm.email.trim() || undefined,
      });
      const created: Customer | undefined = res.data?.data || res.data;
      if (created?.id) {
        setCustomers((prev) => [created, ...prev]);
        setSelectedCustomerId(created.id);
        setCustomerName(created.name);
        setCustomerPhone(created.phone || null);
      }
      setNewCustomerForm({ name: '', phone: '', email: '' });
      setIsAddCustomerOpen(false);
    } catch (err: any) {
      setStatusNotice(err?.response?.data?.message || 'Failed to add customer.');
    } finally {
      setSavingCustomer(false);
    }
  };

  const getUnitPrice = (product: Product): number =>
    Number(product.sellingPrice ?? product.price ?? 0);

  const addToCart = (product: Product) => {
    const unitPrice = getUnitPrice(product);
    if (Number.isNaN(unitPrice) || unitPrice < 0) {
      setStatusNotice('This product does not have a valid selling price configured.');
      return;
    }

    const availableStock = getProductStock(product);
    if (availableStock <= 0 && !isRefundMode) {
      setStatusNotice(`${product.name} is currently out of stock.`);
      return;
    }

    setStatusNotice(null);

    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= availableStock && !isRefundMode) {
          setStatusNotice(`Only ${availableStock} units of ${product.name} available in stock.`);
          return prev;
        }
        const nextQty = existing.quantity + 1;
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: nextQty, subtotal: nextQty * unitPrice }
            : item
        );
      }

      return [
        ...prev,
        {
          cartId: crypto.randomUUID(),
          productId: product.id,
          name: product.name,
          sku: product.sku || '',
          quantity: 1,
          unitPrice,
          subtotal: unitPrice,
          maxStock: availableStock,
        },
      ];
    });
  };

  const handleBarcodeScan = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const match = products.find(
        (p) =>
          p.barcode?.toLowerCase() === q ||
          p.sku?.toLowerCase() === q ||
          p.id.toLowerCase() === q
      );
      if (match) {
        addToCart(match);
        setSearchQuery('');
      }
    }
  };

  const removeFromCart = (cartId: string) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const updateQuantity = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.cartId !== cartId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.maxStock && !isRefundMode) {
            setStatusNotice(`Only ${item.maxStock} units available in stock.`);
            return item;
          }
          return { ...item, quantity: nextQty, subtotal: nextQty * item.unitPrice };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const rawSubtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const cartSubtotal = isRefundMode ? -Math.abs(rawSubtotal) : rawSubtotal;
  const taxRate = 0.16;
  const taxableBaseNet = cartSubtotal / (1 + taxRate);
  const cartTax = taxableBaseNet * taxRate;
  const cartTotal = cartSubtotal;

  const tendered = parseFloat(amountTendered) || 0;
  const isCashShort =
    paymentMethod === 'Cash' && !isRefundMode && tendered < cartTotal - 0.01;
  const changeDue =
    paymentMethod === 'Cash' && tendered > cartTotal && !isRefundMode
      ? tendered - cartTotal
      : 0;
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (isCashShort) {
      setStatusNotice('Amount tendered cannot be less than the total amount.');
      return;
    }

    setProcessing(true);
    setStatusNotice(null);

    try {
      const receiptNum = `SOKO-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
      const normalizedMethod =
        paymentMethod === 'M-Pesa' ? 'mpesa' : paymentMethod.toLowerCase();
      const resolvedCustomerName = customerName.trim() || 'Walk-in Customer';

      const payload = {
        orderNum: receiptNum,
        customerId: selectedCustomerId || null,
        customer: resolvedCustomerName,
        saleChannel,
        method: normalizedMethod,
        paymentRef: paymentRef.trim() || null,
        isRefund: isRefundMode,
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: isRefundMode ? -Math.abs(item.quantity) : item.quantity,
        })),
      };

      const orderRes = await api.post('/orders', payload);
      const savedOrder = orderRes.data?.data;

      const serverTotal = savedOrder ? Math.abs(Number(savedOrder.total)) : Math.abs(cartTotal);
      const serverTax = savedOrder ? Math.abs(Number(savedOrder.tax)) : Math.abs(cartTax);
      const serverBase = savedOrder
        ? Math.abs(Number(savedOrder.subtotal))
        : Math.abs(taxableBaseNet);
      const serverReceiptNum = savedOrder?.orderNumber || savedOrder?.orderNum || receiptNum;
      const serverChange =
        paymentMethod === 'Cash' && tendered > serverTotal && !isRefundMode
          ? tendered - serverTotal
          : 0;

      const now = new Date();
      setReceipt({
        receiptNumber: serverReceiptNum,
        items: [...cart],
        total: serverTotal,
        subtotal: serverTotal,
        taxableBase: serverBase,
        tax: serverTax,
        method: paymentMethod,
        paymentRef: paymentRef.trim() || undefined,
        saleChannel,
        amountTendered: tendered,
        change: serverChange,
        date: now.toLocaleDateString('en-GB'),
        time: now.toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
        }),
        cashierName: cashierName || 'Cashier',
        customerName: resolvedCustomerName,
        customerPhone,
        isRefund: isRefundMode,
        businessName: businessName || 'SokoPoint POS',
        branchName: branchName || 'Main Branch',
        currency,
      });

      broadcastSync('ORDER_CREATED', { orderId: savedOrder?.id });

      setCart([]);
      setAmountTendered('');
      setPaymentRef('');
      setSelectedCustomerId('');
      setCustomerName('Walk-in Customer');
      setCustomerPhone(null);
      setIsRefundMode(false);
      setIsMobileCartOpen(false);
      await loadPosContext(true);
    } catch (error: any) {
      setStatusNotice(
        error?.response?.data?.message || 'Checkout failed. Server refused transaction.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page { margin: 0; }
              html, body { background: white; height: auto !important; overflow: visible !important; }
              header, aside { display: none !important; }
              #pos-layout { display: none !important; }
              #print-receipt-container {
                display: block !important;
                margin: 0 auto !important;
                width: ${paperSize === '80mm' ? '80mm' : '58mm'} !important;
                max-width: ${paperSize === '80mm' ? '80mm' : '58mm'} !important;
                box-shadow: none !important;
                font-family: monospace;
              }
            }
            .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
            .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
            .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
          `,
        }}
      />

      <div
        id="pos-layout"
        className="flex flex-col w-full bg-[#F4F7FB] relative print:hidden h-[calc(100dvh-4rem)] xl:h-[calc(100dvh-4.5rem)] overflow-hidden"
      >
        {/* TOP POS OPERATIONAL BAR (Branch, Cash Drawer, Operator, Status & Quick Links) */}
        <div className="px-3 sm:px-4 pt-3 pb-2 bg-[#F4F7FB] shrink-0 space-y-2">
          <div className="bg-white rounded-2xl border border-blue-100 px-3.5 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
            {/* Left Group: Branch, Cash Drawer, Operator */}
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {/* Branch Selector */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-blue-100">
                <Building2 className="h-4 w-4 text-[#0554F4] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase leading-none">
                    {businessName || 'OUTLET'}
                  </span>
                  <select
                    value={activeBranchId}
                    onChange={(e) => handleBranchChange(e.target.value)}
                    className="text-xs font-extrabold text-[#041F56] bg-transparent outline-none cursor-pointer max-w-[160px] truncate"
                  >
                    {branches.length === 0 ? (
                      <option value="">{branchName || 'Main Branch'}</option>
                    ) : (
                      branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {b.branchCode ? `(${b.branchCode})` : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {/* Cash Drawer / Till Selector */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-blue-100">
                <Wallet className="h-4 w-4 text-[#0554F4] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[9px] font-bold text-slate-400 uppercase leading-none">
                    CASH DRAWER
                  </span>
                  {drawers.length === 0 ? (
                    <Link
                      href="/dashboard/tills"
                      className="text-xs font-extrabold text-[#041F56] hover:text-[#0554F4] whitespace-nowrap"
                    >
                      No Active Till &bull; Setup
                    </Link>
                  ) : (
                    <select
                      value={selectedDrawerId}
                      onChange={(e) => setSelectedDrawerId(e.target.value)}
                      className="text-xs font-extrabold text-[#041F56] bg-transparent outline-none cursor-pointer max-w-[180px] truncate"
                    >
                      {drawers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.terminalName} &bull; {d.status}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Operator Pill */}
              <div className="hidden xl:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50/70 border border-blue-100 text-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0554F4]" />
                <span className="font-bold text-[#041F56]">{cashierName || 'Cashier'}</span>
                {cashierRole && (
                  <span className="text-[10px] font-bold text-[#0554F4] uppercase">
                    ({cashierRole})
                  </span>
                )}
              </div>
            </div>

            {/* Right Group: Auto-Lock, Online, Open Float, Sales, Lock, Sync */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setAutoLock((v) => !v)}
                className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                  autoLock
                    ? 'bg-blue-50 text-[#0554F4] border-blue-200'
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Lock className="h-3 w-3" /> Auto-Lock
              </button>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold border ${
                  isOnline
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
              </span>

              <Link
                href="/dashboard/tills"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold transition-colors"
              >
                <Clock className="h-3 w-3" /> Open Float
              </Link>

              <Link
                href="/dashboard/sales"
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#0554F4] border border-blue-200 text-[11px] font-bold transition-colors"
              >
                <Receipt className="h-3 w-3" /> Sales
              </Link>

              <button
                type="button"
                onClick={handleLockTerminal}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#041F56] hover:bg-[#0554F4] text-white text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Lock className="h-3 w-3" /> Lock
              </button>

              <button
                type="button"
                onClick={() => void loadPosContext(true)}
                disabled={syncing || loading}
                className="p-1.5 rounded-full bg-[#F4F7FB] hover:bg-blue-50 text-[#041F56] border border-blue-100 transition-colors cursor-pointer"
                title="Sync live catalog and stock"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-[#0554F4] ${syncing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Shift Float Warning Banner (when no open cash drawer is active) */}
          {!loading && !hasOpenDrawer && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-amber-900 inline-flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                No open cash drawer shift detected for{' '}
                <strong>{branchName || 'this outlet'}</strong>. Open a shift float to track drawer cash.
              </span>
              <Link
                href="/dashboard/tills"
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-[11px] font-bold whitespace-nowrap self-start sm:self-auto transition-colors"
              >
                Open Shift Float &rarr;
              </Link>
            </div>
          )}
        </div>

        {/* MAIN SPLIT WORKSPACE */}
        <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden">
          {/* LEFT PANEL: Search, Dynamic Categories & Product Grid */}
          <div className="flex flex-col w-full lg:flex-1 h-full overflow-hidden bg-white lg:border-r lg:border-blue-100">
            <div className="p-3 sm:p-4 border-b border-blue-100 bg-white z-10 shrink-0 space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Scan Barcode, SKU, or Search retail & wholesale products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleBarcodeScan}
                    className="w-full pl-10 pr-4 py-2 bg-[#F4F7FB] border border-blue-100 rounded-xl focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] focus:bg-white transition-all text-sm outline-none placeholder:text-slate-400"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/dashboard/wholesale"
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#F4F7FB] hover:bg-blue-50 text-[#041F56] border border-blue-100 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Truck className="h-3.5 w-3.5 text-[#0554F4]" /> Bulk Orders
                  </Link>

                  <button
                    type="button"
                    onClick={() => setIsRefundMode(!isRefundMode)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      isRefundMode
                        ? 'bg-red-100 text-red-700 border border-red-300'
                        : 'bg-[#F4F7FB] text-[#041F56] border border-blue-100 hover:bg-blue-50'
                    }`}
                  >
                    {isRefundMode ? 'Refund Mode Active' : 'Return / Refund'}
                  </button>
                </div>
              </div>

              {/* Dynamic Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-[#041F56] text-white shadow-xs'
                      : 'bg-[#F4F7FB] text-slate-600 hover:bg-blue-50 hover:text-[#041F56]'
                  }`}
                >
                  All ({products.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#0554F4] text-white shadow-xs'
                        : 'bg-[#F4F7FB] text-slate-600 hover:bg-blue-50 hover:text-[#041F56]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {statusNotice && (
              <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-between gap-2 shrink-0">
                <span>{statusNotice}</span>
                <button
                  type="button"
                  onClick={() => setStatusNotice(null)}
                  className="text-amber-600 hover:text-amber-900 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 pb-24 lg:pb-4 custom-scrollbar bg-[#F4F7FB]">
              {loading ? (
                <div className="h-full flex items-center justify-center">
                  <Loader2 className="h-10 w-10 animate-spin text-[#0554F4]" />
                </div>
              ) : authError ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6">
                  <p className="text-sm font-bold text-red-600 mb-3">{authError}</p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void loadPosContext(false)}
                      className="px-4 py-2 bg-slate-200 text-slate-800 text-xs font-bold rounded-xl hover:bg-slate-300 transition-colors cursor-pointer"
                    >
                      Retry
                    </button>
                    <Link
                      href="/login"
                      className="px-4 py-2 bg-[#0554F4] text-white text-xs font-bold rounded-xl hover:bg-[#041F56] transition-colors flex items-center gap-1.5"
                    >
                      <LogIn className="h-3.5 w-3.5" /> Sign In Again
                    </Link>
                  </div>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center p-6">
                  <ShoppingCart className="h-16 w-16 mb-4 text-blue-200" />
                  <p className="text-lg font-bold text-[#041F56]">No products found.</p>
                  <p className="text-xs text-slate-500 mt-1 mb-4">
                    Adjust your category filter or add products to your catalog.
                  </p>
                  <Link
                    href="/dashboard/products"
                    className="px-4 py-2 bg-[#0554F4] text-white text-xs font-bold rounded-xl hover:bg-[#0441c4]"
                  >
                    Go to Product Catalogue
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
                  {filteredProducts.map((product) => {
                    const qty = getProductStock(product);
                    const itemPrice = getUnitPrice(product);
                    const isOutOfStock = qty <= 0;
                    const lowStockLimit = Number(product.minimumStock || 5);
                    const imgSrc = getProductImageUrl(product);

                    return (
                      <button
                        type="button"
                        key={product.id}
                        onClick={() => addToCart(product)}
                        disabled={isOutOfStock && !isRefundMode}
                        className={`group flex flex-col text-left rounded-2xl border transition-all bg-white overflow-hidden cursor-pointer ${
                          isOutOfStock && !isRefundMode
                            ? 'border-red-100 opacity-60 cursor-not-allowed'
                            : `border-blue-100 hover:shadow-xl active:scale-[0.98] ${
                                isRefundMode ? 'hover:border-red-500' : 'hover:border-[#0554F4]'
                              }`
                        }`}
                      >
                        <div className="aspect-[4/3] w-full bg-slate-50 relative overflow-hidden flex items-center justify-center shrink-0">
                          <img
                            src={imgSrc}
                            alt={product.name}
                            className="object-cover w-full h-full bg-white transition-transform duration-500 group-hover:scale-105"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              const step = target.dataset.fallbackStep || '0';
                              if (step === '0') {
                                target.dataset.fallbackStep = '1';
                                target.src = `/products/${product.name.replace(/\s+/g, '')}.jpg`;
                              } else if (step === '1') {
                                target.dataset.fallbackStep = '2';
                                target.src = `/products/${product.name}.png`;
                              } else if (!target.src.includes('ui-avatars.com')) {
                                target.src = getPlaceholderImage(product.name);
                              }
                            }}
                          />
                          {product.category && (
                            <span className="absolute top-2 left-2 bg-[#041F56]/80 text-white text-[9px] font-bold px-2 py-0.5 rounded-full truncate max-w-[70%]">
                              {product.category}
                            </span>
                          )}
                          {isOutOfStock && !isRefundMode && (
                            <div className="absolute inset-0 bg-white/75 backdrop-blur-[2px] flex items-center justify-center z-10">
                              <span className="bg-red-600 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-xs">
                                Out of Stock
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-3 flex flex-col flex-1 w-full min-w-0">
                          <h3 className="font-bold text-sm text-[#041F56] line-clamp-2 leading-tight mb-1.5 w-full">
                            {product.name}
                          </h3>
                          <div className="flex items-center justify-between gap-1 text-[11px]">
                            <span className="text-slate-400 truncate">{product.sku || 'SKU'}</span>
                            <span
                              className={`font-bold shrink-0 ${
                                qty <= lowStockLimit ? 'text-red-500' : 'text-slate-500'
                              }`}
                            >
                              Stock: {qty}
                            </span>
                          </div>
                          <div className="w-full flex items-center justify-between mt-auto pt-2.5 border-t border-slate-100">
                            <span className="font-extrabold text-sm text-[#041F56] truncate">
                              {currency} {itemPrice.toLocaleString('en-US')}
                            </span>
                            <div
                              className={`h-7 w-7 rounded-full flex items-center justify-center transition-all shrink-0 ${
                                isRefundMode
                                  ? 'bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white'
                                  : 'bg-blue-50 text-[#0554F4] group-hover:bg-[#0554F4] group-hover:text-white'
                              }`}
                            >
                              {isRefundMode ? (
                                <Minus className="h-4 w-4" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Floating Cart Trigger */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#041F56] text-white p-3.5 flex justify-between items-center shadow-2xl z-40 border-t border-blue-800">
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(true)}
              className="flex items-center justify-between w-full gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="bg-[#0554F4] p-2 rounded-xl text-white">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <p className="text-[11px] text-sky-300 font-medium">
                    {totalItemCount} items in cart
                  </p>
                  <p className="text-base font-black">
                    {currency} {cartTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-white/15 px-3 py-2 rounded-xl text-xs font-bold">
                <span>Checkout</span>
                <ChevronUp className="h-4 w-4" />
              </div>
            </button>
          </div>

          {/* RIGHT PANEL: Cart & Checkout */}
          <div
            className={`
              fixed lg:static inset-x-0 bottom-0 z-50 lg:z-20
              w-full lg:w-[400px] xl:w-[440px]
              h-[88dvh] lg:h-full
              bg-white lg:shadow-2xl flex flex-col shrink-0
              transition-transform duration-300 ease-in-out
              ${isMobileCartOpen ? 'translate-y-0' : 'translate-y-full lg:translate-y-0'}
              rounded-t-3xl lg:rounded-none border-t lg:border-t-0 border-blue-100
            `}
          >
            <div className="lg:hidden flex justify-center pt-2.5 pb-1 bg-slate-100 rounded-t-3xl">
              <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
            </div>

            <div
              className={`p-3.5 sm:p-4 text-white flex justify-between items-center shrink-0 ${
                isRefundMode ? 'bg-red-900' : 'bg-[#041F56]'
              }`}
            >
              <h2 className="font-bold text-base flex items-center gap-2">
                <ShoppingCart
                  className={`h-4 w-4 ${isRefundMode ? 'text-red-300' : 'text-[#0EA5E9]'}`}
                />
                {isRefundMode ? 'Refund Order' : 'Current Order'}
              </h2>
              <div className="flex items-center gap-2">
                <span className="bg-white/15 px-3 py-1 rounded-lg text-xs font-bold tracking-wider">
                  {totalItemCount} items
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  className="lg:hidden text-blue-200 hover:text-white p-1 cursor-pointer"
                  aria-label="Close cart"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Linked Customer Selector + Quick Add Customer */}
            <div className="p-3 bg-[#F8FAFC] border-b border-blue-100 space-y-2 shrink-0">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <User className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                  >
                    <option value="">Walk-in Customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddCustomerOpen(true)}
                  title="Add new customer"
                  className="px-3 py-2 bg-[#0554F4] hover:bg-[#0441c4] text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Add
                </button>
              </div>

              {!selectedCustomerId && (
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Name (prints on receipt)"
                  className="w-full px-3 py-1.5 bg-white border border-blue-100 rounded-xl text-xs font-medium text-[#041F56] outline-none focus:ring-1 focus:ring-[#0554F4]"
                />
              )}
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-3 custom-scrollbar bg-[#F4F7FB] space-y-2">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 py-10">
                  <ShoppingCart className="h-12 w-12 mb-3 text-blue-200" />
                  <p className="font-bold text-sm text-[#041F56]">Cart is empty</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Scan a barcode or tap a product to begin
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.cartId}
                    className="bg-white p-3 rounded-2xl border border-blue-100 shadow-xs flex flex-col gap-2 transition-all hover:border-blue-300"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <h4 className="font-bold text-sm text-[#041F56] leading-snug">{item.name}</h4>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartId)}
                        className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-xl transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex justify-between items-center mt-auto border-t border-slate-100 pt-2">
                      <span
                        className={`font-extrabold text-sm ${
                          isRefundMode ? 'text-red-600' : 'text-[#041F56]'
                        }`}
                      >
                        {isRefundMode ? '-' : ''}
                        {currency} {item.subtotal.toLocaleString('en-US')}
                      </span>
                      <div className="flex items-center gap-1.5 bg-[#F4F7FB] rounded-xl p-1 border border-blue-100">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartId, -1)}
                          className="h-7 w-7 flex items-center justify-center bg-white shadow-xs rounded-lg text-[#041F56] hover:bg-blue-50 active:scale-95 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold w-6 text-center text-[#041F56]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartId, 1)}
                          className="h-7 w-7 flex items-center justify-center bg-white shadow-xs rounded-lg text-[#041F56] hover:bg-blue-50 active:scale-95 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Payment & Fulfillment Footer */}
            <div className="p-3 sm:p-4 bg-white border-t border-blue-100 shrink-0 shadow-[0_-4px_20px_rgba(4,31,86,0.04)] z-10 space-y-3">
              {!isRefundMode && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { label: 'Retail Checkout', short: 'Retail', icon: Store },
                      { label: 'Wholesale Dispatch', short: 'Wholesale', icon: Package },
                      { label: 'Delivery', short: 'Delivery', icon: Truck },
                    ] as const
                  ).map(({ label, short, icon: Icon }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setSaleChannel(label)}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        saleChannel === label
                          ? 'border-[#0554F4] bg-blue-50 text-[#0554F4]'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{short}</span>
                    </button>
                  ))}
                </div>
              )}

              {!isRefundMode && (
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Payment Method
                  </p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { key: 'Cash', icon: Banknote },
                        { key: 'M-Pesa', icon: Smartphone },
                        { key: 'Card', icon: CreditCard },
                        { key: 'Credit', icon: FileText },
                        { key: 'Bank', icon: Landmark },
                      ] as const
                    ).map(({ key, icon: Icon }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPaymentMethod(key)}
                        className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border transition-all cursor-pointer ${
                          paymentMethod === key
                            ? 'border-[#0554F4] bg-blue-50 text-[#0554F4]'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-4 w-4 mb-1" />
                        <span className="text-[10px] font-bold">{key}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!isRefundMode && paymentMethod === 'Cash' && (
                <div className="flex gap-2 items-stretch">
                  <div className="flex-1 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400 uppercase">
                      Cash
                    </span>
                    <input
                      type="number"
                      value={amountTendered}
                      onChange={(e) => setAmountTendered(e.target.value)}
                      placeholder="0.00"
                      className="w-full pl-12 pr-3 py-2 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm font-bold text-[#041F56] focus:ring-1 focus:ring-[#0554F4] outline-none"
                    />
                  </div>
                  {cartTotal > 0 && tendered < cartTotal ? (
                    <button
                      type="button"
                      onClick={() => setAmountTendered(cartTotal.toFixed(2))}
                      className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0554F4] border border-blue-200 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                    >
                      Exact
                    </button>
                  ) : (
                    tendered > cartTotal && (
                      <div className="bg-blue-50 border border-blue-200 rounded-xl py-1 px-3 flex flex-col justify-center text-right">
                        <span className="text-[9px] font-bold text-slate-500 uppercase">
                          Change Due
                        </span>
                        <span className="text-sm font-black text-[#0554F4]">
                          {currency} {changeDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )
                  )}
                </div>
              )}

              {!isRefundMode && paymentMethod !== 'Cash' && (
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder={
                    paymentMethod === 'M-Pesa'
                      ? 'M-Pesa Receipt Code (e.g. SLK9X2A1B)'
                      : `${paymentMethod} Reference / Approval # (Optional)`
                  }
                  className="w-full px-3.5 py-2 bg-[#F4F7FB] border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56] focus:bg-white focus:ring-1 focus:ring-[#0554F4] outline-none"
                />
              )}

              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>Taxable Base Net</span>
                  <span>
                    {currency} {taxableBaseNet.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>KRA VAT (16%)</span>
                  <span>
                    {currency} {cartTax.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-black text-[#041F56] pt-2 border-t border-slate-100 mt-1.5">
                  <span>
                    {paymentMethod === 'Credit' && !isRefundMode ? 'Credit Total' : 'Total Paid'}
                  </span>
                  <span className={isRefundMode ? 'text-red-600' : 'text-[#0554F4]'}>
                    {currency} {cartTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={cart.length === 0 || processing || isCashShort}
                className={`w-full py-3.5 text-white text-sm font-bold rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                  isRefundMode
                    ? 'bg-red-600 hover:bg-red-700 shadow-red-600/20'
                    : 'bg-[#0554F4] hover:bg-[#0441c4] shadow-blue-600/25'
                }`}
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {processing
                  ? 'Syncing Order...'
                  : isRefundMode
                  ? 'Process Refund'
                  : paymentMethod === 'Credit'
                  ? 'Post Credit Order'
                  : 'Complete Checkout'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK ADD CUSTOMER MODAL */}
      {isAddCustomerOpen && (
        <div className="fixed inset-0 z-[9998] bg-[#041F56]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4 border border-blue-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-black text-[#041F56]">Add New Customer</h2>
              <button
                type="button"
                onClick={() => setIsAddCustomerOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleQuickAddCustomer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">
                  Full Name / Business Name *
                </label>
                <input
                  required
                  type="text"
                  value={newCustomerForm.name}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })}
                  placeholder="e.g. Jane Wanjiku or Kilimani Mart"
                  className="w-full px-3.5 py-2.5 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Phone Number</label>
                <input
                  type="text"
                  value={newCustomerForm.phone}
                  onChange={(e) =>
                    setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })
                  }
                  placeholder="e.g. 0712 345 678"
                  className="w-full px-3.5 py-2.5 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={newCustomerForm.email}
                  onChange={(e) =>
                    setNewCustomerForm({ ...newCustomerForm, email: e.target.value })
                  }
                  placeholder="customer@example.com"
                  className="w-full px-3.5 py-2.5 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddCustomerOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustomer}
                  className="px-5 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {savingCustomer && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save &amp; Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DYNAMIC TENANT RECEIPT OVERLAY */}
      {receipt && (
        <div className="fixed inset-0 z-[9999] bg-[#041F56]/80 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-transparent print:p-0">
          <div className="bg-slate-100 border border-slate-300 rounded-3xl p-6 shadow-2xl w-full max-w-sm flex flex-col relative print:border-none print:shadow-none print:p-0 print:bg-white print:max-w-none print:w-auto">
            <div className="flex justify-between items-center mb-6 print:hidden">
              <div className="flex bg-slate-200 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPaperSize('80mm')}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    paperSize === '80mm' ? 'bg-[#041F56] text-white' : 'text-slate-600'
                  }`}
                >
                  80mm Roll
                </button>
                <button
                  type="button"
                  onClick={() => setPaperSize('58mm')}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                    paperSize === '58mm' ? 'bg-[#041F56] text-white' : 'text-slate-600'
                  }`}
                >
                  58mm Roll
                </button>
              </div>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="text-slate-400 hover:text-slate-700 bg-white rounded-full p-1.5 shadow-xs border border-slate-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              id="print-receipt-container"
              className="bg-white rounded-sm border border-slate-200 p-4 font-mono text-[11px] leading-tight text-black mx-auto overflow-hidden shadow-inner print:border-none print:shadow-none print:p-0"
              style={{ width: paperSize }}
            >
              <div className="text-center space-y-1 mb-4">
                <h1 className="font-extrabold text-[13px] uppercase tracking-wide">
                  {receipt.businessName}
                </h1>
                <p className="font-bold text-[10px]">{receipt.branchName}</p>
                <p className="font-bold text-[11px] mt-3">{receipt.receiptNumber}</p>
                <p className="font-medium text-[10px]">
                  {receipt.date} {receipt.time} &bull; {receipt.saleChannel}
                </p>
              </div>

              <div className="flex justify-between font-medium text-[10px] border-b border-dashed border-black pb-2 mb-2">
                <div className="flex flex-col">
                  <span>Customer:</span>
                  {receipt.customerPhone && <span>Phone:</span>}
                  <span>Cashier:</span>
                </div>
                <div className="flex flex-col text-right font-bold">
                  <span>{receipt.customerName}</span>
                  {receipt.customerPhone && <span>{receipt.customerPhone}</span>}
                  <span>{receipt.cashierName}</span>
                </div>
              </div>

              {receipt.isRefund && (
                <div className="text-center font-bold text-red-600 mb-2 uppercase tracking-widest text-[12px]">
                  *** REFUND ORDER ***
                </div>
              )}

              <div className="space-y-1.5 mb-3 border-b border-dashed border-black pb-3">
                {receipt.items.map((item, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-start font-medium text-[10px]"
                  >
                    <div className="pr-2">
                      <p>
                        {Math.abs(item.quantity)}x {item.name}
                      </p>
                    </div>
                    <div className="whitespace-nowrap text-right">
                      {item.subtotal < 0 ? '-' : ''}
                      {Math.abs(item.subtotal).toLocaleString('en-US')}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 font-medium text-[10px] border-b border-dashed border-black pb-2 mb-2">
                <div className="flex justify-between">
                  <span>Taxable Base Net:</span>
                  <span>
                    {receipt.currency}{' '}
                    {receipt.taxableBase.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>KRA VAT (16%):</span>
                  <span>
                    {receipt.currency}{' '}
                    {receipt.tax.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex justify-between font-extrabold text-[12px] pb-2 border-b border-dashed border-black mb-2 uppercase">
                <span>TOTAL:</span>
                <span>
                  {receipt.currency}{' '}
                  {receipt.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="space-y-1 font-medium text-[10px] border-b border-dashed border-black pb-3 mb-4">
                <div className="flex justify-between">
                  <span>Tender Type:</span>
                  <span className="uppercase font-bold">{receipt.method}</span>
                </div>
                {receipt.paymentRef && (
                  <div className="flex justify-between">
                    <span>Reference:</span>
                    <span className="font-bold">{receipt.paymentRef}</span>
                  </div>
                )}
                {receipt.method === 'Cash' && !receipt.isRefund && (
                  <>
                    <div className="flex justify-between">
                      <span>Cash Tendered:</span>
                      <span>
                        {receipt.currency}{' '}
                        {(receipt.amountTendered || 0).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Change Returned:</span>
                      <span>
                        {receipt.currency}{' '}
                        {(receipt.change || 0).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="text-center font-medium text-[9px] mt-4 opacity-80 leading-relaxed">
                Thank you for shopping with {receipt.businessName}. Please retain this receipt for
                exchanges or returns per store policy.
              </div>
            </div>

            <div className="flex gap-3 mt-6 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-3 bg-[#041F56] hover:bg-[#0554F4] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="h-4 w-4" /> Print ({paperSize})
              </button>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="flex-1 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}