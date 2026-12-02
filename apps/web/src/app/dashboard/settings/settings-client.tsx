'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Settings,
  Store,
  Printer,
  Bell,
  Save,
  CheckCircle2,
  Loader2,
  Building2,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';
import api from '../../../lib/api';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';

export default function SettingsClient() {
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const [fullProfile, setFullProfile] = useState<Record<string, any>>({});
  const [settings, setSettings] = useState({
    tradingName: '',
    currency: 'KES',
    taxRate: '16',
    receiptFooter: '',
    lowStockAlerts: true,
    wholesaleEnabled: true,
    etimsEnabled: true,
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/settings/business');
      const profile = res.data?.data?.profile || {};
      setFullProfile(profile);
      setSettings({
        tradingName: profile.tradingName || '',
        currency: profile.currency || 'KES',
        taxRate: String(profile.taxRate ?? 16),
        receiptFooter: profile.receiptFooter || '',
        lowStockAlerts: Boolean(profile.lowStockAlerts ?? true),
        wholesaleEnabled: Boolean(profile.wholesaleEnabled ?? true),
        etimsEnabled: Boolean(profile.etimsEnabled ?? true),
      });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load live store preferences.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isMounted) void loadSettings();
  }, [isMounted, loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSaved(false);

      await api.put('/settings/business', {
        ...fullProfile,
        tradingName: settings.tradingName,
        currency: settings.currency,
        taxRate: Number(settings.taxRate),
        receiptFooter: settings.receiptFooter,
        lowStockAlerts: settings.lowStockAlerts,
        wholesaleEnabled: settings.wholesaleEnabled,
        etimsEnabled: settings.etimsEnabled,
      });

      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.postMessage({
          type: 'BUSINESS_UPDATED',
          tenantId: fullProfile.tenantId || localStorage.getItem('tenantId') || '',
          businessName: settings.tradingName,
          logoUrl: fullProfile.logoUrl || '',
          currency: settings.currency,
          timestamp: Date.now(),
        });
        channel.close();
      }

      setSaved(true);
      await loadSettings();
      setTimeout(() => setSaved(false), 3500);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!isMounted) {
    return (
      <div className="flex justify-center items-center min-h-[100dvh] w-full bg-[#F4F7FB]">
        <Loader2 className="h-10 w-10 animate-spin text-[#0554F4]" />
      </div>
    );
  }

  return (
    <div className="w-full min-h-[100dvh] bg-[#F4F7FB] overflow-x-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-6 space-y-5">
        {/* Header Card */}
        <div className="bg-white rounded-2xl border border-blue-100 px-5 sm:px-7 py-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-400 mb-1">
              Organization &amp; Settings &nbsp;&rsaquo;&nbsp;{' '}
              <span className="text-[#041F56]">Store &amp; POS Preferences</span>
            </p>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-[#041F56] flex items-center gap-3">
              <div className="p-2 bg-blue-50 border border-blue-200 rounded-xl text-[#0554F4] shrink-0">
                <Settings className="h-6 w-6" />
              </div>
              <span className="truncate">Store &amp; POS Preferences</span>
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 font-medium">
              Live checkout receipt parameters, default VAT, wholesale toggles, and stock alert controls synced with your Business Entity.
            </p>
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
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-blue-50 text-[#041F56] border border-blue-100 inline-flex items-center gap-1.5 transition-colors"
          >
            <Store className="h-3.5 w-3.5 text-[#0554F4]" /> Branches &amp; Warehouses
          </Link>
          <Link
            href="/dashboard/settings"
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0554F4] text-white shadow-xs inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Store &amp; POS Preferences
          </Link>
        </div>

        {saved && (
          <div className="rounded-2xl bg-blue-50 p-4 border border-blue-200 flex items-center gap-3 w-full">
            <CheckCircle2 className="h-5 w-5 text-[#0554F4] shrink-0" />
            <p className="text-xs sm:text-sm font-bold text-[#041F56]">
              Store &amp; POS preferences synced to database.
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-red-50 p-4 border border-red-200 flex items-center gap-3 w-full">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
            <p className="text-xs sm:text-sm font-bold text-red-700">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-blue-100 p-20 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#0554F4] mx-auto" />
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl shadow-xs border border-blue-100 divide-y divide-blue-50 overflow-hidden w-full"
          >
            {/* Section 1: Store Identity */}
            <div className="p-5 sm:p-6 lg:p-8 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-[#041F56] flex items-center gap-2.5">
                  <Store className="h-5 w-5 text-[#0554F4] shrink-0" /> Store Display Details
                </h3>
                <Link
                  href="/dashboard/settings/business"
                  className="text-xs font-bold text-[#0554F4] hover:underline"
                >
                  Edit Full Legal Entity &amp; Logo &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                    Trading / Store Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={settings.tradingName}
                    onChange={(e) => setSettings({ ...settings, tradingName: e.target.value })}
                    className="w-full rounded-xl border border-blue-100 bg-[#F8FAFC] focus:bg-white py-3 px-4 text-[#041F56] focus:ring-2 focus:ring-[#0554F4] text-sm font-semibold outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                    Base Currency Code
                  </label>
                  <select
                    value={settings.currency}
                    onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                    className="w-full rounded-xl border border-blue-100 bg-[#F8FAFC] focus:bg-white py-3 px-4 text-[#041F56] focus:ring-2 focus:ring-[#0554F4] text-sm font-semibold outline-none transition-all"
                  >
                    <option value="KES">KES - Kenyan Shilling</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="GBP">GBP - British Pound</option>
                    <option value="TZS">TZS - Tanzanian Shilling</option>
                    <option value="UGX">UGX - Ugandan Shilling</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Receipt & Tax */}
            <div className="p-5 sm:p-6 lg:p-8 space-y-5">
              <h3 className="text-base sm:text-lg font-extrabold text-[#041F56] flex items-center gap-2.5">
                <Printer className="h-5 w-5 text-[#0554F4] shrink-0" /> Receipt &amp; Tax Parameters
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                    Default VAT / Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    value={settings.taxRate}
                    onChange={(e) => setSettings({ ...settings, taxRate: e.target.value })}
                    className="w-full rounded-xl border border-blue-100 bg-[#F8FAFC] focus:bg-white py-3 px-4 text-[#041F56] focus:ring-2 focus:ring-[#0554F4] text-sm font-mono font-bold outline-none transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                  Thermal Receipt &amp; Invoice Footer Message
                </label>
                <textarea
                  rows={3}
                  value={settings.receiptFooter}
                  onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
                  className="w-full rounded-xl border border-blue-100 bg-[#F8FAFC] focus:bg-white py-3 px-4 text-[#041F56] focus:ring-2 focus:ring-[#0554F4] text-sm outline-none transition-all resize-none"
                />
              </div>
            </div>

            {/* Section 3: Operational Controls */}
            <div className="p-5 sm:p-6 lg:p-8 space-y-4">
              <h3 className="text-base sm:text-lg font-extrabold text-[#041F56] flex items-center gap-2.5">
                <Bell className="h-5 w-5 text-[#0554F4] shrink-0" /> Alerts &amp; Commerce Modules
              </h3>

              <div className="flex items-center justify-between gap-4 py-2">
                <div className="min-w-0">
                  <span className="text-sm font-bold text-[#041F56] block">
                    Low-Stock Par Warnings
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Trigger dashboard and operational inbox alerts when SKU quantities hit reorder level.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.lowStockAlerts}
                  onChange={(e) =>
                    setSettings({ ...settings, lowStockAlerts: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-slate-300 text-[#0554F4] focus:ring-[#0554F4] shrink-0 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between gap-4 py-2 border-t border-slate-100">
                <div className="min-w-0">
                  <span className="text-sm font-bold text-[#041F56] block">
                    Wholesale &amp; B2B Tier Billing
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Allow cashiers and sales reps to switch between retail shelf prices and bulk wholesale rates.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.wholesaleEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, wholesaleEnabled: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-slate-300 text-[#0554F4] focus:ring-[#0554F4] shrink-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Footer Save Bar */}
            <div className="p-5 sm:p-6 bg-[#F8FAFC] flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center w-full sm:w-auto rounded-xl bg-[#0554F4] hover:bg-[#0441c4] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                {saving ? 'Syncing...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}