'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

type BillingCycle = 'MONTHLY' | 'BIANNUAL' | 'ANNUAL';

const PLANS = [
  {
    tier: 'Starter',
    name: 'Duka & Mini-Mart',
    description: 'Core retail POS, barcode scanning, and stock control for independent shops.',
    monthlyPrice: 2500,
    highlighted: false,
    ctaLabel: 'Get Started',
    ctaHref: '/register',
    features: [
      'Core Touch & Barcode POS',
      'Live Inventory & Low-Stock Alerts',
      '1 POS Checkout Terminal',
      'Standard Email Support',
    ],
  },
  {
    tier: 'Business',
    name: 'Growing Supermarket',
    description: 'Multi-till checkout operations for busy supermarkets and retail stores.',
    monthlyPrice: 4500,
    highlighted: true,
    ctaLabel: 'Start Business Trial',
    ctaHref: '/register',
    features: [
      'Multi-Cashier & Multi-Till Support',
      'M-Pesa Daraja STK Integration',
      'Blind Shift & Drawer Reconciliation',
      'Customer Loyalty & Credit Accounts',
    ],
  },
  {
    tier: 'Professional',
    name: 'Wholesale & Depot',
    description: 'Wholesale tier pricing, B2B quotes, and SKU margin intelligence for bulk traders.',
    monthlyPrice: 8000,
    highlighted: false,
    ctaLabel: 'Get Started',
    ctaHref: '/register',
    features: [
      'Retail & Wholesale Tier Pricing',
      'B2B Quotations & Supplier POs',
      'SKU Margin Matrix & AI Copilot',
      'Priority 24/7 Technical Support',
    ],
  },
  {
    tier: 'Enterprise',
    name: 'Retail Chain Group',
    description: 'Multi-branch warehouses, centralized procurement, and custom ERP integrations.',
    monthlyPrice: 15000,
    highlighted: false,
    ctaLabel: 'Contact Sales',
    ctaHref: '/#contact',
    features: [
      'Unlimited Multi-Branch Locations',
      'Inter-Branch Stock Transfers',
      'KRA eTIMS & Immutable Audit Logs',
      'Dedicated Account Manager',
    ],
  },
];

