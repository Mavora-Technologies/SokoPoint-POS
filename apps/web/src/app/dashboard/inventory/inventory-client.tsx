'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Package,
  Search,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  X,
  Tag,
  Trash2,
  RefreshCw,
  ArrowLeftRight,
  Boxes,
} from 'lucide-react';
import api from '../../../lib/api';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

interface InventoryItem {
  id: string;
  name: string;
  sku?: string;
  sellingPrice: number;
  stock: number;
  minimumStock: number;
  unit?: string;
  category?: string;
  status?: string;
  imageUrl?: string;
}

export default function InventoryClient() {
  const [isMounted, setIsMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Feedback banners
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Adjustment Modal State
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [newStockVal, setNewStockVal] = useState('');
  const [newMinStockVal, setNewMinStockVal] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const broadcastSync = useCallback(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    try {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage({
        type: 'ORDER_UPDATED',
        tenantId: localStorage.getItem('tenantId') || '',
        timestamp: Date.now(),
      });
      channel.close();
    } catch {
      // Ignore unsupported environments
    }
  }, []);

  const fetchInventory = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      setErrorMsg('');
      const res = await api.get('/products?status=ACTIVE');
      const data = res.data?.data || res.data || [];
      setInventory(
        Array.isArray(data)
          ? data.filter((p: any) => p.status !== 'INACTIVE' && p.status !== 'ARCHIVED')
          : []
      );
    } catch (error: any) {
      console.error('Failed to load inventory', error);
      setErrorMsg(error?.response?.data?.message || 'Failed to load inventory.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isMounted) void fetchInventory(false);
  }, [isMounted, fetchInventory]);

  // Bidirectional sync with POS, Products, Wholesale, and Transfers
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg?.type === 'ORDER_CREATED' || msg?.type === 'ORDER_UPDATED') {
        void fetchInventory(true);
      }
    };
    return () => channel.close();
  }, [isMounted, fetchInventory]);

  const handleUpdateStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    try {
      setIsUpdating(true);
      setErrorMsg('');
      const stockNum = Math.max(0, Number(newStockVal) || 0);
      const minStockNum = Math.max(0, Number(newMinStockVal) || 0);

      await api.put(`/products/${selectedItem.id}`, {
        stock: stockNum,
        minimumStock: minStockNum,
      });

      setInventory((prev) =>
        prev.map((item) =>
          item.id === selectedItem.id
            ? { ...item, stock: stockNum, minimumStock: minStockNum }
            : item
        )
      );

      setSuccessMsg(`Stock for "${selectedItem.name}" updated to ${stockNum} ${selectedItem.unit || 'pcs'}.`);
      setTimeout(() => setSuccessMsg(''), 3500);
      setSelectedItem(null);
      setNewStockVal('');
      setNewMinStockVal('');
      broadcastSync();
    } catch (error: any) {
      console.error('Failed to update stock', error);
      setErrorMsg(error?.response?.data?.message || 'Failed to update stock. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteItem = async (product: InventoryItem) => {
    const confirmed = window.confirm(`Delete or archive "${product.name}"?`);
    if (!confirmed) return;

    setProcessingId(product.id);
    setErrorMsg('');
    try {
      const res = await api.delete(`/products/${product.id}`);
      setInventory((prev) => prev.filter((p) => p.id !== product.id));
      setSuccessMsg(res.data?.message || `"${product.name}" removed from active inventory.`);
      setTimeout(() => setSuccessMsg(''), 3500);
      broadcastSync();
    } catch (error: any) {
      console.error('Delete error:', error);
      setErrorMsg(
        error?.response?.data?.message || 'Could not delete product. Please try again.'
      );
    } finally {
      setProcessingId(null);
    }
  };

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(inventory.map((i) => (i.category || '').trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
    return ['All', ...unique];
  }, [inventory]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventory.filter((item) => {
      const nameMatch = (item?.name || '').toLowerCase().includes(q);
      const skuMatch = (item?.sku || '').toLowerCase().includes(q);
      const itemCat = (item?.category || '').trim();
      const categoryMatch = selectedCategory === 'All' || itemCat === selectedCategory;
      return (nameMatch || skuMatch) && categoryMatch;
    });
  }, [inventory, searchQuery, selectedCategory]);

  const kpis = useMemo(() => {
    const totalSkus = inventory.length;
    const outOfStock = inventory.filter((i) => Number(i.stock || 0) <= 0).length;
    const lowStock = inventory.filter((i) => {
      const s = Number(i.stock || 0);
      const m = Number(i.minimumStock ?? 5);
      return s > 0 && s <= m;
    }).length;
    const healthy = totalSkus - outOfStock - lowStock;
    return { totalSkus, healthy, lowStock, outOfStock };
  }, [inventory]);

  if (!isMounted) {
    return (
      <div className="flex justify-center items-center min-h-[100dvh] w-full bg-[#F4F7FB]">
        <Loader2 className="h-8 w-8 animate-spin text-[#0554F4]" />
      </div>
    );
  }

  return (
    <div className="w-full min-h-[100dvh] bg-[#F4F7FB] px-4 sm:px-6 lg:px-8 py-6 space-y-5 font-sans overflow-x-hidden">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-blue-100 px-6 py-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[#0554F4] uppercase tracking-wider mb-1">
            Inventory &amp; Warehouses &rsaquo; Inventory Central
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#041F56] flex items-center gap-2.5 truncate">
            <Boxes className="h-6 w-6 text-[#0554F4] shrink-0" />
            <span className="truncate">Inventory &amp; Stock Control</span>
          </h1>
          <p className="mt-1 text-xs text-slate-500 font-medium">
            Monitor real-time stock levels, filter by merchandise category, and adjust par thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/dashboard/inventory/transfers"
            className="px-4 py-2 bg-white hover:bg-blue-50 text-[#041F56] border border-blue-100 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#0554F4]" /> Transfers
          </Link>
          <button
            type="button"
            onClick={() => void fetchInventory(false)}
            className="p-2 bg-[#F4F7FB] hover:bg-blue-50 border border-blue-100 rounded-xl text-[#041F56] cursor-pointer"
            title="Refresh stock"
          >
            <RefreshCw className={`h-4 w-4 text-[#0554F4] ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Banners */}
      {successMsg && (
        <div className="bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0554F4] shrink-0" /> {successMsg}
          </span>
          <button type="button" onClick={() => setSuccessMsg('')} className="cursor-pointer">
            <X className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg('')} className="cursor-pointer">
            <X className="h-4 w-4 text-red-400" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TRACKED SKUS</p>
          <p className="text-xl font-black text-[#041F56] font-mono mt-1">{kpis.totalSkus}</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">HEALTHY STOCK</p>
          <p className="text-xl font-black text-emerald-600 font-mono mt-1">{kpis.healthy}</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">LOW STOCK</p>
          <p className="text-xl font-black text-amber-600 font-mono mt-1">{kpis.lowStock}</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-red-600 uppercase tracking-wider">OUT OF STOCK</p>
          <p className="text-xl font-black text-red-600 font-mono mt-1">{kpis.outOfStock}</p>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            type="button"
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#041F56] text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-blue-50 hover:text-[#041F56] border border-blue-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-blue-100 overflow-hidden flex flex-col w-full">
        {/* Search Bar */}
        <div className="p-4 border-b border-blue-100/70 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search inventory by product name or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-blue-100 rounded-xl focus:ring-2 focus:ring-[#0554F4] text-xs sm:text-sm outline-none transition-all placeholder:text-slate-400"
            />
          </div>
          <span className="text-xs font-bold text-slate-400">
            Showing {filtered.length} of {inventory.length} SKUs
          </span>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-[36vh] w-full">
            <Loader2 className="h-8 w-8 animate-spin text-[#0554F4]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[36vh] text-slate-500 p-6 text-center">
            <Package className="h-12 w-12 text-blue-200 mb-3" />
            <p className="text-sm font-bold text-[#041F56]">No inventory items found</p>
            <p className="mt-1 text-xs text-slate-400">
              Try adjusting your search criteria or category filter.
            </p>
          </div>
        ) : (
          <div className="w-full">
            {/* MOBILE VIEW */}
            <div className="block md:hidden divide-y divide-slate-100">
              {filtered.map((item) => {
                const stockCount = typeof item.stock === 'number' ? item.stock : 0;
                const minStock = typeof item.minimumStock === 'number' ? item.minimumStock : 5;
                const isOut = stockCount <= 0;
                const isLow = stockCount > 0 && stockCount <= minStock;

                return (
                  <div key={item.id} className="p-4 hover:bg-blue-50/30 transition-colors space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#041F56] truncate">
                          {item.name || 'Unnamed Product'}
                        </h4>
                        <p className="text-[11px] font-mono text-slate-400">
                          SKU: {item.sku || 'N/A'}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-[#0554F4] border border-blue-200/70 shrink-0">
                        <Tag className="h-2.5 w-2.5" /> {item.category || 'General'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black font-mono text-[#041F56]">
                          {stockCount} {item.unit || 'pcs'}
                        </span>
                        {isOut ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-50 text-red-700">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700">
                            Low Stock
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700">
                            Healthy
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeleteItem(item)}
                          disabled={processingId === item.id}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          {processingId === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedItem(item);
                            setNewStockVal(String(stockCount));
                            setNewMinStockVal(String(minStock));
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-[#0554F4] hover:bg-blue-100 font-bold rounded-lg text-xs cursor-pointer"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full divide-y divide-blue-100 text-left">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    <th className="py-3.5 pl-6 pr-3 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Product Name
                    </th>
                    <th className="px-3 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      SKU
                    </th>
                    <th className="px-3 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-3 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider text-right">
                      In Stock
                    </th>
                    <th className="px-3 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider text-right">
                      Par Min
                    </th>
                    <th className="px-3 py-3.5 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="py-3.5 pl-3 pr-6 text-right text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-xs">
                  {filtered.map((item) => {
                    const stockCount = typeof item.stock === 'number' ? item.stock : 0;
                    const minStock = typeof item.minimumStock === 'number' ? item.minimumStock : 5;
                    const isOut = stockCount <= 0;
                    const isLow = stockCount > 0 && stockCount <= minStock;

                    return (
                      <tr key={item.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3.5 pl-6 pr-3 font-bold text-[#041F56] align-middle">
                          {item.name || 'Unnamed Product'}
                        </td>
                        <td className="px-3 py-3.5 font-mono text-[11px] text-slate-400 align-middle">
                          {item.sku || 'N/A'}
                        </td>
                        <td className="px-3 py-3.5 align-middle">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-[#0554F4] border border-blue-200/70">
                            <Tag className="h-3 w-3" /> {item.category || 'General'}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-black text-[#041F56] align-middle">
                          {stockCount} {item.unit || 'pcs'}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-slate-500 align-middle">
                          {minStock}
                        </td>
                        <td className="px-3 py-3.5 align-middle">
                          {isOut ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-red-50 text-red-700">
                              <AlertTriangle className="h-3 w-3" /> Out of Stock
                            </span>
                          ) : isLow ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-amber-50 text-amber-700">
                              <AlertTriangle className="h-3 w-3" /> Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> Healthy
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right align-middle whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteItem(item)}
                            disabled={processingId === item.id}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors inline-flex items-center disabled:opacity-50 cursor-pointer"
                            title="Delete or archive"
                          >
                            {processingId === item.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItem(item);
                              setNewStockVal(String(stockCount));
                              setNewMinStockVal(String(minStock));
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-[#0554F4] hover:bg-[#0554F4] hover:text-white font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust Stock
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

      {/* Compact Stock Adjustment Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#041F56]/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-blue-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-[#041F56] text-white">
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-sky-400" /> Adjust Stock Level
              </h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateStock} className="p-5 space-y-4">
              <p className="text-xs text-slate-500">
                Updating inventory count for{' '}
                <span className="font-bold text-[#041F56]">{selectedItem.name}</span>
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={newStockVal}
                    onChange={(e) => setNewStockVal(e.target.value)}
                    disabled={isUpdating}
                    className="w-full rounded-xl border border-blue-100 bg-[#F8FAFC] focus:bg-white py-2.5 px-3.5 text-sm font-mono font-bold text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">
                    Par Min Threshold
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newMinStockVal}
                    onChange={(e) => setNewMinStockVal(e.target.value)}
                    disabled={isUpdating}
                    className="w-full rounded-xl border border-blue-100 bg-[#F8FAFC] focus:bg-white py-2.5 px-3.5 text-sm font-mono text-[#041F56] focus:ring-2 focus:ring-[#0554F4] outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  disabled={isUpdating}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl inline-flex items-center gap-1.5 shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isUpdating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}