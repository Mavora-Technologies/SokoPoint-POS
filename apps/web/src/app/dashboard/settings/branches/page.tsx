'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  MapPin,
  Edit2,
  Power,
  Store,
  AlertTriangle,
  X,
  Check,
  Loader2,
  Phone,
  Mail,
  RefreshCw,
  Building2,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../../../../lib/api';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

interface Branch {
  id: string;
  name: string;
  branchCode?: string;
  location: string;
  phone?: string;
  email?: string;
  isHeadquarters?: boolean;
  isActive: boolean;
  tenantId?: string;
}

const EMPTY_FORM = {
  name: '',
  branchCode: '',
  location: '',
  phone: '',
  email: '',
  isHeadquarters: false,
  isActive: true,
};

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentBranch, setCurrentBranch] = useState<Branch | null>(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const broadcastBranchesSync = () => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.postMessage({
          type: 'BRANCHES_UPDATED',
          tenantId: localStorage.getItem('tenantId') || '',
          timestamp: Date.now(),
        });
        channel.close();
      } catch {
        // Ignore unsupported environments
      }
    }
  };

  const fetchBranches = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/branches');
      const list = res.data?.data ?? res.data ?? [];
      setBranches(Array.isArray(list) ? list : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Error connecting to server');
      setBranches([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBranches();
  }, [fetchBranches]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setCurrentBranch(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
    setError('');
  };

  const handleOpenEdit = (branch: Branch) => {
    setIsEditMode(true);
    setCurrentBranch(branch);
    setFormData({
      name: branch.name || '',
      branchCode: branch.branchCode || '',
      location: branch.location || '',
      phone: branch.phone || '',
      email: branch.email || '',
      isHeadquarters: Boolean(branch.isHeadquarters),
      isActive: Boolean(branch.isActive),
    });
    setIsModalOpen(true);
    setError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isEditMode && currentBranch?.id) {
        await api.put(`/branches/${currentBranch.id}`, formData);
      } else {
        await api.post('/branches', formData);
      }

      setSuccess(`Branch successfully ${isEditMode ? 'updated' : 'created'} and synced.`);
      setIsModalOpen(false);
      await fetchBranches();
      broadcastBranchesSync();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Error saving branch');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (branch: Branch) => {
    const newStatus = !branch.isActive;
    try {
      setTogglingId(branch.id);
      setBranches((prev) =>
        prev.map((b) => (b.id === branch.id ? { ...b, isActive: newStatus } : b))
      );
      await api.put(`/branches/${branch.id}`, { isActive: newStatus });
      await fetchBranches();
      broadcastBranchesSync();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to toggle status');
      await fetchBranches();
    } finally {
      setTogglingId(null);
    }
  };

  const filteredBranches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter(
      (b) =>
        (b.name || '').toLowerCase().includes(q) ||
        (b.branchCode || '').toLowerCase().includes(q) ||
        (b.location || '').toLowerCase().includes(q)
    );
  }, [branches, searchQuery]);

  return (
    <div className="w-full min-h-[100dvh] bg-[#F4F7FB] px-4 sm:px-6 lg:px-8 xl:px-10 py-6 space-y-5 font-sans text-slate-800 overflow-x-hidden">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl px-5 sm:px-7 py-5 shadow-xs border border-blue-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-xs font-bold text-slate-400 mb-1">
            Organization &amp; Settings &nbsp;&rsaquo;&nbsp;{' '}
            <span className="text-[#041F56]">Branches &amp; Warehouses</span>
          </p>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#041F56] tracking-tight">
            Retail &amp; Wholesale Branches &amp; Warehouses
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Configure supermarket outlets, wholesale depots, and central stock hubs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenAdd}
            className="bg-[#0554F4] hover:bg-[#0441c4] text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Retail Branch
          </button>
          <button
            type="button"
            onClick={() => void fetchBranches()}
            className="p-2.5 bg-[#F4F7FB] hover:bg-blue-50 border border-blue-100 rounded-xl text-[#041F56] cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 text-[#0554F4] ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Quick Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/dashboard/settings/business"
          className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-blue-50 text-[#041F56] border border-blue-100 inline-flex items-center gap-1.5 transition-colors"
        >
          <Building2 className="h-3.5 w-3.5 text-[#0554F4]" /> Business &amp; Legal Entity
        </Link>
        <Link
          href="/dashboard/settings/branches"
          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0554F4] text-white shadow-xs inline-flex items-center gap-1.5"
        >
          <Store className="h-3.5 w-3.5" /> Branches &amp; Warehouses
        </Link>
        <Link
          href="/dashboard/settings"
          className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-blue-50 text-[#041F56] border border-blue-100 inline-flex items-center gap-1.5 transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#0554F4]" /> Store &amp; POS Preferences
        </Link>
      </div>

      {success && (
        <div className="bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3 rounded-2xl flex items-center gap-2 text-xs sm:text-sm font-bold">
          <Check className="w-5 h-5 text-[#0554F4]" /> {success}
        </div>
      )}

      {error && !isModalOpen && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl flex items-center gap-2 text-xs sm:text-sm font-bold">
          <AlertTriangle className="w-5 h-5 shrink-0" /> {error}
        </div>
      )}

      {/* Search Bar Card */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-blue-100 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search branch name, code, or address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-[#F4F7FB] focus:bg-white border border-blue-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0554F4] transition-all placeholder:text-slate-400"
          />
        </div>
        <div className="text-xs sm:text-sm font-bold text-slate-500 shrink-0 px-2">
          {filteredBranches.length} Registered Outlet{filteredBranches.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Branch Cards Grid */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center min-h-[300px]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 text-[#0554F4] animate-spin" />
            <p className="text-sm font-bold text-slate-500">Loading branch topology...</p>
          </div>
        </div>
      ) : filteredBranches.length === 0 ? (
        <div className="flex-1 bg-white rounded-3xl border border-blue-100 border-dashed flex flex-col items-center justify-center min-h-[300px] text-center p-6">
          <Store className="w-12 h-12 text-blue-200 mb-4" />
          <h3 className="text-lg font-extrabold text-[#041F56]">No branches found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            You haven&apos;t configured any retail outlets yet, or no branches match your search.
          </p>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="mt-5 text-[#0554F4] font-bold text-sm hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add your first branch
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBranches.map((branch) => (
            <div
              key={branch.id}
              className="bg-white rounded-2xl shadow-xs border border-blue-100 hover:border-[#0554F4] p-6 flex flex-col hover:shadow-md transition-all"
            >
              <div className="flex justify-between items-start gap-2 mb-4">
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-1 bg-blue-50 text-[#041F56] text-[10px] font-black uppercase tracking-wider rounded-md">
                    {branch.isHeadquarters ? 'HQ / Depot' : 'Outlet'}
                  </span>
                  {branch.branchCode && (
                    <span className="px-2.5 py-1 bg-sky-50 text-[#0554F4] font-mono text-[10px] font-bold rounded-md">
                      {branch.branchCode}
                    </span>
                  )}
                </div>

                {branch.isActive ? (
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase tracking-wider rounded-md">
                    Active
                  </span>
                ) : (
                  <span className="px-2.5 py-1 bg-red-50 text-red-600 border border-red-200 text-[10px] font-black uppercase tracking-wider rounded-md">
                    Inactive
                  </span>
                )}
              </div>

              <h3 className="text-lg font-black text-[#041F56] mb-2 truncate" title={branch.name}>
                {branch.name}
              </h3>

              <div className="space-y-1.5 text-slate-600 mb-6">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#0554F4]" />
                  <span className="text-sm font-medium line-clamp-2 leading-tight">
                    {branch.location || 'No physical address provided'}
                  </span>
                </div>
                {branch.phone && (
                  <div className="flex items-center gap-2 text-xs">
                    <Phone className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span>{branch.phone}</span>
                  </div>
                )}
                {branch.email && (
                  <div className="flex items-center gap-2 text-xs">
                    <Mail className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{branch.email}</span>
                  </div>
                )}
              </div>

              <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  disabled={togglingId === branch.id}
                  onClick={() => void handleToggleStatus(branch)}
                  className={`flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                    branch.isActive
                      ? 'text-red-500 hover:text-red-700'
                      : 'text-emerald-600 hover:text-emerald-700'
                  }`}
                >
                  <Power className="w-4 h-4" />
                  {branch.isActive ? 'Deactivate' : 'Activate'}
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenEdit(branch)}
                  className="flex items-center gap-1.5 text-xs font-bold text-[#0554F4] hover:text-[#041F56] transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#041F56]/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-blue-100"
          >
            <div className="p-6 border-b border-blue-100 flex justify-between items-center bg-[#F8FAFC]">
              <div>
                <h3 className="text-lg font-black text-[#041F56]">
                  {isEditMode ? 'Edit Retail Branch' : 'Add New Branch'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage location details and operational status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-[#041F56] p-2 rounded-full hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 text-red-700 text-xs font-bold rounded-xl border border-red-100 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                  Branch Name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-4 py-2.5 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-[#0554F4]"
                  placeholder="e.g. Kilimani Main Supermarket"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1.5">Branch Code</label>
                <input
                  type="text"
                  value={formData.branchCode}
                  onChange={(e) =>
                    setFormData({ ...formData, branchCode: e.target.value.toUpperCase() })
                  }
                  className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-4 py-2.5 rounded-xl text-sm font-mono uppercase outline-none focus:ring-2 focus:ring-[#0554F4]"
                  placeholder="e.g. KLM-01"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                  Physical Address / Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-4 py-2.5 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-[#0554F4]"
                  placeholder="e.g. Wood Garden Road, Kilimani"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1.5">Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-4 py-2.5 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-[#0554F4]"
                    placeholder="+254 700..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1.5">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-4 py-2.5 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-[#0554F4]"
                    placeholder="branch@store.co.ke"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#041F56] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isHeadquarters}
                    onChange={(e) =>
                      setFormData({ ...formData, isHeadquarters: e.target.checked })
                    }
                    className="w-4 h-4 text-[#0554F4] rounded border-slate-300 focus:ring-[#0554F4] cursor-pointer"
                  />
                  Headquarters / Central Depot
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#041F56] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 text-[#0554F4] rounded border-slate-300 focus:ring-[#0554F4] cursor-pointer"
                  />
                  Active &amp; Operational
                </label>
              </div>
            </div>

            <div className="p-4 border-t border-blue-100 flex gap-3 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 px-4 py-2.5 bg-white border border-blue-200 text-[#041F56] font-bold text-sm rounded-xl hover:bg-blue-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white font-bold text-sm rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {actionLoading ? 'Saving...' : 'Save Branch'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}