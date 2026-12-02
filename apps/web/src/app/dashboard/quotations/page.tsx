'use client';

import { useState, useEffect, useCallback, useMemo, JSX } from 'react';
import Link from 'next/link';
import api from '../../../lib/api';
import {
  FileText,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogIn,
  Package,
  ArrowRightCircle,
  Printer,
  Ban,
} from 'lucide-react';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

interface QuoteItemRow {
  id?: string;
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

interface QuoteRow {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  customerName?: string | null;
  customerPin?: string | null;
  status: string;
  subtotal: string | number;
  tax: string | number;
  total: string | number;
  paymentMethod: string;
  notes?: string | null;
  createdAt: string;
  items?: QuoteItemRow[];
}

interface ProductOption {
  id: string;
  name: string;
  sku?: string;
  sellingPrice: string | number;
  wholesalePrice?: string | number;
  stock?: number;
}

interface CustomerOption {
  id: string;
  name?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  email?: string | null;
}

interface DraftLine {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

const getCustomerLabel = (c: CustomerOption): string => {
  if (c.name) return c.name;
  if (c.fullName) return c.fullName;
  const full = `${c.firstName || ''} ${c.lastName || ''}`.trim();
  return full || c.email || c.phone || 'Unnamed Client';
};

export default function QuotationsInvoicesPage(): JSX.Element {
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [currency, setCurrency] = useState('KES');
  const [businessName, setBusinessName] = useState('SokoPoint POS');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'quotation' | 'invoiced' | 'cancelled'>('ALL');
  const [search, setSearch] = useState('');

  // Create Quotation Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customClientName, setCustomClientName] = useState('');
  const [clientPin, setClientPin] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'credit' | 'bank' | 'mpesa' | 'cash' | 'card'>('credit');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [lineQty, setLineQty] = useState('1');
  const [draftItems, setDraftItems] = useState<DraftLine[]>([]);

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
      setError(null);
      setIsUnauthorized(false);

      const [meRes, quotesRes, productsRes, customersRes] = await Promise.all([
        api.get('/auth/me').catch(() => null),
        api.get('/quotations'),
        api.get('/products?status=ACTIVE'),
        api.get('/customers').catch(() => ({ data: { data: [] } })),
      ]);

      const profile = meRes?.data?.data;
      if (profile?.currency) setCurrency(profile.currency);
      if (profile?.businessName) setBusinessName(profile.businessName);

      setQuotes(Array.isArray(quotesRes.data?.data) ? quotesRes.data.data : []);
      setProducts(Array.isArray(productsRes.data?.data) ? productsRes.data.data : []);
      setCustomers(Array.isArray(customersRes.data?.data) ? customersRes.data.data : []);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setIsUnauthorized(true);
        setError('Invalid or expired authentication token. Please sign in again.');
      } else {
        setError(err?.response?.data?.message || 'Failed to load quotations & invoices.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Two-way sync across tabs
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

  const customerMap = useMemo(() => {
    const map = new Map<string, string>();
    customers.forEach((c) => map.set(c.id, getCustomerLabel(c)));
    return map;
  }, [customers]);

  const filteredQuotes = useMemo(() => {
    return quotes.filter((q) => {
      if (statusFilter !== 'ALL' && q.status !== statusFilter) return false;
      const term = search.trim().toLowerCase();
      if (!term) return true;
      const client = (q.customerId ? customerMap.get(q.customerId) : q.customerName) || 'Client';
      return (
        (q.orderNumber || '').toLowerCase().includes(term) ||
        client.toLowerCase().includes(term) ||
        (q.status || '').toLowerCase().includes(term)
      );
    });
  }, [quotes, statusFilter, search, customerMap]);

  const openQuotes = quotes.filter((q) => q.status === 'quotation' || q.status === 'sent');
  const invoicedQuotes = quotes.filter((q) => q.status === 'invoiced' || q.status === 'completed');
  const totalPipelineValue = openQuotes.reduce((sum, q) => sum + Number(q.total || 0), 0);
  const totalInvoicedValue = invoicedQuotes.reduce((sum, q) => sum + Number(q.total || 0), 0);

  const handleAddLine = () => {
    if (!selectedProductId) return;
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return;

    const qty = Math.max(1, parseInt(lineQty, 10) || 1);
    const unitPrice = Number(prod.sellingPrice ?? prod.wholesalePrice ?? 0);

    setDraftItems((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) => (i.productId === prod.id ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [...prev, { productId: prod.id, name: prod.name, unitPrice, quantity: qty }];
    });
    setSelectedProductId('');
    setLineQty('1');
  };

  const draftTotal = draftItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const draftBase = draftTotal / 1.16;
  const draftVat = draftTotal - draftBase;

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) {
      setError('Add at least one product line to create a quotation.');
      return;
    }

    const chosen = customers.find((c) => c.id === selectedCustomerId);
    const resolvedClient = chosen ? getCustomerLabel(chosen) : customClientName.trim() || 'Prospective Client';

    try {
      setSubmitting(true);
      const res = await api.post('/quotations', {
        customerId: selectedCustomerId || null,
        customer: resolvedClient,
        customerPin: clientPin.trim() || null,
        notes: quoteNotes.trim() || null,
        method: paymentMethod,
        items: draftItems.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
      });
      const created = res.data?.data;
      setIsModalOpen(false);
      setDraftItems([]);
      setSelectedCustomerId('');
      setCustomClientName('');
      setClientPin('');
      setQuoteNotes('');
      setFeedback(`${created?.orderNumber || 'Quotation'} created (stock held until converted to invoice).`);
      broadcastSync('ORDER_CREATED', created?.id);
      await loadData(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create quotation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvertToInvoice = async (quote: QuoteRow) => {
    if (!window.confirm(`Convert ${quote.orderNumber} into a confirmed Tax Invoice and deduct inventory stock?`)) {
      return;
    }
    try {
      setConvertingId(quote.id);
      const res = await api.patch(`/quotations/${quote.id}/convert`);
      const newInv = res.data?.data?.orderNumber || 'Invoice';
      setFeedback(`Converted to ${newInv} and deducted stock in Inventory Central.`);
      broadcastSync('ORDER_UPDATED', quote.id);
      await loadData(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to convert quotation.');
    } finally {
      setConvertingId(null);
    }
  };

  const handleCancelQuote = async (quote: QuoteRow) => {
    if (!window.confirm(`Cancel quotation ${quote.orderNumber}?`)) return;
    try {
      setConvertingId(quote.id);
      await api.patch(`/quotations/${quote.id}/status`, { status: 'cancelled' });
      setFeedback(`${quote.orderNumber} marked as cancelled.`);
      broadcastSync('ORDER_UPDATED', quote.id);
      await loadData(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to cancel quotation.');
    } finally {
      setConvertingId(null);
    }
  };

  const handlePrintDocument = (q: QuoteRow) => {
    const client = (q.customerId ? customerMap.get(q.customerId) : q.customerName) || 'Client';
    const isInvoice = q.status === 'invoiced' || q.status === 'completed';
    const win = window.open('', '_blank', 'width=760,height=820');
    if (!win) return;

    const linesHtml = (q.items || [])
      .map(
        (i) => `<tr>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${i.productName} ${i.sku ? `<small style="color:#64748b">(${i.sku})</small>` : ''}</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">${i.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">${currency} ${Number(i.unitPrice).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
          <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">${currency} ${Number(i.subtotal).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</td>
        </tr>`
      )
      .join('');

    win.document.write(`
      <html>
        <head><title>${q.orderNumber}</title></head>
        <body style="font-family:sans-serif;padding:32px;color:#0f172a;">
          <h2 style="margin:0;color:#041F56;">${businessName.toUpperCase()}</h2>
          <p style="margin:4px 0 18px;font-weight:700;color:#0554F4;">${isInvoice ? 'TAX INVOICE' : 'PROFORMA QUOTATION'}</p>
          <p style="margin:4px 0;"><strong>Reference #:</strong> ${q.orderNumber} &bull; <strong>Date:</strong> ${new Date(q.createdAt).toLocaleDateString('en-GB')}</p>
          <p style="margin:4px 0;"><strong>Client:</strong> ${client} ${q.customerPin ? `| KRA PIN: ${q.customerPin}` : ''}</p>
          <p style="margin:4px 0 20px;"><strong>Terms:</strong> ${q.paymentMethod.toUpperCase()} &bull; <strong>Status:</strong> ${q.status.toUpperCase()}</p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead>
              <tr style="background:#f8fafc;text-align:left;">
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;">Description</th>
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;text-align:right;">Qty</th>
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;text-align:right;">Unit Price</th>
                <th style="padding:8px;border-bottom:2px solid #cbd5e1;text-align:right;">Line Total</th>
              </tr>
            </thead>
            <tbody>${linesHtml}</tbody>
          </table>
          <div style="margin-top:20px;text-align:right;font-size:14px;">
            <p style="margin:4px 0;">Net Subtotal: ${currency} ${Number(q.subtotal || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</p>
            <p style="margin:4px 0;">KRA VAT (16%): ${currency} ${Number(q.tax || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</p>
            <h3 style="margin:8px 0;color:#0554F4;">TOTAL: ${currency} ${Number(q.total || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}</h3>
          </div>
          ${q.notes ? `<p style="margin-top:24px;font-size:12px;color:#475569;"><strong>Notes:</strong> ${q.notes}</p>` : ''}
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-5 bg-[#F4F7FB] min-h-[100dvh] font-sans">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white px-6 py-5 rounded-2xl shadow-xs border border-blue-100">
        <div>
          <p className="text-[11px] font-bold text-[#0554F4] uppercase tracking-wider mb-1">
            Sales &amp; Wholesale &rsaquo; Quotations &amp; Proforma Invoices
          </p>
          <div className="flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-[#0554F4]" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#041F56] tracking-tight">
              Quotations &amp; Invoices
            </h1>
          </div>
          <p className="text-slate-500 text-xs mt-1 font-medium">
            Issue proforma quotes to retail and B2B clients, then convert approved quotes into tax invoices with automatic stock deduction.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Quotation
          </button>
          <button
            type="button"
            onClick={() => void loadData(false)}
            className="p-2.5 bg-[#F4F7FB] hover:bg-blue-50 text-[#041F56] border border-blue-100 rounded-xl cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-[#0554F4] ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs font-bold text-red-700 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </span>
          {isUnauthorized && (
            <Link
              href="/login"
              className="px-3.5 py-1.5 bg-[#0554F4] text-white rounded-lg inline-flex items-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In Again
            </Link>
          )}
        </div>
      )}

      {feedback && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-xs font-bold text-[#041F56] flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0554F4]" /> {feedback}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-blue-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">OPEN QUOTES PIPELINE</span>
          <h2 className="text-xl font-black text-[#041F56] font-mono mt-1">
            {currency} {Math.round(totalPipelineValue).toLocaleString()}
          </h2>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-blue-100">
          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">PENDING QUOTATIONS</span>
          <h2 className="text-xl font-black text-amber-600 font-mono mt-1">{openQuotes.length}</h2>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-blue-100">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">CONVERTED INVOICES</span>
          <h2 className="text-xl font-black text-emerald-600 font-mono mt-1">{invoicedQuotes.length}</h2>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-blue-100">
          <span className="text-[10px] font-bold text-[#0554F4] uppercase tracking-wider">INVOICED REVENUE</span>
          <h2 className="text-xl font-black text-[#0554F4] font-mono mt-1">
            {currency} {Math.round(totalInvoicedValue).toLocaleString()}
          </h2>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-xs border border-blue-100 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'quotation', 'invoiced', 'cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                statusFilter === st ? 'bg-[#041F56] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? `All (${quotes.length})` : st}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quote #, invoice #, or client..."
            className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs text-[#041F56] outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
          />
        </div>
      </div>

      {/* Quotations & Invoices Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-blue-100 w-full overflow-x-auto">
        <table className="w-full min-w-[880px] divide-y divide-blue-100 text-left">
          <thead className="bg-[#F8FAFC]">
            <tr>
              <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">REFERENCE #</th>
              <th className="px-5 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">CLIENT</th>
              <th className="px-5 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase text-right">VAT (16%)</th>
              <th className="px-5 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase text-right">TOTAL</th>
              <th className="px-5 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">STATUS</th>
              <th className="px-5 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase">DATE</th>
              <th className="px-6 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs font-medium">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-14 text-center text-slate-400">
                  <Loader2 className="h-7 w-7 animate-spin text-[#0554F4] mx-auto" />
                </td>
              </tr>
            ) : filteredQuotes.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-14 text-center text-slate-400">
                  No quotations or invoices found. Click <strong>+ New Quotation</strong> to issue your first quote.
                </td>
              </tr>
            ) : (
              filteredQuotes.map((q) => {
                const client = (q.customerId ? customerMap.get(q.customerId) : q.customerName) || 'Client';
                const isConvertible = q.status === 'quotation' || q.status === 'sent';
                return (
                  <tr key={q.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-6 py-4 font-mono font-extrabold text-[#0554F4]">{q.orderNumber}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#041F56]">{client}</p>
                      {q.customerPin && (
                        <p className="text-[10px] font-mono text-slate-400">PIN: {q.customerPin}</p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-slate-600">
                      {currency} {Number(q.tax || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-4 text-right font-mono font-black text-[#041F56]">
                      {currency} {Number(q.total || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase ${
                          q.status === 'invoiced' || q.status === 'completed'
                            ? 'bg-blue-50 text-[#0554F4]'
                            : q.status === 'cancelled'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {q.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-slate-500">
                      {new Date(q.createdAt).toLocaleDateString('en-GB')}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handlePrintDocument(q)}
                        className="p-1.5 text-slate-500 hover:text-[#0554F4] hover:bg-blue-50 rounded-lg inline-flex items-center cursor-pointer"
                        title="Print Quote / Invoice"
                      >
                        <Printer className="w-4 h-4" />
                      </button>

                      {isConvertible && (
                        <>
                          <button
                            type="button"
                            disabled={convertingId === q.id}
                            onClick={() => void handleConvertToInvoice(q)}
                            className="px-3 py-1.5 bg-[#0554F4] hover:bg-[#0441c4] text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                          >
                            {convertingId === q.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ArrowRightCircle className="w-3.5 h-3.5" />
                            )}
                            Convert to Invoice
                          </button>
                          <button
                            type="button"
                            disabled={convertingId === q.id}
                            onClick={() => void handleCancelQuote(q)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg inline-flex items-center cursor-pointer"
                            title="Cancel Quotation"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* NEW QUOTATION MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#041F56]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-blue-100 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="flex justify-between items-center px-6 py-4 bg-[#041F56] text-white">
              <div>
                <h2 className="text-base font-extrabold">Create Proforma Quotation</h2>
                <p className="text-[11px] text-blue-200 mt-0.5">
                  Stock is only deducted once the client approves and you convert to an invoice.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-blue-200 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateQuotation} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Select Customer ({customers.length})
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-bold text-[#041F56]"
                  >
                    <option value="">-- Enter Custom Client Below --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {getCustomerLabel(c)} {c.phone ? `(${c.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">Proposed Payment Terms</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-bold text-[#041F56]"
                  >
                    <option value="credit">Net Credit Invoice</option>
                    <option value="bank">Bank Transfer / EFT</option>
                    <option value="mpesa">M-Pesa</option>
                    <option value="cash">Cash on Delivery</option>
                    <option value="card">Card</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {!selectedCustomerId && (
                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1">Client / Company Name</label>
                    <input
                      type="text"
                      value={customClientName}
                      onChange={(e) => setCustomClientName(e.target.value)}
                      placeholder="e.g. Westlands Superstore Ltd"
                      className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56]"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">Client KRA PIN (Optional)</label>
                  <input
                    type="text"
                    value={clientPin}
                    onChange={(e) => setClientPin(e.target.value.toUpperCase())}
                    placeholder="P051234567Z"
                    className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs font-mono uppercase text-[#041F56]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-blue-100 space-y-3">
                <p className="text-xs font-extrabold text-[#041F56] flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#0554F4]" /> Quote Line Items
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="flex-1 px-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-semibold text-[#041F56]"
                  >
                    <option value="">-- Select Product ({products.length}) --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} &bull; {currency} {Number(p.sellingPrice ?? 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={lineQty}
                    onChange={(e) => setLineQty(e.target.value)}
                    className="w-full sm:w-20 px-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="px-4 py-2 bg-[#041F56] hover:bg-[#0554F4] text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>

                {draftItems.length > 0 && (
                  <div className="divide-y divide-slate-100 bg-white rounded-xl border border-blue-100 overflow-hidden mt-2">
                    {draftItems.map((item) => (
                      <div key={item.productId} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-[#041F56] truncate">{item.name}</p>
                          <p className="text-[11px] text-slate-500 font-mono">Qty: {item.quantity}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitPrice}
                            onChange={(e) =>
                              setDraftItems((prev) =>
                                prev.map((i) =>
                                  i.productId === item.productId
                                    ? { ...i, unitPrice: Math.max(0, Number(e.target.value) || 0) }
                                    : i
                                )
                              )
                            }
                            className="w-24 px-2 py-1 bg-[#F4F7FB] border border-blue-100 rounded-lg text-xs font-mono font-bold text-[#0554F4] text-right"
                            title="Editable quoted unit price"
                          />
                          <span className="font-mono font-black text-[#041F56] w-24 text-right">
                            {currency} {(item.unitPrice * item.quantity).toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDraftItems((prev) => prev.filter((i) => i.productId !== item.productId))}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Validity / Terms Note</label>
                <input
                  type="text"
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="e.g. Quote valid for 14 days. Prices include 16% VAT."
                  className="w-full px-3.5 py-2 bg-[#F8FAFC] border border-blue-100 rounded-xl text-xs text-[#041F56]"
                />
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Base Net</span>
                  <span className="font-mono font-semibold">
                    {currency} {draftBase.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>KRA VAT (16%)</span>
                  <span className="font-mono font-semibold">
                    {currency} {draftVat.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-[#041F56] pt-2 border-t border-blue-200 mt-1">
                  <span>Quotation Total</span>
                  <span className="font-mono text-[#0554F4]">
                    {currency} {draftTotal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || draftItems.length === 0}
                  className="px-5 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white rounded-xl text-xs font-bold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Issue Quotation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}