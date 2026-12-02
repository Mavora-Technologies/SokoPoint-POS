'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Package,
  Plus,
  Loader2,
  Search,
  Trash2,
  Edit3,
  X,
  CheckCircle2,
  Image as ImageIcon,
  ImagePlus,
  RefreshCw,
  Archive,
  AlertTriangle,
  Tags,
  Layers,
  Boxes,
} from 'lucide-react';
import api from '../../../lib/api';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

interface Product {
  id: string;
  name: string;
  categoryId?: string | null;
  category?: string;
  costPrice?: number;
  price?: number;
  sellingPrice?: number;
  stock: number;
  minimumStock?: number;
  sku?: string;
  barcode?: string;
  unit?: string;
  imageUrl?: string;
  status?: string;
}

interface CategoryOption {
  id: string;
  name: string;
}

const EMPTY_FORM = {
  name: '',
  categoryId: '',
  newCategory: '',
  costPrice: '',
  sellingPrice: '',
  stock: '',
  minimumStock: '5',
  sku: '',
  barcode: '',
  unit: 'pcs',
  imageUrl: '',
};

export default function ProductsClient() {
  const [isMounted, setIsMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [errorBanner, setErrorBanner] = useState('');
  const [successBanner, setSuccessBanner] = useState('');
  const [modalError, setModalError] = useState('');

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const broadcastCatalogSync = useCallback(() => {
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

  const fetchProducts = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setIsLoading(true);
        setErrorBanner('');
        const res = await api.get(`/products?status=${viewMode}`);
        const data = res.data?.data || [];
        const cats = res.data?.categories || [];
        setProducts(Array.isArray(data) ? data : []);
        if (Array.isArray(cats)) setCategories(cats);
      } catch (err: any) {
        console.error('Failed to load products', err);
        setErrorBanner(
          err?.response?.data?.message || 'Failed to load products from server.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [viewMode]
  );

  useEffect(() => {
    if (isMounted) void fetchProducts(false);
  }, [isMounted, fetchProducts]);

  // Bidirectional sync: refresh stock when POS completes or refunds an order
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg?.type === 'ORDER_CREATED' || msg?.type === 'ORDER_UPDATED') {
        void fetchProducts(true);
      }
    };
    return () => channel.close();
  }, [isMounted, fetchProducts]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setModalError('Image must be 3 MB or smaller.');
      return;
    }
    setModalError('');
    setSelectedFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const openAddModal = () => {
    setFormData(EMPTY_FORM);
    setSelectedFile(null);
    setImagePreview('');
    setModalError('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setSelectedProduct(product);
    setFormData({
      name: product?.name || '',
      categoryId: product?.categoryId || '',
      newCategory: '',
      costPrice: String(product?.costPrice ?? 0),
      sellingPrice: String(product?.sellingPrice ?? product?.price ?? 0),
      stock: String(product?.stock ?? 0),
      minimumStock: String(product?.minimumStock ?? 5),
      sku: product?.sku || '',
      barcode: product?.barcode || '',
      unit: product?.unit || 'pcs',
      imageUrl: product?.imageUrl || '',
    });
    setImagePreview(product?.imageUrl || '');
    setSelectedFile(null);
    setModalError('');
    setIsEditModalOpen(true);
  };

  const buildMultipartPayload = () => {
    const data = new FormData();
    data.append('name', formData.name.trim());
    data.append('sellingPrice', formData.sellingPrice);
    data.append('costPrice', formData.costPrice || '0');
    data.append('stock', formData.stock || '0');
    data.append('minimumStock', formData.minimumStock || '5');
    data.append('unit', formData.unit || 'pcs');
    data.append('status', 'ACTIVE');

    if (formData.newCategory.trim()) {
      data.append('category', formData.newCategory.trim());
    } else if (formData.categoryId) {
      data.append('categoryId', formData.categoryId);
    }

    if (formData.sku.trim()) data.append('sku', formData.sku.trim());
    if (formData.barcode.trim()) data.append('barcode', formData.barcode.trim());

    if (selectedFile) {
      data.append('file', selectedFile);
    } else if (formData.imageUrl.trim()) {
      data.append('imageUrl', formData.imageUrl.trim());
    }
    return data;
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setModalError('');
    try {
      const payload = buildMultipartPayload();
      const res = await api.post('/products', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const created = res.data?.data;
      setIsAddModalOpen(false);
      setFormData(EMPTY_FORM);
      setSelectedFile(null);
      setImagePreview('');
      setSuccessBanner(`"${created?.name || formData.name}" added and synced to POS.`);
      setTimeout(() => setSuccessBanner(''), 4000);

      await fetchProducts(true);
      broadcastCatalogSync();
    } catch (err: any) {
      console.error('Failed to add product', err);
      setModalError(
        err?.response?.data?.message || err?.message || 'Failed to save product. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setIsSubmitting(true);
    setModalError('');
    try {
      const payload = buildMultipartPayload();
      await api.put(`/products/${selectedProduct.id}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setIsEditModalOpen(false);
      setSelectedProduct(null);
      setFormData(EMPTY_FORM);
      setSelectedFile(null);
      setImagePreview('');
      setSuccessBanner(`"${formData.name}" updated and synced.`);
      setTimeout(() => setSuccessBanner(''), 4000);

      await fetchProducts(true);
      broadcastCatalogSync();
    } catch (err: any) {
      console.error('Failed to update product', err);
      setModalError(
        err?.response?.data?.message || err?.message || 'Failed to update product.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete or archive "${product.name}"?`)) return;
    setProcessingId(product.id);
    setErrorBanner('');
    try {
      const res = await api.delete(`/products/${product.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setSuccessBanner(res.data?.message || `"${product.name}" removed.`);
      setTimeout(() => setSuccessBanner(''), 4000);
      broadcastCatalogSync();
    } catch (err: any) {
      setErrorBanner(err?.response?.data?.message || 'Could not delete product.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRestoreProduct = async (product: Product) => {
    setProcessingId(product.id);
    setErrorBanner('');
    try {
      await api.put(`/products/${product.id}`, { status: 'ACTIVE' });
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setSuccessBanner(`"${product.name}" restored to active catalog.`);
      setTimeout(() => setSuccessBanner(''), 4000);
      broadcastCatalogSync();
    } catch (err: any) {
      setErrorBanner(err?.response?.data?.message || 'Failed to restore product.');
    } finally {
      setProcessingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter === 'UNCATEGORIZED' && p.category) return false;
      if (
        categoryFilter !== 'ALL' &&
        categoryFilter !== 'UNCATEGORIZED' &&
        (p.category || '').toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, categoryFilter]);

  const kpis = useMemo(() => {
    const totalSkus = products.length;
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= (p.minimumStock ?? 5)).length;
    const outOfStock = products.filter((p) => p.stock <= 0).length;
    const catalogValue = products.reduce(
      (sum, p) => sum + Number(p.stock || 0) * Number(p.sellingPrice ?? p.price ?? 0),
      0
    );
    return { totalSkus, lowStock, outOfStock, catalogValue };
  }, [products]);

  const getDisplayImage = (item: Product) => {
    if (item.imageUrl && !item.imageUrl.includes('placehold.co')) {
      return item.imageUrl;
    }
    return `/products/${item.name}.png`;
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const target = e.target as HTMLImageElement;
    if (target.src.endsWith('.png')) {
      target.src = target.src.replace('.png', '.jpg');
    } else {
      target.style.display = 'none';
      target.nextElementSibling?.classList.remove('hidden');
      target.nextElementSibling?.classList.add('flex');
    }
  };

  if (!isMounted) {
    return (
      <div className="flex justify-center items-center min-h-[100dvh] w-full bg-[#F4F7FB]">
        <Loader2 className="h-9 w-9 animate-spin text-[#0554F4]" />
      </div>
    );
  }

  const renderProductFormModal = (mode: 'ADD' | 'EDIT') => {
    const isEdit = mode === 'EDIT';
    const onSubmit = isEdit ? handleUpdateProduct : handleAddProduct;
    const onClose = () => (isEdit ? setIsEditModalOpen(false) : setIsAddModalOpen(false));

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#041F56]/60 backdrop-blur-xs p-4 overflow-y-auto">
        <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-blue-100 overflow-hidden my-auto">
          <div className="flex items-center justify-between px-6 py-4 bg-[#041F56] text-white">
            <h3 className="text-base font-extrabold flex items-center gap-2.5">
              {isEdit ? <Edit3 className="h-4 w-4 text-sky-400" /> : <Package className="h-4 w-4 text-sky-400" />}
              {isEdit ? 'Edit Product Details' : 'Add New Product'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="text-blue-200 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={onSubmit} className="p-6 space-y-4 max-h-[80dvh] overflow-y-auto">
            {modalError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Image Upload */}
            <div className="flex items-center gap-4 p-3.5 bg-[#F8FAFC] border border-blue-100 rounded-xl">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="h-14 w-14 object-cover rounded-xl border border-blue-200 bg-white shrink-0"
                />
              ) : (
                <div className="h-14 w-14 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0554F4] shrink-0">
                  <ImageIcon className="h-6 w-6" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <label className="block text-xs font-bold text-[#041F56] mb-1">Product Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                  className="hidden"
                  id={`product-image-${mode}`}
                />
                <label
                  htmlFor={`product-image-${mode}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg text-xs font-bold text-[#0554F4] cursor-pointer transition-colors"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  {imagePreview ? 'Replace Image' : 'Upload Image'}
                </label>
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-bold text-[#041F56] mb-1">Product Name *</label>
              <input
                required
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Jogoo Maize Flour 2kg"
                className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
              />
            </div>

            {/* Category (Live DB Select + Optional New Category) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Category</label>
                <select
                  value={formData.categoryId}
                  onChange={(e) =>
                    setFormData({ ...formData, categoryId: e.target.value, newCategory: '' })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                >
                  <option value="">-- Select Category --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">
                  Or Create New Category
                </label>
                <input
                  type="text"
                  value={formData.newCategory}
                  onChange={(e) =>
                    setFormData({ ...formData, newCategory: e.target.value, categoryId: '' })
                  }
                  placeholder="e.g. Grains & Flour"
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
            </div>

            {/* Cost & Selling Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">
                  Cost Price (KES)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.costPrice}
                  onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">
                  Selling Price (KES) *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.sellingPrice}
                  onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono font-bold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
            </div>

            {/* Stock, Par Min & Unit */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Stock Qty *</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Par Min</label>
                <input
                  type="number"
                  min="0"
                  value={formData.minimumStock}
                  onChange={(e) => setFormData({ ...formData, minimumStock: e.target.value })}
                  placeholder="5"
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Unit</label>
                <input
                  type="text"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="pcs / kg"
                  className="w-full px-3 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
            </div>

            {/* SKU & Barcode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">SKU Code</label>
                <input
                  type="text"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  placeholder="e.g. GRN-001"
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono uppercase text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Barcode</label>
                <input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  placeholder="Scan or type barcode"
                  className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 text-xs font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] disabled:opacity-60 rounded-xl inline-flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="animate-spin h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {isSubmitting ? 'Saving...' : isEdit ? 'Update Product' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full min-h-[100dvh] bg-[#F4F7FB] px-4 sm:px-6 lg:px-8 py-6 space-y-5 font-sans overflow-x-hidden">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-blue-100 px-6 py-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[#0554F4] mb-1">
            Product Catalogue &rsaquo; Products &amp; SKUs
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#041F56] tracking-tight inline-flex items-center gap-2.5">
            <Boxes className="h-6 w-6 text-[#0554F4]" />
            Product Catalogue &amp; SKU Inventory
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Manage retail and wholesale SKUs, categories, cost/selling prices, images, and real-time stock levels.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => void fetchProducts(false)}
            className="p-2.5 bg-[#F4F7FB] hover:bg-blue-50 border border-blue-100 rounded-xl text-[#041F56] cursor-pointer"
            title="Refresh catalog"
          >
            <RefreshCw className={`h-4 w-4 text-[#0554F4] ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs sm:text-sm font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Banners */}
      {successBanner && (
        <div className="bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#0554F4] shrink-0" /> {successBanner}
          </span>
          <button type="button" onClick={() => setSuccessBanner('')} className="cursor-pointer">
            <X className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {errorBanner}
          </span>
          <button type="button" onClick={() => setErrorBanner('')} className="cursor-pointer">
            <X className="h-4 w-4 text-red-400" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {viewMode === 'ACTIVE' ? 'ACTIVE SKUS' : 'ARCHIVED SKUS'}
          </p>
          <p className="text-xl font-black text-[#041F56] mt-1">{kpis.totalSkus}</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">RETAIL STOCK VALUE</p>
          <p className="text-xl font-black text-[#0554F4] font-mono mt-1">
            KES {Math.round(kpis.catalogValue).toLocaleString('en-KE')}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">LOW STOCK ALERTS</p>
          <p className="text-xl font-black text-amber-600 mt-1">{kpis.lowStock}</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">OUT OF STOCK</p>
          <p className="text-xl font-black text-red-600 mt-1">{kpis.outOfStock}</p>
        </div>
      </div>

      {/* Main Catalog Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-blue-100 overflow-hidden flex flex-col w-full">
        {/* Toolbar */}
        <div className="p-4 border-b border-blue-100/70 bg-[#F8FAFC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex bg-slate-200/60 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('ACTIVE')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'ACTIVE'
                    ? 'bg-[#041F56] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#041F56]'
                }`}
              >
                <Package className="h-3.5 w-3.5" /> Active
              </button>
              <button
                type="button"
                onClick={() => setViewMode('ARCHIVED')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'ARCHIVED'
                    ? 'bg-[#041F56] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#041F56]'
                }`}
              >
                <Archive className="h-3.5 w-3.5" /> Archived
              </button>
            </div>

            <div className="relative">
              <Tags className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="pl-8 pr-3 py-2 bg-white border border-blue-100 rounded-xl text-xs font-bold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
                <option value="UNCATEGORIZED">Uncategorized</option>
              </select>
            </div>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, SKU, barcode, category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-blue-100 rounded-xl focus:ring-2 focus:ring-[#0554F4] text-xs sm:text-sm outline-none transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col justify-center items-center h-[38vh] gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-[#0554F4]" />
            <p className="text-xs font-semibold text-slate-500">Loading product catalog...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[38vh] text-slate-500 p-6 text-center">
            <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 border border-blue-100">
              {viewMode === 'ARCHIVED' ? (
                <Archive className="h-8 w-8 text-blue-300" />
              ) : (
                <Layers className="h-8 w-8 text-blue-300" />
              )}
            </div>
            <p className="text-base font-bold text-[#041F56]">
              No {viewMode === 'ARCHIVED' ? 'archived' : 'active'} products found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {viewMode === 'ARCHIVED'
                ? 'Deleted products with sales history will appear here.'
                : 'Click "Add Product" to add your first retail or wholesale SKU.'}
            </p>
          </div>
        ) : (
          <div className="w-full">
            {/* Mobile Cards */}
            <div className="block md:hidden divide-y divide-blue-50">
              {filtered.map((item) => {
                const displayImage = getDisplayImage(item);
                const sellVal = Number(item.sellingPrice ?? item.price ?? 0);
                const isLow = item.stock > 0 && item.stock <= (item.minimumStock ?? 5);
                const isOut = item.stock <= 0;

                return (
                  <div
                    key={item.id}
                    className={`p-4 hover:bg-blue-50/30 transition-colors space-y-3 ${
                      viewMode === 'ARCHIVED' ? 'opacity-75' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={displayImage}
                        alt={item.name}
                        className="h-12 w-12 rounded-xl object-cover ring-1 ring-blue-100 bg-white shrink-0"
                        onError={handleImageError}
                      />
                      <div className="h-12 w-12 rounded-xl bg-blue-50 hidden items-center justify-center text-[#0554F4] shrink-0">
                        <ImageIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-[#041F56] truncate">{item.name}</h4>
                        {item.sku && (
                          <p className="text-[11px] font-mono text-slate-400">SKU: {item.sku}</p>
                        )}
                        <div className="mt-1">
                          {item.category ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-[#0554F4] border border-blue-200/70">
                              {item.category}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">Uncategorized</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2.5 border-t border-slate-100">
                      <div>
                        <span className="text-sm font-black font-mono text-[#041F56]">
                          KES {sellVal.toLocaleString('en-KE')}
                        </span>
                        <span
                          className={`ml-2 text-xs font-bold ${
                            isOut ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-slate-500'
                          }`}
                        >
                          {item.stock} {item.unit || 'pcs'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {viewMode === 'ACTIVE' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-2 text-[#0554F4] hover:bg-blue-50 rounded-lg cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(item)}
                              disabled={processingId === item.id}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer disabled:opacity-50"
                            >
                              {processingId === item.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRestoreProduct(item)}
                            disabled={processingId === item.id}
                            className="px-3 py-1.5 text-xs font-bold text-[#0554F4] bg-blue-50 hover:bg-blue-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Restore
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full divide-y divide-blue-100 text-left">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    <th className="py-3.5 pl-6 pr-3 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Product / SKU
                    </th>
                    <th className="px-3 py-3.5 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-3 py-3.5 text-right text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Cost (KES)
                    </th>
                    <th className="px-3 py-3.5 text-right text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Selling Price
                    </th>
                    <th className="px-3 py-3.5 text-right text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Stock
                    </th>
                    <th className="py-3.5 pl-3 pr-6 text-right text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-sm">
                  {filtered.map((item) => {
                    const displayImage = getDisplayImage(item);
                    const sellVal = Number(item.sellingPrice ?? item.price ?? 0);
                    const costVal = Number(item.costPrice ?? 0);
                    const isLow = item.stock > 0 && item.stock <= (item.minimumStock ?? 5);
                    const isOut = item.stock <= 0;

                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-blue-50/40 transition-colors ${
                          viewMode === 'ARCHIVED' ? 'opacity-70' : ''
                        }`}
                      >
                        <td className="py-3.5 pl-6 pr-3 align-middle">
                          <div className="flex items-center gap-3.5">
                            <img
                              src={displayImage}
                              alt={item.name}
                              className="h-10 w-10 rounded-xl object-cover ring-1 ring-blue-100 bg-white shrink-0"
                              onError={handleImageError}
                            />
                            <div className="h-10 w-10 rounded-xl bg-blue-50 hidden items-center justify-center text-[#0554F4] shrink-0">
                              <ImageIcon className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#041F56] truncate">{item.name}</p>
                              {item.sku && (
                                <p className="text-[11px] font-mono text-slate-400">
                                  SKU: {item.sku}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 align-middle">
                          {item.category ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-[#0554F4] border border-blue-200/70">
                              {item.category}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs italic">Uncategorized</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs text-slate-500 align-middle">
                          KES {costVal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-extrabold text-[#041F56] align-middle">
                          KES {sellVal.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-3.5 text-right align-middle">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${
                              isOut
                                ? 'bg-red-50 text-red-700'
                                : isLow
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {item.stock} {item.unit || 'pcs'}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right align-middle whitespace-nowrap space-x-1">
                          {viewMode === 'ACTIVE' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="p-2 text-[#0554F4] hover:bg-blue-50 rounded-lg transition-colors inline-flex items-center cursor-pointer"
                                title="Edit product"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(item)}
                                disabled={processingId === item.id}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors inline-flex items-center disabled:opacity-50 cursor-pointer"
                                title="Delete or archive product"
                              >
                                {processingId === item.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRestoreProduct(item)}
                              disabled={processingId === item.id}
                              className="px-3 py-1.5 text-xs font-bold text-[#0554F4] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {processingId === item.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5" />
                              )}
                              Restore
                            </button>
                          )}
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

      {isAddModalOpen && renderProductFormModal('ADD')}
      {isEditModalOpen && renderProductFormModal('EDIT')}
    </div>
  );
}