export default function PricingPage() {
  const [billing, setBilling] = useState<BillingCycle>('MONTHLY');

  const computeEffectiveMonthly = (base: number) => {
    if (billing === 'BIANNUAL') return Math.round(base * 0.9); // 10% off
    if (billing === 'ANNUAL') return Math.round(base * 0.83); // 17% off
    return base;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fc] font-sans text-gray-900">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-6 lg:px-16 py-20 lg:py-28 space-y-16">
        {/* Header Section */}
        <div className="text-center space-y-5 max-w-3xl mx-auto">
          <span className="text-[11px] font-black tracking-[0.2em] text-[#00c6b5] uppercase">
            Transparent SaaS Plans
          </span>
          <h1 className="text-4xl lg:text-6xl font-black text-[#071321] tracking-tight">
            Simple Pricing for Every Store &amp; Warehouse Size
          </h1>
          <p className="text-[#2d7f8d] text-[17px] font-medium leading-relaxed">
            Choose the ideal tier for your single-outlet shop, supermarket, or multi-branch wholesale group. Scale lanes and warehouses seamlessly as you grow.
          </p>

          {/* Interactive Billing Toggle */}
          <div className="inline-flex items-center bg-white border border-gray-200 rounded-lg p-1.5 mt-4 shadow-sm">
            <button
              type="button"
              onClick={() => setBilling('MONTHLY')}
              className={`px-5 py-2 text-sm font-bold rounded-md transition-all cursor-pointer ${
                billing === 'MONTHLY'
                  ? 'text-white bg-[#0052FF] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBilling('BIANNUAL')}
              className={`px-5 py-2 text-sm font-bold rounded-md transition-all cursor-pointer ${
                billing === 'BIANNUAL'
                  ? 'text-white bg-[#0052FF] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Bi-Annual{' '}
              <span
                className={`text-[10px] font-semibold ml-1 ${
                  billing === 'BIANNUAL' ? 'text-blue-100' : 'text-gray-400'
                }`}
              >
                (Save 10%)
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBilling('ANNUAL')}
              className={`px-5 py-2 text-sm font-bold rounded-md transition-all cursor-pointer ${
                billing === 'ANNUAL'
                  ? 'text-white bg-[#0052FF] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Annual{' '}
              <span
                className={`text-[10px] font-black ml-1 uppercase ${
                  billing === 'ANNUAL' ? 'text-emerald-200' : 'text-[#00c6b5]'
                }`}
              >
                Save 17%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4 items-end">
          {PLANS.map((plan) => {
            const effectiveMonthly = computeEffectiveMonthly(plan.monthlyPrice);
            if (plan.highlighted) {
              return (
                <div
                  key={plan.tier}
                  className="bg-[#071321] rounded-2xl p-8 shadow-2xl border border-[#1e3a5f] flex flex-col relative min-h-[560px] transform lg:-translate-y-4"
                >
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#0052FF] text-white text-[10px] font-black tracking-wider uppercase px-4 py-1.5 rounded-full shadow-lg">
                    Most Popular
                  </div>
                  <div className="mb-4 pt-2">
                    <span className="bg-[#112338] text-[#00c6b5] border border-[#00c6b5]/20 text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded">
                      {plan.tier}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">{plan.name}</h3>
                  <p className="text-[13px] text-slate-400 font-medium leading-relaxed mb-6 flex-1">
                    {plan.description}
                  </p>
                  <div className="mb-8">
                    <span className="text-3xl font-black text-white">
                      KSh {effectiveMonthly.toLocaleString('en-KE')}
                    </span>
                    <span className="text-sm text-slate-400 font-medium"> / month</span>
                  </div>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-center gap-2.5 text-[13px] text-white font-medium"
                      >
                        <span className="text-[#00c6b5] font-bold">&#10003;</span> {feat}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={plan.ctaHref}
                    className="w-full py-3.5 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] text-center rounded-xl shadow-[0_0_20px_rgba(0,82,255,0.4)] transition-all"
                  >
                    {plan.ctaLabel}
                  </Link>
                </div>
              );
            }

            return (
              <div
                key={plan.tier}
                className="bg-white rounded-2xl p-8 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col min-h-[520px]"
              >
                <div className="mb-4">
                  <span className="bg-[#eef5ff] text-[#0052FF] text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded">
                    {plan.tier}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-[#071321] mb-2">{plan.name}</h3>
                <p className="text-[13px] text-gray-500 font-medium leading-relaxed mb-6 flex-1">
                  {plan.description}
                </p>
                <div className="mb-8">
                  <span className="text-3xl font-black text-[#071321]">
                    KSh {effectiveMonthly.toLocaleString('en-KE')}
                  </span>
                  <span className="text-sm text-gray-500 font-medium"> / month</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-2.5 text-[13px] text-[#071321] font-medium"
                    >
                      <span className="text-[#00c6b5] font-bold">&#10003;</span> {feat}
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.ctaHref}
                  className="w-full py-3.5 text-sm font-bold text-[#0052FF] border border-[#0052FF]/20 hover:border-[#0052FF] hover:bg-[#eef5ff] text-center rounded-xl transition-all"
                >
                  {plan.ctaLabel}
                </Link>
              </div>
            );
          })}
        </div>
      </main>

      {/* FAQ & Hardware Banner */}
      <section className="w-full bg-white px-6 lg:px-16 py-20 lg:py-24 border-t border-gray-100">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <span className="text-[11px] font-black tracking-[0.2em] text-[#00c6b5] uppercase">
            Flexible &amp; Transparent
          </span>
          <h2 className="text-3xl lg:text-4xl font-black text-[#071321] tracking-tight">
            Need Help Sizing Your Multi-Branch Setup?
          </h2>
          <p className="text-[15px] text-[#2d7f8d] font-medium pt-2 pb-6">
            Reach out to our Kilimani office for custom lane licensing or explore our pre-configured POS hardware bundles.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/#contact"
              className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] rounded-xl shadow-lg transition-colors"
            >
              Speak with Sales
            </Link>
            <Link
              href="/hardware"
              className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-[#071321] bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-xl shadow-sm transition-all"
            >
              View POS Hardware Setup
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}