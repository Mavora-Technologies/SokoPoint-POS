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
    if (billing === 'BIANNUAL') return Math.round(base * 0.9);
    if (billing === 'ANNUAL') return Math.round(base * 0.83);
    return base;
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F4F7FB] font-sans text-slate-900 overflow-x-hidden">
      <Navbar />

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-16 sm:py-24 space-y-14 lg:space-y-16">
        {/* Header Section */}
        <div className="text-center space-y-5 max-w-4xl mx-auto">
          <span className="text-xs font-black tracking-[0.2em] text-[#0554F4] uppercase">
            Transparent SaaS Plans
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#041F56] tracking-tight leading-[1.1]">
            Simple Pricing for Every Store &amp; Warehouse Size
          </h1>
          <p className="text-slate-600 text-base sm:text-lg font-medium leading-relaxed">
            Choose the ideal tier for your single-outlet shop, supermarket, or multi-branch wholesale group. Scale lanes and warehouses seamlessly as you grow.
          </p>

          {/* Interactive Billing Toggle */}
          <div className="inline-flex flex-wrap justify-center items-center bg-white border border-blue-200/80 rounded-xl p-1.5 mt-4 shadow-xs gap-1">
            <button
              type="button"
              onClick={() => setBilling('MONTHLY')}
              className={`px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
                billing === 'MONTHLY'
                  ? 'text-white bg-[#0554F4] shadow-sm'
                  : 'text-slate-600 hover:text-[#041F56]'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBilling('BIANNUAL')}
              className={`px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
                billing === 'BIANNUAL'
                  ? 'text-white bg-[#0554F4] shadow-sm'
                  : 'text-slate-600 hover:text-[#041F56]'
              }`}
            >
              Bi-Annual{' '}
              <span
                className={`text-[10px] font-bold ml-1 ${
                  billing === 'BIANNUAL' ? 'text-blue-100' : 'text-slate-400'
                }`}
              >
                (Save 10%)
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBilling('ANNUAL')}
              className={`px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
                billing === 'ANNUAL'
                  ? 'text-white bg-[#0554F4] shadow-sm'
                  : 'text-slate-600 hover:text-[#041F56]'
              }`}
            >
              Annual{' '}
              <span
                className={`text-[10px] font-black ml-1 uppercase ${
                  billing === 'ANNUAL' ? 'text-sky-200' : 'text-[#0554F4]'
                }`}
              >
                Save 17%
              </span>
            </button>
          </div>
        </div>

        {/* Edge-to-Edge Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 lg:gap-7 items-stretch w-full pt-2">
          {PLANS.map((plan) => {
            const effectiveMonthly = computeEffectiveMonthly(plan.monthlyPrice);
            if (plan.highlighted) {
              return (
                <div
                  key={plan.tier}
                  className="bg-[#041F56] rounded-3xl p-7 sm:p-8 shadow-2xl shadow-blue-950/20 border-2 border-[#0554F4] flex flex-col justify-between relative"
                >
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#0554F4] text-white text-[10px] font-black tracking-wider uppercase px-4 py-1.5 rounded-full shadow-md whitespace-nowrap">
                    Most Popular
                  </div>

                  <div>
                    <div className="mb-4 pt-2">
                      <span className="bg-blue-900/90 text-sky-300 border border-sky-400/30 text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded-md">
                        {plan.tier}
                      </span>
                    </div>
                    <h3 className="text-2xl font-extrabold text-white mb-2">{plan.name}</h3>
                    <p className="text-sm text-blue-100/75 font-medium leading-relaxed mb-6">
                      {plan.description}
                    </p>
                    <div className="mb-7">
                      <span className="text-3xl sm:text-4xl font-black text-white">
                        KSh {effectiveMonthly.toLocaleString('en-KE')}
                      </span>
                      <span className="text-sm text-blue-200/70 font-medium"> / month</span>
                    </div>
                    <ul className="space-y-3.5 mb-8">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-sm text-white font-medium"
                        >
                          <span className="text-sky-400 font-bold">&#10003;</span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={plan.ctaHref}
                    className="w-full py-3.5 text-sm font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] text-center rounded-xl shadow-lg shadow-blue-600/30 transition-all"
                  >
                    {plan.ctaLabel}
                  </Link>
                </div>
              );
            }

            return (
              <div
                key={plan.tier}
                className="bg-white rounded-3xl p-7 sm:p-8 shadow-sm border border-blue-100 hover:border-blue-300 hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="mb-4">
                    <span className="bg-blue-50 text-[#0554F4] text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded-md">
                      {plan.tier}
                    </span>
                  </div>
                  <h3 className="text-2xl font-extrabold text-[#041F56] mb-2">{plan.name}</h3>
                  <p className="text-sm text-slate-600 font-medium leading-relaxed mb-6">
                    {plan.description}
                  </p>
                  <div className="mb-7">
                    <span className="text-3xl sm:text-4xl font-black text-[#041F56]">
                      KSh {effectiveMonthly.toLocaleString('en-KE')}
                    </span>
                    <span className="text-sm text-slate-500 font-medium"> / month</span>
                  </div>
                  <ul className="space-y-3.5 mb-8">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-sm text-slate-700 font-medium"
                      >
                        <span className="text-[#0554F4] font-bold">&#10003;</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={plan.ctaHref}
                  className="w-full py-3.5 text-sm font-bold text-[#0554F4] border border-blue-200 hover:border-[#0554F4] hover:bg-blue-50 text-center rounded-xl transition-all"
                >
                  {plan.ctaLabel}
                </Link>
              </div>
            );
          })}
        </div>
      </main>

      {/* Bottom FAQ & Hardware Banner — Edge-to-Edge */}
      <section className="w-full bg-white px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-16 sm:py-24 border-t border-blue-100/80">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <span className="text-xs font-black tracking-[0.2em] text-[#0554F4] uppercase">
            Flexible &amp; Transparent
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-[#041F56] tracking-tight">
            Need Help Sizing Your Multi-Branch Setup?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 font-medium pt-1 pb-4">
            Reach out to our Kilimani office for custom lane licensing or explore our pre-configured POS hardware bundles.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
            <Link
              href="/#contact"
              className="w-full sm:w-auto px-8 py-3.5 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-lg shadow-blue-600/20 transition-all text-center"
            >
              Speak with Sales
            </Link>
            <Link
              href="/hardware"
              className="w-full sm:w-auto px-8 py-3.5 text-sm sm:text-base font-bold text-[#041F56] bg-white border border-blue-200 hover:bg-blue-50/70 rounded-xl shadow-xs transition-all text-center"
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