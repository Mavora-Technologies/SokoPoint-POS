'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/features', label: 'Features' },
  { href: '/hardware', label: 'Hardware' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-blue-100/80 shadow-xs">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 h-16 sm:h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group shrink-0 min-w-0">
          <div className="bg-white rounded-xl border border-blue-100 p-1.5 shadow-xs flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
            <img
              src="/SokoPoint POS Logo.png"
              alt="SokoPoint-POS Logo"
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-lg sm:text-xl font-black tracking-tight text-[#041F56] leading-none truncate">
              SokoPoint<span className="text-[#0554F4]">-POS</span>
            </span>
            <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 mt-0.5 truncate">
              Retail &amp; Wholesale ERP
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-10">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm lg:text-[15px] font-bold transition-colors relative py-1 whitespace-nowrap ${
                  active
                    ? 'text-[#0554F4]'
                    : 'text-slate-600 hover:text-[#041F56]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#0554F4]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <Link
            href="/login"
            className="px-4 py-2.5 text-sm font-bold text-[#041F56] hover:text-[#0554F4] rounded-xl hover:bg-blue-50/70 transition-colors whitespace-nowrap"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-sm shadow-blue-600/20 inline-flex items-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap"
          >
            Start Free Trial <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2.5 rounded-xl text-[#041F56] hover:bg-blue-50 transition-colors cursor-pointer"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden w-full bg-white border-t border-blue-100 px-4 sm:px-6 py-5 space-y-4 shadow-xl">
          <nav className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`text-sm font-bold px-3.5 py-2.5 rounded-xl transition-colors ${
                    active
                      ? 'bg-blue-50 text-[#0554F4]'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full py-3 text-center text-sm font-bold text-[#041F56] border border-blue-200 hover:bg-blue-50 rounded-xl transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="w-full py-3 text-center text-sm font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl transition-colors"
            >
              Free Trial
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}