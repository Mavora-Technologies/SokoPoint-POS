'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from './Sidebar';
import api from '../../lib/api';
import {
  Menu,
  Bell,
  ShoppingBag,
  Store,
  ChevronDown,
  UserCog,
  KeyRound,
  HelpCircle,
  LogOut,
  X,
  Building2,
  Lock,
  Check,
  ExternalLink,
  Truck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

const SYNC_CHANNEL_NAME = 'sokopoint-pos-sync';
const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://soko-point-pos.vercel.app/api/v1';
const API_HOST = RAW_API_URL.replace(/^https?:\/\//i, '').split('/')[0];

if (typeof window !== 'undefined' && !(window as any).__sokoFetchIntercepted) {
  const originalFetch = window.fetch;
  window.fetch = async (...args) => {
    let [resource, config] = args;
    const urlString =
      typeof resource === 'string'
        ? resource
        : resource instanceof Request
        ? resource.url
        : '';

    if (urlString.includes('/api/') || (API_HOST && urlString.includes(API_HOST))) {
      const token = localStorage.getItem('token');
      const tenantId = localStorage.getItem('tenantId');

      config = config || {};
      const newHeaders = new Headers(config.headers || {});

      if (token && token !== 'null' && token !== 'undefined' && !newHeaders.has('Authorization')) {
        newHeaders.set('Authorization', `Bearer ${token}`);
      }
      if (tenantId && tenantId !== 'null' && tenantId !== 'undefined' && !newHeaders.has('x-tenant-id')) {
        newHeaders.set('x-tenant-id', tenantId);
      }
      config.headers = newHeaders;
    }
    return originalFetch(resource, config);
  };
  (window as any).__sokoFetchIntercepted = true;
}

interface SokoProfile {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  name?: string;
  role?: string;
  branchId?: string | null;
  branchName?: string;
  tenantId?: string;
  businessName?: string;
  logoUrl?: string;
}

interface BranchOption {
  id: string;
  name: string;
  branchCode?: string;
  location?: string;
  isHeadquarters?: boolean;
  isActive?: boolean;
}

interface OperationalAlert {
  id: string;
  title: string;
  message: string;
  severity: 'HIGH' | 'MEDIUM' | 'INFO';
  createdAt: string;
  href?: string;
  isRead?: boolean;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [alertsMenuOpen, setAlertsMenuOpen] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const branchMenuRef = useRef<HTMLDivElement>(null);
  const alertsMenuRef = useRef<HTMLDivElement>(null);

  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<SokoProfile | null>(null);
  const [userInitials, setUserInitials] = useState<string>('--');

  // Dynamic Branches & Active Location
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>('');
  const [activeBranchName, setActiveBranchName] = useState<string>('');

  // Dynamic Operational Alerts
  const [alerts, setAlerts] = useState<OperationalAlert[]>([]);
  const [readAlertIds, setReadAlertIds] = useState<string[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  // Terminal Lock Screen
  const [isLocked, setIsLocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  // Profile & Password Modals
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  const [pwdData, setPwdData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [nameData, setNameData] = useState({ firstName: '', lastName: '' });

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('tenantId');
    localStorage.removeItem('activeBranchId');
    localStorage.removeItem('activeBranchName');
    sessionStorage.removeItem('soko_terminal_locked');
    document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    router.replace('/login');
  }, [router]);

  // Close all dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
      if (branchMenuRef.current && !branchMenuRef.current.contains(target)) {
        setBranchMenuOpen(false);
      }
      if (alertsMenuRef.current && !alertsMenuRef.current.contains(target)) {
        setAlertsMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdowns on route navigation
  useEffect(() => {
    setUserMenuOpen(false);
    setBranchMenuOpen(false);
    setAlertsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = isSidebarOpen || isLocked ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isSidebarOpen, isLocked]);

  // Restore terminal lock state if locked in current browser session
  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('soko_terminal_locked') === 'true') {
      setIsLocked(true);
    }
  }, []);

  // Fetch live tenant branches
  const loadBranches = useCallback(async (fallbackBranchId?: string | null, fallbackBranchName?: string) => {
    try {
      const res = await api.get('/branches');
      const list: BranchOption[] = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      const activeOnly = list.filter((b) => b.isActive !== false);
      setBranches(activeOnly);

      const savedId = localStorage.getItem('activeBranchId') || fallbackBranchId || '';
      const matched = activeOnly.find((b) => b.id === savedId) || activeOnly[0];
      if (matched) {
        setActiveBranchId(matched.id);
        setActiveBranchName(matched.name);
        localStorage.setItem('activeBranchId', matched.id);
        localStorage.setItem('activeBranchName', matched.name);
      } else if (fallbackBranchName) {
        setActiveBranchName(fallbackBranchName);
      }
    } catch {
      if (fallbackBranchName) setActiveBranchName(fallbackBranchName);
    }
  }, []);

  // Fetch live tenant operational alerts (real DB notifications + live low-stock inventory check)
  const loadOperationalAlerts = useCallback(async (tenantKey: string) => {
    try {
      setLoadingAlerts(true);
      const storageKey = `soko_read_alerts_${tenantKey}`;
      try {
        const storedRead = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (Array.isArray(storedRead)) setReadAlertIds(storedRead);
      } catch {
        setReadAlertIds([]);
      }

      const [notifRes, prodRes] = await Promise.all([
        api.get('/notifications').catch(() => null),
        api.get('/products?status=ACTIVE').catch(() => null),
      ]);

      const collected: OperationalAlert[] = [];

      const rawNotifs = Array.isArray(notifRes?.data?.data)
        ? notifRes.data.data
        : Array.isArray(notifRes?.data)
        ? notifRes.data
        : [];

      for (const n of rawNotifs.slice(0, 12)) {
        collected.push({
          id: String(n.id || `notif-${n.createdAt}`),
          title: String(n.title || n.subject || 'Operational Alert'),
          message: String(n.message || n.description || ''),
          severity: String(n.severity || n.priority || 'INFO').toUpperCase() === 'HIGH' ? 'HIGH' : 'MEDIUM',
          createdAt: n.createdAt || new Date().toISOString(),
          href: '/dashboard/notifications',
          isRead: Boolean(n.isRead || n.read),
        });
      }

      // Live low-stock & out-of-stock alerts derived from actual tenant products
      const rawProducts = Array.isArray(prodRes?.data?.data) ? prodRes.data.data : [];
      for (const p of rawProducts) {
        const qty = Number(p.stock ?? p.reorderLevel ?? 0);
        const min = Number(p.minimumStock ?? 5);
        if (qty <= 0) {
          collected.push({
            id: `oos-${p.id}`,
            title: `Out of Stock: ${p.name}`,
            message: `${p.sku ? `SKU ${p.sku} — ` : ''}0 units remaining. Replenishment required.`,
            severity: 'HIGH',
            createdAt: p.updatedAt || new Date().toISOString(),
            href: '/dashboard/inventory',
          });
        } else if (qty <= min) {
          collected.push({
            id: `low-${p.id}`,
            title: `Low Stock Alert: ${p.name}`,
            message: `Only ${qty} units remaining (Par Min: ${min}).`,
            severity: 'MEDIUM',
            createdAt: p.updatedAt || new Date().toISOString(),
            href: '/dashboard/inventory',
          });
        }
        if (collected.length >= 20) break;
      }

      setAlerts(collected);
    } finally {
      setLoadingAlerts(false);
    }
  }, []);

  // Verify session & hydrate tenant context
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          handleLogout();
          return;
        }

        document.cookie = `token=${token}; path=/; max-age=604800; SameSite=Lax; ${
          window.location.protocol === 'https:' ? 'Secure' : ''
        }`;

        const cachedUserStr = localStorage.getItem('user');
        let userData: SokoProfile | null = null;
        if (cachedUserStr) {
          try {
            userData = JSON.parse(cachedUserStr);
          } catch {
            userData = null;
          }
        }

        try {
          const res = await api.get('/auth/me');
          const fresh = res.data?.data || res.data;
          if (fresh) {
            userData = { ...userData, ...fresh };
            localStorage.setItem('user', JSON.stringify(userData));
            if (fresh.tenantId) {
              localStorage.setItem('tenantId', String(fresh.tenantId));
            }
          }
        } catch (err: any) {
          const status = err?.response?.status;
          if (status === 401 || status === 403) {
            handleLogout();
            return;
          }
        }

        if (!userData) {
          setAuthError('Session expired. Please sign in again.');
          setTimeout(handleLogout, 2000);
          return;
        }

        if (isMounted) {
          setProfile(userData);
          const fName =
            userData.firstName || (userData.name ? userData.name.split(' ')[0] : 'User');
          const lName =
            userData.lastName ||
            (userData.name ? userData.name.split(' ').slice(1).join(' ') : '');
          setUserInitials(`${fName.charAt(0)}${lName ? lName.charAt(0) : ''}`.toUpperCase());

          const tKey = String(userData.tenantId || localStorage.getItem('tenantId') || 'default');
          void loadBranches(userData.branchId, userData.branchName);
          void loadOperationalAlerts(tKey);
        }
      } catch {
        handleLogout();
      } finally {
        if (isMounted) setLoadingAuth(false);
      }
    };

    void verifySession();
    return () => {
      isMounted = false;
    };
  }, [handleLogout, loadBranches, loadOperationalAlerts]);

  // Two-way real-time sync across tabs (Business profile, Branches, Orders, Stock)
  useEffect(() => {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      const currentTenant = localStorage.getItem('tenantId') || '';
      if (msg?.tenantId && currentTenant && msg.tenantId !== currentTenant) return;

      if (msg?.type === 'BUSINESS_UPDATED') {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                businessName: msg.businessName || prev.businessName,
                logoUrl: msg.logoUrl !== undefined ? msg.logoUrl : prev.logoUrl,
              }
            : prev
        );
      }
      if (msg?.type === 'BRANCHES_UPDATED') {
        void loadBranches();
      }
      if (msg?.type === 'BRANCH_SWITCHED' && msg.branchId) {
        setActiveBranchId(msg.branchId);
        setActiveBranchName(msg.branchName || '');
      }
      if (msg?.type === 'ORDER_CREATED' || msg?.type === 'ORDER_UPDATED') {
        void loadOperationalAlerts(currentTenant || 'default');
      }
    };
    return () => channel.close();
  }, [loadBranches, loadOperationalAlerts]);

  const handleSelectBranch = (branch: BranchOption) => {
    setActiveBranchId(branch.id);
    setActiveBranchName(branch.name);
    localStorage.setItem('activeBranchId', branch.id);
    localStorage.setItem('activeBranchName', branch.name);
    setBranchMenuOpen(false);

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage({
        type: 'BRANCH_SWITCHED',
        tenantId: profile?.tenantId || localStorage.getItem('tenantId') || '',
        branchId: branch.id,
        branchName: branch.name,
        timestamp: Date.now(),
      });
      channel.close();
    }
  };

  const handleLockTerminal = () => {
    setUserMenuOpen(false);
    setBranchMenuOpen(false);
    setAlertsMenuOpen(false);
    setUnlockPassword('');
    setUnlockError('');
    setIsLocked(true);
    sessionStorage.setItem('soko_terminal_locked', 'true');
  };

  const handleUnlockTerminal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.email || !unlockPassword) return;
    setUnlocking(true);
    setUnlockError('');
    try {
      await api.post('/auth/login', {
        email: profile.email,
        password: unlockPassword,
      });
      setIsLocked(false);
      setUnlockPassword('');
      sessionStorage.removeItem('soko_terminal_locked');
    } catch (err: any) {
      setUnlockError(
        err?.response?.data?.message || 'Incorrect password. Unable to unlock terminal.'
      );
    } finally {
      setUnlocking(false);
    }
  };

  const unreadAlerts = alerts.filter((a) => !a.isRead && !readAlertIds.includes(a.id));

  const handleMarkAllRead = () => {
    const allIds = alerts.map((a) => a.id);
    setReadAlertIds(allIds);
    const tKey = String(profile?.tenantId || localStorage.getItem('tenantId') || 'default');
    localStorage.setItem(`soko_read_alerts_${tKey}`, JSON.stringify(allIds));
    api.patch('/notifications/read-all').catch(() => null);
  };

  const getPageTitle = () => {
    if (!pathname || pathname === '/dashboard') return 'Executive Overview';
    const segments = pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    return last ? last.replace(/-/g, ' ') : 'Dashboard';
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');

    if (pwdData.newPassword !== pwdData.confirmPassword) {
      setModalError('New passwords do not match.');
      return;
    }
    if (pwdData.newPassword.length < 6) {
      setModalError('New password must be at least 6 characters long.');
      return;
    }

    setModalLoading(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwdData.currentPassword,
        newPassword: pwdData.newPassword,
      });
      setModalSuccess('Password securely updated!');
      setTimeout(() => setIsPasswordModalOpen(false), 1800);
    } catch (err: any) {
      setModalError(err?.response?.data?.message || err?.message || 'Failed to update password');
    } finally {
      setModalLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');
    setModalLoading(true);

    try {
      await api.put('/auth/update-profile', {
        firstName: nameData.firstName,
        lastName: nameData.lastName,
      });

      const fName = nameData.firstName.trim();
      const lName = nameData.lastName.trim();

      if (profile) {
        const updatedProfile = {
          ...profile,
          firstName: fName,
          lastName: lName,
          name: `${fName} ${lName}`.trim(),
        };
        setProfile(updatedProfile);
        localStorage.setItem('user', JSON.stringify(updatedProfile));
        setUserInitials(`${fName.charAt(0)}${lName ? lName.charAt(0) : ''}`.toUpperCase());
      }

      setModalSuccess('Profile successfully updated!');
      setTimeout(() => setIsProfileModalOpen(false), 1800);
    } catch (err: any) {
      setModalError(err?.response?.data?.message || err?.message || 'Failed to update profile');
    } finally {
      setModalLoading(false);
    }
  };

  if (loadingAuth || authError) {
    return (
      <div className="h-screen w-full bg-[#F4F7FB] flex items-center justify-center flex-col gap-4">
        {!authError ? (
          <>
            <div className="w-10 h-10 border-4 border-[#0554F4] border-t-transparent rounded-full animate-spin" />
            <p className="text-[#041F56] font-bold text-sm tracking-wide">Securing Workspace...</p>
          </>
        ) : (
          <>
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-xl font-bold">
              !
            </div>
            <p className="text-red-600 font-bold text-sm tracking-wide">{authError}</p>
          </>
        )}
      </div>
    );
  }

  const safeRole = profile?.role ? String(profile.role).toLowerCase() : 'cashier';
  const displayRole = profile?.role
    ? String(profile.role).toUpperCase().replace(/_/g, ' ')
    : 'CASHIER';
  const displayName =
    profile?.firstName || (profile?.name ? profile.name.split(' ')[0] : 'User');
  const displayFullName =
    profile?.name || `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() || 'User';
  const currentLocationLabel = activeBranchName || profile?.branchName || 'Main Branch';

  return (
    <div className="h-screen w-full bg-[#F4F7FB] flex overflow-hidden selection:bg-[#041F56] selection:text-white font-sans text-slate-900">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        isSidebarOpen={isSidebarOpen}
        setSidebarOpen={setSidebarOpen}
        pathname={pathname}
        logout={handleLogout}
        userRole={safeRole}
        businessName={profile?.businessName || ''}
        branchName={currentLocationLabel}
        logoUrl={profile?.logoUrl || ''}
      />

      <div className="flex flex-1 flex-col overflow-hidden min-w-0 transition-all duration-300">
        {/* Responsive Top Header */}
        <header className="flex h-16 xl:h-[72px] shrink-0 items-center justify-between border-b border-blue-100 bg-white/95 backdrop-blur-md px-3 sm:px-6 lg:px-8 z-30 shadow-xs gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-500 hover:text-[#0554F4] hover:bg-blue-50 transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="hidden md:block text-base xl:text-lg font-extrabold text-[#041F56] capitalize truncate">
              {getPageTitle()}
            </h1>
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2.5 lg:gap-3 shrink-0">
            {/* Open POS */}
            <Link
              href="/dashboard/pos"
              className="inline-flex items-center gap-1.5 bg-[#0554F4] hover:bg-[#0441c4] text-white px-3 sm:px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition-colors shadow-sm shadow-blue-600/20"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Open POS</span>
            </Link>

            {/* Lock Terminal Button */}
            <button
              type="button"
              onClick={handleLockTerminal}
              title="Lock POS Terminal"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F4F7FB] hover:bg-blue-50 text-[#041F56] border border-blue-100 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#041F56] shrink-0" />
              <span className="hidden sm:inline">Lock</span>
            </button>

            {/* Dynamic Active Location / Branch Switcher Dropdown */}
            <div className="relative" ref={branchMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setBranchMenuOpen((o) => !o);
                  setAlertsMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-full border border-blue-100 bg-white hover:bg-blue-50/50 transition-colors shadow-2xs cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <Store className="w-4 h-4 text-[#0554F4] shrink-0" />
                <span className="hidden sm:inline text-xs sm:text-sm font-bold text-[#041F56] truncate max-w-[130px] lg:max-w-[200px]">
                  {currentLocationLabel}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {branchMenuOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-white rounded-2xl shadow-2xl border border-blue-100 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-[#F8FAFC]">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                      SWITCH ACTIVE LOCATION
                    </span>
                    <Link
                      href="/dashboard/settings/branches"
                      onClick={() => setBranchMenuOpen(false)}
                      className="text-xs font-bold text-[#0554F4] hover:underline inline-flex items-center gap-1"
                    >
                      Manage <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="p-2 max-h-64 overflow-y-auto space-y-1">
                    {branches.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">
                        No active branches configured.
                      </p>
                    ) : (
                      branches.map((b) => {
                        const isSelected = b.id === activeBranchId;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => handleSelectBranch(b)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-blue-50 text-[#0554F4]'
                                : 'hover:bg-slate-50 text-[#041F56]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold truncate">{b.name}</p>
                              <p className="text-[10px] font-mono text-slate-400 uppercase truncate">
                                {b.branchCode || (b.isHeadquarters ? 'HQ' : 'OUTLET')}
                                {b.isHeadquarters ? ' • Primary Hub' : ''}
                              </p>
                            </div>
                            {isSelected && <Check className="w-4 h-4 text-[#0554F4] shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="p-2.5 border-t border-slate-100 bg-[#F8FAFC]">
                    <Link
                      href="/dashboard/inventory/transfers"
                      onClick={() => setBranchMenuOpen(false)}
                      className="w-full px-3 py-2 rounded-xl text-xs font-bold text-[#176E84] hover:bg-blue-50 hover:text-[#0554F4] inline-flex items-center gap-2 transition-colors"
                    >
                      <Truck className="w-4 h-4" /> Inter-Branch Stock Transfers
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Operational Alerts / Notifications Dropdown */}
            <div className="relative" ref={alertsMenuRef}>
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !alertsMenuOpen;
                  setAlertsMenuOpen(nextOpen);
                  setBranchMenuOpen(false);
                  setUserMenuOpen(false);
                  if (nextOpen) {
                    void loadOperationalAlerts(
                      String(profile?.tenantId || localStorage.getItem('tenantId') || 'default')
                    );
                  }
                }}
                aria-label="Operational Alerts"
                className="relative p-2 text-slate-500 hover:text-[#0554F4] rounded-full hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <Bell className="h-5 w-5" />
                {unreadAlerts.length > 0 && (
                  <span className="absolute top-1 right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 ring-2 ring-white" />
                  </span>
                )}
              </button>

              {alertsMenuOpen && (
                <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 bg-white rounded-2xl shadow-2xl border border-blue-100 overflow-hidden z-50">
                  <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between bg-[#F8FAFC]">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#041F56]">
                        Operational Alerts
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0554F4] text-[11px] font-extrabold">
                        {unreadAlerts.length}
                      </span>
                    </div>
                    {unreadAlerts.length > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs font-bold text-slate-400 hover:text-[#0554F4] transition-colors cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="p-3 max-h-80 overflow-y-auto space-y-2.5 bg-[#F4F7FB]/60">
                    {loadingAlerts ? (
                      <div className="py-10 text-center">
                        <Loader2 className="h-5 w-5 animate-spin text-[#0554F4] mx-auto" />
                      </div>
                    ) : alerts.length === 0 ? (
                      <div className="py-10 text-center space-y-1.5">
                        <CheckCircle2 className="h-7 w-7 text-emerald-500 mx-auto" />
                        <p className="text-xs font-bold text-[#041F56]">All systems normal</p>
                        <p className="text-[11px] text-slate-400">
                          No pending stock or operational alerts.
                        </p>
                      </div>
                    ) : (
                      alerts.map((alert) => {
                        const isUnread = !alert.isRead && !readAlertIds.includes(alert.id);
                        return (
                          <Link
                            key={alert.id}
                            href={alert.href || '/dashboard/notifications'}
                            onClick={() => setAlertsMenuOpen(false)}
                            className={`block p-3.5 rounded-xl border transition-all ${
                              isUnread
                                ? 'bg-white border-blue-200 shadow-2xs hover:border-[#0554F4]'
                                : 'bg-white/70 border-slate-100 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-extrabold text-[#041F56] leading-snug">
                                {alert.title}
                              </p>
                              <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                {new Date(alert.createdAt).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                              {alert.message}
                            </p>
                          </Link>
                        );
                      })
                    )}
                  </div>

                  <div className="p-3 border-t border-slate-100 bg-white text-center">
                    <Link
                      href="/dashboard/notifications"
                      onClick={() => setAlertsMenuOpen(false)}
                      className="text-xs font-extrabold text-[#0554F4] hover:underline"
                    >
                      View All System Activity &rarr;
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden lg:block h-7 w-px bg-slate-200 mx-0.5" aria-hidden="true" />

            {/* User Profile Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setBranchMenuOpen(false);
                  setAlertsMenuOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1 pr-1.5 py-1 border border-transparent hover:border-blue-100 rounded-xl transition-all focus:outline-none cursor-pointer"
              >
                <div className="h-9 w-9 rounded-full bg-[#0554F4] flex items-center justify-center text-white font-bold text-xs shadow-xs shrink-0">
                  {userInitials}
                </div>
                <div className="hidden sm:flex flex-col items-start">
                  <span className="text-xs font-extrabold text-[#041F56] leading-none">
                    {displayName}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-wider">
                    {displayRole}
                  </span>
                </div>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-blue-100 overflow-hidden z-50">
                  <div className="p-4 border-b border-slate-100 bg-[#F8FAFC]">
                    <p className="text-sm font-extrabold text-[#041F56] truncate">
                      {displayFullName}
                    </p>
                    <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                      {profile?.email}
                    </p>
                    <div className="mt-2.5 inline-flex">
                      <span className="px-2.5 py-0.5 bg-blue-50 text-[#0554F4] text-[10px] font-black rounded uppercase tracking-wider">
                        {displayRole}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 flex flex-col gap-0.5">
                    {safeRole !== 'cashier' && (
                      <>
                        <Link
                          href="/dashboard/settings/business"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#041F56] hover:bg-blue-50 transition-colors"
                        >
                          <Building2 className="w-4 h-4 text-[#0554F4]" /> Business &amp; Legal Entity
                        </Link>
                        <Link
                          href="/dashboard/settings/branches"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#041F56] hover:bg-blue-50 transition-colors"
                        >
                          <Store className="w-4 h-4 text-[#0554F4]" /> Locations &amp; Outlets
                        </Link>
                        <div className="h-px bg-slate-100 my-1" />
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsPasswordModalOpen(true);
                        setUserMenuOpen(false);
                        setModalError('');
                        setModalSuccess('');
                        setPwdData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-slate-400" /> Change Password
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileModalOpen(true);
                        setUserMenuOpen(false);
                        setModalError('');
                        setModalSuccess('');
                        setNameData({
                          firstName:
                            profile?.firstName ||
                            (profile?.name ? profile.name.split(' ')[0] : ''),
                          lastName:
                            profile?.lastName ||
                            (profile?.name ? profile.name.split(' ').slice(1).join(' ') : ''),
                        });
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <UserCog className="w-4 h-4 text-slate-400" /> Change Name &amp; Username
                    </button>

                    <Link
                      href="/dashboard/support"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <HelpCircle className="w-4 h-4 text-slate-400" /> Documentation &amp; Support
                    </Link>
                  </div>

                  <div className="p-2.5 border-t border-slate-100 bg-red-50/30">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-red-500" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-[#F4F7FB] relative w-full scroll-smooth">
          <div className="mx-auto w-full h-full max-w-[1920px]">{children}</div>
        </main>
      </div>

      {/* TERMINAL LOCK SCREEN OVERLAY */}
      {isLocked && (
        <div className="fixed inset-0 z-[200] bg-[#041F56]/90 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleUnlockTerminal}
            className="bg-white rounded-3xl w-full max-w-sm p-6 sm:p-7 shadow-2xl border border-blue-100 space-y-5 text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center mx-auto border border-blue-100">
              <ShieldCheck className="h-7 w-7" />
            </div>

            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#0554F4]">
                TERMINAL LOCKED
              </p>
              <h2 className="text-lg font-black text-[#041F56] mt-1">
                {profile?.businessName || 'SokoPoint POS'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {displayFullName} &bull; {currentLocationLabel}
              </p>
            </div>

            {unlockError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-bold flex items-center gap-2 text-left">
                <AlertTriangle className="h-4 w-4 shrink-0" /> {unlockError}
              </div>
            )}

            <div className="text-left">
              <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                Enter Password to Resume
              </label>
              <input
                required
                autoFocus
                type="password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-blue-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-[#0554F4]"
              />
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-3 bg-[#0554F4] hover:bg-[#0441c4] text-white font-bold text-sm rounded-xl shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {unlocking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {unlocking ? 'Verifying...' : 'Unlock Workspace'}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-bold text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
            >
              Switch Cashier / Sign Out
            </button>
          </form>
        </div>
      )}

      {/* PROFILE UPDATE MODAL */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041F56]/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleProfileUpdate}
            className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-blue-100"
          >
            <div className="p-5 border-b border-blue-100 flex justify-between items-center bg-[#F8FAFC]">
              <div>
                <h3 className="text-base font-extrabold text-[#041F56]">Change Name &amp; Username</h3>
                <p className="text-xs text-slate-500 mt-0.5">Update how you appear across the system.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="text-slate-400 hover:text-[#041F56] p-1.5 rounded-lg hover:bg-blue-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {modalError && (
                <div className="p-3 bg-red-50 text-red-700 text-xs font-bold rounded-xl border border-red-100">
                  {modalError}
                </div>
              )}
              {modalSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-100">
                  {modalSuccess}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">First Name</label>
                  <input
                    required
                    type="text"
                    value={nameData.firstName}
                    onChange={(e) => setNameData({ ...nameData, firstName: e.target.value })}
                    className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#0554F4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#041F56] mb-1">Last Name</label>
                  <input
                    required
                    type="text"
                    value={nameData.lastName}
                    onChange={(e) => setNameData({ ...nameData, lastName: e.target.value })}
                    className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#0554F4]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1 flex justify-between">
                  <span>Work Email</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase bg-slate-100 px-2 py-0.5 rounded">
                    Locked
                  </span>
                </label>
                <input
                  type="email"
                  value={profile?.email || ''}
                  disabled
                  className="w-full border border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed px-3.5 py-2.5 rounded-xl text-sm outline-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-blue-100 flex gap-3 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="flex-1 px-4 py-2.5 bg-white border border-blue-200 text-[#041F56] font-bold text-xs rounded-xl hover:bg-blue-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalLoading || !!modalSuccess}
                className="flex-1 px-4 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white font-bold text-xs rounded-xl shadow-md disabled:opacity-50 cursor-pointer"
              >
                {modalLoading ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PASSWORD CHANGE MODAL */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041F56]/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handlePasswordChange}
            className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-blue-100"
          >
            <div className="p-5 border-b border-blue-100 flex justify-between items-center bg-[#F8FAFC]">
              <div>
                <h3 className="text-base font-extrabold text-[#041F56]">Change Password</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Secure your SokoPoint account credentials.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-slate-400 hover:text-[#041F56] p-1.5 rounded-lg hover:bg-blue-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {modalError && (
                <div className="p-3 bg-red-50 text-red-700 text-xs font-bold rounded-xl border border-red-100">
                  {modalError}
                </div>
              )}
              {modalSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-100">
                  {modalSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">Current Password</label>
                <input
                  required
                  type="password"
                  value={pwdData.currentPassword}
                  onChange={(e) => setPwdData({ ...pwdData, currentPassword: e.target.value })}
                  className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#0554F4]"
                  placeholder="Enter current password"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">New Password</label>
                <input
                  required
                  type="password"
                  value={pwdData.newPassword}
                  onChange={(e) => setPwdData({ ...pwdData, newPassword: e.target.value })}
                  className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#0554F4]"
                  placeholder="Min 6 characters"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1">
                  Confirm New Password
                </label>
                <input
                  required
                  type="password"
                  value={pwdData.confirmPassword}
                  onChange={(e) => setPwdData({ ...pwdData, confirmPassword: e.target.value })}
                  className="w-full border border-blue-100 bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#0554F4]"
                  placeholder="Retype new password"
                />
              </div>
            </div>
            <div className="p-4 border-t border-blue-100 flex gap-3 bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="flex-1 px-4 py-2.5 bg-white border border-blue-200 text-[#041F56] font-bold text-xs rounded-xl hover:bg-blue-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalLoading || !!modalSuccess}
                className="flex-1 px-4 py-2.5 bg-[#0554F4] hover:bg-[#0441c4] text-white font-bold text-xs rounded-xl shadow-md disabled:opacity-50 cursor-pointer"
              >
                {modalLoading ? 'Updating...' : 'Save Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}