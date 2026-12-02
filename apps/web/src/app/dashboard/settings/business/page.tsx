'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Building2,
  Mail,
  Globe,
  Image as ImageIcon,
  Store,
  Save,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Trash2,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../../../../lib/api';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

interface BranchNode {
  id: string;
  name: string;
  branchCode?: string;
  location?: string;
  etimsBhfId?: string;
  isHeadquarters?: boolean;
  isActive: boolean;
}

const BUSINESS_TYPES = [
  'Supermarket & Retail',
  'Wholesale & Cash-and-Carry Depot',
  'Mini-Mart & Convenience Store',
  'Hardware & Building Supplies',
  'Electronics & Appliances',
  'Agrovet & General Trade',
];

const CURRENCY_OPTIONS = [
  { code: 'KES', label: 'KES - Kenyan Shilling (KES)' },
  { code: 'USD', label: 'USD - US Dollar ($)' },
  { code: 'EUR', label: 'EUR - Euro (€)' },
  { code: 'GBP', label: 'GBP - British Pound (£)' },
  { code: 'TZS', label: 'TZS - Tanzanian Shilling (TZS)' },
  { code: 'UGX', label: 'UGX - Ugandan Shilling (UGX)' },
];

const TIMEZONE_OPTIONS = [
  { value: 'Africa/Nairobi', label: 'Africa/Nairobi (EAT - UTC+3)' },
  { value: 'Africa/Kampala', label: 'Africa/Kampala (EAT - UTC+3)' },
  { value: 'Africa/Dar_es_Salaam', label: 'Africa/Dar_es_Salaam (EAT - UTC+3)' },
  { value: 'Africa/Johannesburg', label: 'Africa/Johannesburg (SAST - UTC+2)' },
  { value: 'Africa/Lagos', label: 'Africa/Lagos (WAT - UTC+1)' },
  { value: 'Africa/Cairo', label: 'Africa/Cairo (EET - UTC+2)' },
  { value: 'UTC', label: 'UTC (Universal Coordinated Time)' },
];

