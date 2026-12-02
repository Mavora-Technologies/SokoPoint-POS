'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Loader2,
  ArrowRight,
  ShieldCheck,
  Mail,
  Lock,
  Building2,
  User,
  Home,
  Eye,
  EyeOff,
} from 'lucide-react';
import api from '../../lib/api';

export default function RegisterPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    businessName: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const sanitizedEmail = formData.email.toLowerCase().trim();
    const trimmedBusiness = formData.businessName.trim();
    const trimmedFullName = formData.fullName.trim();

    if (trimmedBusiness.length < 2) {
      setErrorMessage('Business name must be at least 2 characters long.');
      return;
    }

    if (!trimmedFullName) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    if (!sanitizedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (formData.password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const nameParts = trimmedFullName.split(/\s+/);
      const firstName = nameParts[0] || 'Admin';
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'User';

      const response = await api.post('/auth/register', {
        businessName: trimmedBusiness,
        firstName,
        lastName,
        email: sanitizedEmail,
        password: formData.password,
      });

      const responseBody = response.data;
      const token = responseBody?.data?.token || responseBody?.token;
      const user = responseBody?.data?.user || responseBody?.user;

      if (token && user) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        if (user?.tenantId) {
          localStorage.setItem('tenantId', String(user.tenantId));
        }
        if (user?.branchId) {
          localStorage.setItem('branchId', String(user.branchId));
        }

        const isSecure = window.location.protocol === 'https:' ? 'Secure;' : '';
        document.cookie = `token=${token}; path=/; max-age=604800; SameSite=Lax; ${isSecure}`;

        router.push('/dashboard');
      } else {
        setSuccessMessage('Business account created successfully! Redirecting to login...');
        setTimeout(() => router.push('/login'), 1500);
      }
    } catch (error: any) {
      console.error('Registration failed:', error);
      if (!error.response) {
        setErrorMessage(
          'Unable to reach the authentication server. Please try again in a moment.'
        );
      } else {
        setErrorMessage(
          error.response?.data?.message ||
            'Failed to create business account. Please try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white font-sans selection:bg-[#0554F4] selection:text-white overflow-x-hidden">
      {/* LEFT PANEL */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#041F56] overflow-hidden flex-col justify-between p-12 xl:p-16 2xl:p-20">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-80"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&q=80&w=1600')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041F56]/95 via-[#041F56]/60 to-[#041F56]/30" />

        <div className="relative z-10 flex items-center justify-between w-full">
          <Link href="/" className="flex items-center gap-3.5 group">
            <div className="bg-white rounded-xl shadow-lg border border-white/20 p-1.5 flex items-center justify-center transition-transform group-hover:scale-105">
              <img
                src="/SokoPoint POS Logo.png"
                alt="SokoPoint-POS Logo"
                className="h-10 w-auto object-contain mix-blend-multiply contrast-125"
              />
            </div>
            <span className="text-white text-2xl font-black tracking-tight drop-shadow-md">
              SokoPoint-POS
            </span>
          </Link>
        </div>

        <div className="relative z-10 max-w-xl space-y-4 pb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0EA5E9]/20 border border-[#0EA5E9]/40 text-sky-300 text-xs font-bold backdrop-blur-md">
            <ShieldCheck className="h-4 w-4" /> Multi-Branch Retail &amp; Wholesale Architecture
          </div>
          <h2 className="text-4xl xl:text-5xl font-black text-white tracking-tight leading-[1.12] drop-shadow-md">
            Scale your retail business with precision.
          </h2>
          <p className="text-blue-100/90 text-sm xl:text-base leading-relaxed drop-shadow-sm font-medium">
            Join the modern commerce ecosystem. Centralize your multi-branch inventory, automate
            procurement, manage wholesale pricing, and empower your cashiers today.
          </p>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-5 sm:p-10 lg:p-14 xl:p-20 relative bg-white overflow-y-auto">
        <div className="w-full max-w-lg space-y-7 relative z-10 my-auto">
          <div className="flex justify-between items-center gap-3">
            <Link
              href="/"
              className="flex lg:hidden h-12 w-12 bg-white rounded-xl border border-blue-100 items-center justify-center shadow-xs shrink-0"
            >
              <img
                src="/SokoPoint POS Logo.png"
                alt="SokoPoint-POS Logo"
                className="h-7 w-auto object-contain"
              />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#F4F7FB] hover:bg-blue-50 text-[#041F56] rounded-xl text-xs font-bold transition-all border border-blue-100 ml-auto lg:ml-0"
            >
              <Home className="h-3.5 w-3.5 text-[#0554F4]" /> Back to Homepage
            </Link>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-[#041F56] tracking-tight">
              Create an Account
            </h1>
            <p className="text-sm text-slate-500 font-medium">
              Register to launch your isolated SokoPoint POS workspace.
            </p>
          </div>

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-semibold shadow-xs">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="bg-blue-50 border border-blue-200 text-[#041F56] px-4 py-3 rounded-xl text-xs font-semibold shadow-xs">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                  Business Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Building2 className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required
                    name="businessName"
                    value={formData.businessName}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] focus:bg-white focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400"
                    placeholder="e.g. SokoPoint Mart"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                  Admin Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] focus:bg-white focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400"
                    placeholder="Jane Doe"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                Email address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="email"
                  required
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-3 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] focus:bg-white focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all placeholder:text-slate-400"
                  placeholder="admin@business.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#041F56] mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-12 py-3 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] focus:bg-white focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all tracking-widest placeholder:text-slate-400"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#041F56] transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#041F56] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full pl-10 pr-12 py-3 bg-[#F4F7FB] border border-blue-100 rounded-xl text-sm font-medium text-[#041F56] focus:bg-white focus:ring-2 focus:ring-[#0554F4] focus:border-[#0554F4] outline-none transition-all tracking-widest placeholder:text-slate-400"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#041F56] transition-colors cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !!successMessage}
              className="w-full bg-[#0554F4] hover:bg-[#0441c4] text-white py-3.5 rounded-xl font-bold text-sm shadow-lg shadow-blue-600/20 transition-all disabled:opacity-70 mt-2 flex justify-center items-center gap-2 active:scale-[0.98] cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-4 w-4 text-white" />
                  Creating Account...
                </>
              ) : (
                <>
                  Register Workspace <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="text-center pt-5 text-sm text-slate-600 font-medium border-t border-slate-100">
            Already have an account?{' '}
            <Link
              href="/login"
              className="text-[#0554F4] font-bold hover:underline transition-colors"
            >
              Sign in to your workspace
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}