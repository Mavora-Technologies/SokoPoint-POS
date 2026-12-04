'use client';

import Link from 'next/link';
import {
  ShieldCheck,
  Zap,
  Boxes,
  BarChart3,
  Check,
  Phone,
  Mail,
  ArrowRight,
  Store,
  Sparkles,
} from 'lucide-react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen w-full max-w-full bg-white text-slate-900 flex flex-col justify-between font-sans selection:bg-[#0554F4] selection:text-white overflow-x-hidden">
      <Navbar />

      {/* Edge-to-Edge Hero Section */}
      <main className="w-full flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 pt-10 sm:pt-14 lg:pt-20 pb-14 sm:pb-20 lg:pb-24 relative overflow-x-clip bg-gradient-to-b from-[#EFF6FF] via-[#F4F7FB] to-white">
        {/* Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 w-[90vw] max-w-[1100px] h-[320px] sm:h-[420px] rounded-full bg-gradient-to-r from-[#0554F4]/15 via-[#0EA5E9]/15 to-[#0554F4]/10 blur-3xl"
        />

        <div className="relative z-10 w-full mx-auto space-y-6 sm:space-y-8 min-w-0">
          <div className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 rounded-full bg-blue-100/80 text-[#041F56] text-[11px] sm:text-xs lg:text-sm font-bold tracking-wide shadow-2xs border border-blue-200 max-w-full">
            <ShieldCheck className="w-4 h-4 text-[#0554F4] shrink-0" />
            <span className="truncate">
              Enterprise Retail, Wholesale &amp; Supermarket Operating System for Kenya
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl 2xl:text-[5.25rem] font-black tracking-tight leading-[1.08] text-[#041F56] max-w-6xl mx-auto">
            Intelligent Supermarket &amp;{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0554F4] to-[#0EA5E9]">
              Wholesale POS Platform
            </span>
          </h1>

          <p className="text-slate-600 text-sm sm:text-base md:text-lg lg:text-xl 2xl:text-2xl max-w-5xl mx-auto font-medium leading-relaxed">
            Unify high-speed barcode checkout, multi-branch warehouse inventory, wholesale tier pricing, M-Pesa Daraja settlements, and KRA eTIMS fiscal compliance in one real-time platform.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 sm:gap-4 pt-1 sm:pt-2 max-w-xl sm:max-w-none mx-auto">
            <Link
              href="/register"
              className="w-full sm:w-auto px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-lg shadow-blue-600/20 inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap"
            >
              <span>Launch Your Store Workspace</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
            <Link
              href="/features"
              className="w-full sm:w-auto px-7 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-[#041F56] bg-white hover:bg-blue-50/70 border border-blue-200 rounded-xl shadow-2xs inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
            >
              Explore Platform Modules
            </Link>
          </div>

          {/* Edge-to-Edge POS Terminal Showcase */}
          <div className="pt-5 sm:pt-8 lg:pt-10 w-full mx-auto min-w-0">
            <div className="relative rounded-2xl sm:rounded-3xl p-2 sm:p-3 lg:p-4 bg-white/85 backdrop-blur-xs border border-blue-200/80 shadow-2xl shadow-blue-950/15 w-full">
              <div className="overflow-hidden rounded-xl sm:rounded-2xl bg-[#041F56] w-full aspect-[16/9] sm:aspect-[21/10] lg:aspect-[2.15/1]">
                <img
                  src="/sokopoint-pos-hero.jpg"
                  alt="SokoPoint POS terminal displaying Executive Overview dashboard with barcode scanner and M-Pesa payment terminal"
                  className="w-full h-full object-cover object-center block"
                />
              </div>
            </div>

            <div className="mt-4 sm:mt-5 inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-white border border-blue-100 shadow-2xs max-w-full">
              <Sparkles className="w-4 h-4 text-[#0554F4] shrink-0" />
              <p className="text-xs sm:text-sm lg:text-base font-semibold tracking-wide text-[#041F56]">
                Sell Smarter with{' '}
                <span className="font-extrabold text-[#0554F4]">SokoPoint-POS</span> by{' '}
                <span className="font-bold text-[#041F56]">Mavora Technologies</span>
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Core Capabilities Section — Edge-to-Edge */}
      <section
        id="features"
        className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20 lg:py-24 bg-[#F4F7FB] border-t border-blue-100/80"
      >
        <div className="w-full space-y-10 sm:space-y-12 lg:space-y-14 min-w-0">
          <div className="text-center space-y-3 sm:space-y-4 w-full">
            <span className="inline-block text-xs font-black tracking-[0.2em] text-[#0554F4] uppercase">
              Unified Commerce Engine
            </span>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#041F56]">
              What SokoPoint POS Covers
            </h2>
            <p className="text-slate-600 text-sm sm:text-base lg:text-lg max-w-4xl mx-auto">
              Built for high-volume supermarket lanes, mini-marts, and bulk cash-and-carry wholesale depots.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 w-full">
            <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border border-blue-100 shadow-xs hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col justify-between group min-w-0">
              <div className="space-y-4 sm:space-y-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center border border-blue-200 group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                  <Zap className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041F56]">
                  Lightning-Fast Checkout Tills
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Scan barcodes in milliseconds and settle carts with M-Pesa STK Push, cash, card, split tenders, or approved B2B customer credit—complete with instant 80mm thermal receipts.
                </p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border border-blue-100 shadow-xs hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col justify-between group min-w-0">
              <div className="space-y-4 sm:space-y-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-50 text-[#0EA5E9] flex items-center justify-center border border-sky-200 group-hover:bg-[#0EA5E9] group-hover:text-white transition-all">
                  <Boxes className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041F56]">
                  Multi-Warehouse &amp; SKU Control
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Track stock levels across branches and central depots in real time. Manage carton-to-piece unit conversions, supplier purchase orders, shrinkage logs, and automated par-level reorder alerts.
                </p>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl border border-blue-100 shadow-xs hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col justify-between group min-w-0">
              <div className="space-y-4 sm:space-y-5">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center border border-blue-200 group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                  <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041F56]">
                  Executive Telemetry &amp; Audit Ledger
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                  Monitor gross margin per SKU, blind cashier shift variance, treasury AR/AP clearing, and an immutable append-only audit trail across every branch.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section — Edge-to-Edge */}
      <section
        id="about"
        className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20 lg:py-24 bg-white border-t border-blue-100/80"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center min-w-0">
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 min-w-0">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-[#0554F4] text-xs sm:text-sm font-bold border border-blue-200">
              <Store className="w-4 h-4 shrink-0" />
              <span>About SokoPoint POS</span>
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-[#041F56] tracking-tight leading-tight">
              Powering Kenyan Retail Chains &amp; Wholesale Distributors
            </h2>
            <p className="text-slate-600 text-sm sm:text-base lg:text-lg leading-relaxed">
              Engineered by <strong className="text-[#041F56]">Mavora Technologies Ltd</strong> in Kilimani, Nairobi, SokoPoint POS eliminates stock shrinkage, manual ledger errors, and slow checkout queues. Every tenant operates in a strictly isolated cloud workspace with real-time branch synchronization.
            </p>
          </div>

          <div className="lg:col-span-6 bg-gradient-to-br from-[#EFF6FF] to-[#E0F2FE] p-6 sm:p-8 lg:p-12 rounded-2xl sm:rounded-3xl border border-blue-200/80 shadow-md space-y-5 sm:space-y-6 min-w-0">
            <h3 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-[#041F56]">
              Why Retail &amp; Wholesale Leaders Choose Us
            </h3>
            <ul className="space-y-4 sm:space-y-5 text-sm sm:text-base text-slate-700 font-medium">
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#0554F4] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span>
                  Dual retail &amp; wholesale pricing tiers with bulk volume discounts and B2B quotations.
                </span>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#0554F4] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span>
                  KRA eTIMS &amp; VAT (16%) ready tax invoices, cash shift drift alerts, and general ledger journals.
                </span>
              </li>
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#0554F4] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span>
                  Role-based access control for Cashiers, Branch Managers, Storekeepers, and Accountants.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Contact Section — Edge-to-Edge */}
      <section
        id="contact"
        className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-14 sm:py-20 lg:py-24 bg-[#F4F7FB] border-t border-blue-100/80"
      >
        <div className="w-full space-y-10 sm:space-y-12 text-center min-w-0">
          <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-[#041F56] tracking-tight">
              Get in Touch with Mavora Technologies
            </h2>
            <p className="text-slate-600 text-sm sm:text-base lg:text-lg max-w-3xl mx-auto">
              Ready to modernize your supermarket, mini-mart, or wholesale depot? Reach our Kilimani team for onboarding, hardware procurement, or custom ERP deployment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 lg:gap-8 w-full min-w-0">
            <a
              href="tel:+254795707823"
              className="bg-white hover:border-[#0554F4] border border-blue-100 p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center text-center transition-all shadow-xs hover:shadow-lg group min-w-0"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50 text-[#0554F4] flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                <Phone className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Call / WhatsApp Sales
              </span>
              <span className="text-base sm:text-lg lg:text-xl font-extrabold text-[#041F56]">
                +254 (0) 795 707 823
              </span>
            </a>

            <a
              href="mailto:info@mavoratechnologies.com"
              className="bg-white hover:border-[#0554F4] border border-blue-100 p-6 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center text-center transition-all shadow-xs hover:shadow-lg group min-w-0"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-50 text-[#0EA5E9] flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-[#0EA5E9] group-hover:text-white transition-all">
                <Mail className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Email Enterprise Support
              </span>
              <span className="text-base sm:text-lg lg:text-xl font-extrabold text-[#041F56] break-all">
                info@mavoratechnologies.com
              </span>
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}