export default function BusinessEntityProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [removingLogo, setRemovingLogo] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [tenantId, setTenantId] = useState('');
  const [planStatus, setPlanStatus] = useState({ plan: '', status: '' });
  const [branches, setBranches] = useState<BranchNode[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    tradingName: '',
    legalName: '',
    registrationNumber: '',
    businessType: 'Supermarket & Retail',
    webSlug: '',
    kraPin: '',
    etimsEnabled: true,
    logoUrl: '',
    corporateEmail: '',
    phoneContact: '',
    hqAddress: '',
    currency: 'KES',
    timezone: 'Africa/Nairobi',
    taxRate: '16',
    receiptFooter: '',
    lowStockAlerts: true,
    wholesaleEnabled: true,
  });

  const broadcastBusinessSync = useCallback(
    (updatedName: string, updatedLogo: string, updatedCurrency: string, activeTenantId?: string) => {
      if (typeof window === 'undefined') return;

      // Sync cached user object so POS, Header, and Sidebar stay consistent across reloads
      try {
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem(
          'user',
          JSON.stringify({
            ...storedUser,
            businessName: updatedName,
            logoUrl: updatedLogo,
            currency: updatedCurrency,
          })
        );
      } catch {
        // Ignore storage errors
      }

      if ('BroadcastChannel' in window) {
        try {
          const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
          channel.postMessage({
            type: 'BUSINESS_UPDATED',
            tenantId: activeTenantId || tenantId || localStorage.getItem('tenantId') || '',
            businessName: updatedName,
            logoUrl: updatedLogo,
            currency: updatedCurrency,
            timestamp: Date.now(),
          });
          channel.close();
        } catch {
          // Ignore unsupported environments
        }
      }
    },
    [tenantId]
  );

  const loadProfile = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError('');
      const res = await api.get('/settings/business');
      const d = res.data?.data || {};
      if (d.profile) {
        const p = d.profile;
        if (p.tenantId) {
          setTenantId(String(p.tenantId));
          localStorage.setItem('tenantId', String(p.tenantId));
        }
        setForm({
          tradingName: p.tradingName || '',
          legalName: p.legalName || '',
          registrationNumber: p.registrationNumber || '',
          businessType: p.businessType || 'Supermarket & Retail',
          webSlug: p.webSlug || '',
          kraPin: p.kraPin || '',
          etimsEnabled: Boolean(p.etimsEnabled ?? true),
          logoUrl: p.logoUrl || '',
          corporateEmail: p.corporateEmail || '',
          phoneContact: p.phoneContact || '',
          hqAddress: p.hqAddress || '',
          currency: p.currency || 'KES',
          timezone: p.timezone || 'Africa/Nairobi',
          taxRate: String(p.taxRate ?? 16),
          receiptFooter: p.receiptFooter || '',
          lowStockAlerts: Boolean(p.lowStockAlerts ?? true),
          wholesaleEnabled: Boolean(p.wholesaleEnabled ?? true),
        });
      }
      if (d.subscription) {
        setPlanStatus({
          plan: d.subscription.plan || 'STARTER',
          status: d.subscription.status || 'ACTIVE',
        });
      }
      setBranches(Array.isArray(d.branches) ? d.branches : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || 'Failed to load business entity profile.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile(false);
  }, [loadProfile]);

  // Listen for live two-way updates from Branches page or other tabs
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg?.type === 'BRANCHES_UPDATED' || msg?.type === 'BUSINESS_UPDATED') {
        void loadProfile(true);
      }
    };
    return () => channel.close();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const res = await api.put('/settings/business', {
        ...form,
        taxRate: Number(form.taxRate),
      });

      const savedProfile = res.data?.data?.profile;
      const syncedName = savedProfile?.tradingName || form.tradingName;
      const syncedLogo = savedProfile?.logoUrl ?? form.logoUrl;
      const syncedCurrency = savedProfile?.currency || form.currency;

      broadcastBusinessSync(syncedName, syncedLogo, syncedCurrency, savedProfile?.tenantId);
      setSuccess('Business & Legal Entity profile saved and synchronized across your workspace.');
      await loadProfile(true);
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save business profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError('Logo image must be 2 MB or smaller.');
      return;
    }

    try {
      setUploadingLogo(true);
      setError('');
      setSuccess('');

      const formData = new FormData();
      formData.append('logo', file);

      const res = await api.post('/settings/business/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const uploadedUrl = res.data?.data?.logoUrl || '';
      setForm((prev) => ({ ...prev, logoUrl: uploadedUrl }));
      broadcastBusinessSync(form.tradingName, uploadedUrl, form.currency);
      setSuccess('Corporate logo uploaded and synced to your POS & sidebar.');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    try {
      setRemovingLogo(true);
      setError('');
      await api.delete('/settings/business/logo');
      setForm((prev) => ({ ...prev, logoUrl: '' }));
      broadcastBusinessSync(form.tradingName, '', form.currency);
      setSuccess('Corporate logo removed.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to remove logo.');
    } finally {
      setRemovingLogo(false);
    }
  };

  return (
    <div className="w-full min-h-[100dvh] bg-[#F4F7FB] px-4 sm:px-6 lg:px-8 xl:px-10 py-6 space-y-5 font-sans overflow-x-hidden">
      {/* Edge-to-Edge Top Header Card */}
      <div className="bg-white rounded-2xl border border-blue-100 px-5 sm:px-7 py-5 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-400 mb-1">
            Organization &amp; Settings &nbsp;&rsaquo;&nbsp;{' '}
            <span className="text-[#041F56]">Business &amp; Legal Entity</span>
          </p>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#041F56] tracking-tight">
            Business Profile &amp; Entity Identity
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            Configure legal trading identity, KRA eTIMS fiscal PIN compliance, regional billing
            currency, and retail/wholesale brand assets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {planStatus.plan && (
            <span className="px-3 py-1 rounded-full bg-blue-50 text-[#0554F4] border border-blue-200 text-[11px] font-extrabold uppercase tracking-wide">
              Plan: {planStatus.plan}
            </span>
          )}
          {planStatus.status && (
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide border ${
                planStatus.status === 'ACTIVE'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              {planStatus.status}
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadProfile(true)}
            className="p-2 rounded-xl bg-[#F4F7FB] hover:bg-blue-50 text-[#041F56] border border-blue-100 transition-colors cursor-pointer"
            title="Refresh from database"
          >
            <RefreshCw className={`h-4 w-4 text-[#0554F4] ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Organization & Settings Quick Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/dashboard/settings/business"
          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0554F4] text-white shadow-xs inline-flex items-center gap-1.5"
        >
          <Building2 className="h-3.5 w-3.5" /> Business &amp; Legal Entity
        </Link>
        <Link
          href="/dashboard/settings/branches"
          className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-blue-50 text-[#041F56] border border-blue-100 inline-flex items-center gap-1.5 transition-colors"
        >
          <Store className="h-3.5 w-3.5 text-[#0554F4]" /> Branches &amp; Warehouses
        </Link>
        <Link
          href="/dashboard/settings"
          className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-blue-50 text-[#041F56] border border-blue-100 inline-flex items-center gap-1.5 transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#0554F4]" /> Store &amp; POS Preferences
        </Link>
      </div>

      {success && (
        <div className="bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-[#0554F4] shrink-0" /> {success}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-blue-100 p-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#0554F4] mx-auto" />
          <p className="text-xs font-semibold text-slate-500 mt-3">
            Loading tenant corporate entity...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSave} className="w-full space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* LEFT 8 COLUMNS: Trading, Contact & Fiscal Settings */}
            <div className="xl:col-span-8 space-y-5">
              {/* Card 1: Trading & Legal Entity Details */}
              <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 lg:p-7 shadow-xs space-y-5">
                <h2 className="text-sm sm:text-base font-extrabold text-[#041F56] inline-flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#0554F4]" /> Trading &amp; Legal Entity Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Trading Name (Displays on POS &amp; Receipts) *
                    </label>
                    <input
                      required
                      type="text"
                      value={form.tradingName}
                      onChange={(e) => setForm({ ...form, tradingName: e.target.value })}
                      placeholder="e.g. Kilimani Fresh Mart"
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-semibold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Registered Legal Corporate Name
                    </label>
                    <input
                      type="text"
                      value={form.legalName}
                      onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                      placeholder="e.g. Kilimani Retail & Wholesale Ltd"
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-semibold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Business Web Slug / URL Identifier
                    </label>
                    <div className="flex rounded-xl border border-blue-100 overflow-hidden bg-[#F4F7FB] focus-within:ring-2 focus-within:ring-[#0554F4]">
                      <span className="px-3 py-2.5 text-xs font-mono text-slate-500 border-r border-blue-100 shrink-0">
                        sokopoint.app/
                      </span>
                      <input
                        type="text"
                        value={form.webSlug}
                        onChange={(e) => setForm({ ...form, webSlug: e.target.value })}
                        placeholder="your-store-slug"
                        className="w-full px-3 py-2.5 bg-white text-xs sm:text-sm font-mono text-[#041F56] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      KRA Tax PIN (TIMS / eTIMS Compliance)
                    </label>
                    <input
                      type="text"
                      value={form.kraPin}
                      onChange={(e) => setForm({ ...form, kraPin: e.target.value.toUpperCase() })}
                      placeholder="P051234567Z"
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono font-bold text-[#041F56] uppercase outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Used for electronic fiscal tax invoices (bhfId / VSCU) and statutory VAT exports.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Commerce Segment / Industry
                    </label>
                    <select
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-semibold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    >
                      {BUSINESS_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Business Registration / CR12 No.
                    </label>
                    <input
                      type="text"
                      value={form.registrationNumber}
                      onChange={(e) =>
                        setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })
                      }
                      placeholder="e.g. PVT-2026-004819"
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono text-[#041F56] uppercase outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Official Communications & Contact */}
              <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 lg:p-7 shadow-xs space-y-5">
                <h2 className="text-sm sm:text-base font-extrabold text-[#041F56] inline-flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#0554F4]" /> Official Communications &amp; Contact
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Primary Corporate Email
                    </label>
                    <input
                      type="email"
                      value={form.corporateEmail}
                      onChange={(e) => setForm({ ...form, corporateEmail: e.target.value })}
                      placeholder="accounts@yourstore.co.ke"
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Headquarters Phone Contact
                    </label>
                    <input
                      type="text"
                      value={form.phoneContact}
                      onChange={(e) => setForm({ ...form, phoneContact: e.target.value })}
                      placeholder="+254 700 000 000"
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Headquarters Street / Physical Address
                    </label>
                    <input
                      type="text"
                      value={form.hqAddress}
                      onChange={(e) => setForm({ ...form, hqAddress: e.target.value })}
                      placeholder="e.g. Wood Avenue, Kilimani, Nairobi, Kenya"
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: Fiscal Currency, Regional & Retail/Wholesale Operations */}
              <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 lg:p-7 shadow-xs space-y-5">
                <h2 className="text-sm sm:text-base font-extrabold text-[#041F56] inline-flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#0554F4]" /> Fiscal Currency, Tax &amp; Regional
                  Settings
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Base Ledger Currency *
                    </label>
                    <select
                      value={form.currency}
                      onChange={(e) => setForm({ ...form, currency: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-semibold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Operating Timezone *
                    </label>
                    <select
                      value={form.timezone}
                      onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-semibold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    >
                      {TIMEZONE_OPTIONS.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                      Standard VAT Rate (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      step="0.5"
                      value={form.taxRate}
                      onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm font-mono font-bold text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                    POS Receipt &amp; Wholesale Invoice Footer
                  </label>
                  <textarea
                    rows={2}
                    value={form.receiptFooter}
                    onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
                    placeholder="Message printed at the bottom of 80mm/58mm receipts and B2B tax invoices..."
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-sm text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4] resize-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-3 border-t border-slate-100">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#041F56] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.etimsEnabled}
                      onChange={(e) => setForm({ ...form, etimsEnabled: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-[#0554F4] focus:ring-[#0554F4]"
                    />
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0554F4]" />
                    KRA eTIMS Fiscalization Ready
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#041F56] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.wholesaleEnabled}
                      onChange={(e) => setForm({ ...form, wholesaleEnabled: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-[#0554F4] focus:ring-[#0554F4]"
                    />
                    Enable Wholesale / B2B Tier Pricing
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#041F56] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.lowStockAlerts}
                      onChange={(e) => setForm({ ...form, lowStockAlerts: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-[#0554F4] focus:ring-[#0554F4]"
                    />
                    Enable Low-Stock Par Alerts
                  </label>
                </div>
              </div>

              {/* Save Action Bar */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto px-7 py-3.5 bg-[#0554F4] hover:bg-[#0441c4] text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/20 inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-all active:scale-[0.98] cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {saving ? 'Saving & Syncing...' : 'Save Corporate Entity'}
                </button>
              </div>
            </div>

            {/* RIGHT 4 COLUMNS: Corporate Brand Asset (Upload Logo) + Active Branch Nodes */}
            <div className="xl:col-span-4 space-y-5">
              {/* Corporate Brand Asset with Direct Logo Upload */}
              <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xs space-y-4">
                <h2 className="text-sm sm:text-base font-extrabold text-[#041F56]">
                  Corporate Brand Asset
                </h2>

                <div className="rounded-2xl border-2 border-dashed border-blue-100 bg-[#F8FAFC] p-6 flex flex-col items-center justify-center min-h-[175px] text-center space-y-3">
                  {uploadingLogo ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="h-7 w-7 animate-spin text-[#0554F4]" />
                      <p className="text-xs font-bold text-[#041F56]">Uploading brand logo...</p>
                    </div>
                  ) : form.logoUrl ? (
                    <>
                      <div className="p-2 bg-white rounded-2xl border border-blue-100 shadow-xs">
                        <img
                          src={form.logoUrl}
                          alt={form.tradingName || 'Business Logo'}
                          className="max-h-24 max-w-[180px] object-contain"
                        />
                      </div>
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs font-bold text-[#0554F4] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" /> Replace Logo
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          disabled={removingLogo}
                          onClick={() => void handleRemoveLogo()}
                          className="text-xs font-bold text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {removingLogo ? 'Removing...' : 'Remove Logo'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center border border-blue-100">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#041F56]">
                          Upload your store or company logo
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          PNG, JPG, WEBP, or SVG up to 2 MB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 rounded-xl bg-[#0554F4] hover:bg-[#0441c4] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" /> Upload Logo
                      </button>
                    </>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                    Hosted Logo URL
                  </label>
                  <input
                    type="text"
                    value={form.logoUrl}
                    onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                    placeholder="https://res.cloudinary.com/..."
                    className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-blue-100 rounded-xl text-xs font-mono text-[#041F56] outline-none focus:ring-2 focus:ring-[#0554F4]"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Upload a file above or paste a hosted image link, then click Save Corporate Entity.
                  </p>
                </div>
              </div>

              {/* Active Branch & Warehouse Nodes (Live from DB) */}
              <div className="bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex justify-between items-center gap-2">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#041F56] inline-flex items-center gap-2">
                    <Store className="h-4 w-4 text-[#0554F4]" /> Active Branch Nodes
                  </h2>
                  <Link
                    href="/dashboard/settings/branches"
                    className="text-xs font-bold text-[#0554F4] hover:underline inline-flex items-center gap-1"
                  >
                    Manage <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                {branches.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-blue-100 bg-[#F8FAFC] p-5 text-center space-y-2">
                    <p className="text-xs font-semibold text-slate-500">
                      No retail branches or warehouses configured yet.
                    </p>
                    <Link
                      href="/dashboard/settings/branches"
                      className="text-xs font-bold text-[#0554F4] hover:underline inline-block"
                    >
                      + Add your first branch
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {branches.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl border border-blue-100/80 bg-[#F8FAFC] hover:bg-blue-50/40 px-3.5 py-3 flex justify-between items-center gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#041F56] truncate">
                            {b.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                            {b.branchCode || (b.isHeadquarters ? 'HQ' : 'OUTLET')} &bull;{' '}
                            {b.isHeadquarters
                              ? 'Central Hub / Depot'
                              : `eTIMS BHF: ${b.etimsBhfId || '00'}`}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase shrink-0 ${
                            b.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {b.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}