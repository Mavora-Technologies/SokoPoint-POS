'use client';

import Link from 'next/link';
import {
  MonitorSmartphone,
  Tags,
  Smartphone,
  Boxes,
  Building2,
  BarChart3,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const CORE_MODULES = [
  {
    icon: MonitorSmartphone,
    title: 'High-Speed Touch & Barcode POS',
    description:
      'Sub-second barcode scanning, customizable quick-sell product grids, held-cart suspension, and resilient checkout engineered for peak supermarket rush hours.',
  },
  {
    icon: Tags,
    title: 'Wholesale Tier Pricing & B2B Quotes',
    description:
      'Switch seamlessly between retail shelf prices and bulk carton/tier pricing. Convert wholesale quotations into tax invoices and manage approved trade credit limits.',
  },
  {
    icon: Smartphone,
    title: 'M-Pesa Daraja & Multi-Tender Clearing',
    description:
      'Native M-Pesa STK Push, Till/Paybill reconciliation, card terminals, and split-tender payments verified directly on the cashier screen.',
  },
  {
    icon: Boxes,
    title: 'Real-Time Inventory & Supplier Procurement',
    description:
      'Automatic stock deduction on every sale, supplier purchase orders, goods received notes (GRN), shrinkage write-offs, and automated par-level reorder warnings.',
  },
  {
    icon: Building2,
    title: 'Multi-Branch & Depot Topology',
    description:
      'Control multiple supermarkets, express outlets, and central warehouses from one HQ dashboard—with inter-branch stock transfers and isolated branch reporting.',
  },
  {
    icon: BarChart3,
    title: 'Gross Margin, AI Copilot & Audit Logs',
    description:
      'Track SKU profitability matrices (Stars, Plowhorses, Puzzles, Dogs), blind cashier till variance, KRA eTIMS VAT exports, and full system audit trails.',
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen w-full flex flex-col bg-white font-sans text-slate-900 overflow-x-hidden">
      <Navbar />

      {/* Top Hero Section */}
      <main className="w-full flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-16 sm:py-24 lg:py-28 bg-gradient-to-b from-[#EFF6FF] to-white space-y-8">
        <div className="space-y-4 max-w-5xl mx-auto">
          <span className="text-xs font-black tracking-[0.2em] text-[#0554F4] uppercase">
            Platform Capabilities
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
            <span className="text-[#041F56]">Engineered for Complete</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0554F4] to-[#0EA5E9]">
              Retail &amp; Wholesale Control
            </span>
          </h1>
          <p className="text-base sm:text-lg lg:text-xl text-slate-600 max-w-3xl mx-auto pt-2 font-medium leading-relaxed">
            Discover how SokoPoint unifies checkout lanes, bulk wholesale billing, warehouse procurement, M-Pesa collections, and multi-branch accounting into a single cloud platform.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4 pt-2 w-full sm:w-auto justify-center">
          <Link
            href="/register"
            className="w-full sm:w-auto px-8 py-3.5 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-md shadow-blue-600/20 transition-all text-center"
          >
            Start Free Trial
          </Link>
          <Link
            href="/pricing"
            className="w-full sm:w-auto px-8 py-3.5 text-sm sm:text-base font-bold text-[#041F56] bg-white border border-blue-200 hover:bg-blue-50/70 rounded-xl shadow-xs transition-all text-center"
          >
            View Pricing Plans
          </Link>
        </div>
      </main>

      {/* Feature Grid Section — Edge-to-Edge */}
      <section className="w-full bg-[#F4F7FB] px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-16 sm:py-24 border-t border-blue-100/80">
        <div className="w-full space-y-12 lg:space-y-16">
          <div className="text-center space-y-3 max-w-4xl mx-auto">
            <span className="text-xs font-black tracking-[0.2em] text-[#0554F4] uppercase">
              Core Modules
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#041F56]">
              Built for the Realities of Kenyan Commerce
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 w-full">
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="bg-white p-7 sm:p-8 lg:p-9 rounded-3xl shadow-sm border border-blue-100 hover:shadow-xl hover:border-[#0554F4] transition-all flex flex-col group"
                >
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-6 border border-blue-200 text-[#0554F4] group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#041F56] mb-2.5">
                    {mod.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed font-medium">
                    {mod.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bottom Edge-to-Edge CTA Banner */}
          <div className="w-full bg-white rounded-3xl p-8 sm:p-10 lg:p-14 shadow-md border border-blue-100 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl text-center md:text-left">
              <span className="bg-blue-50 text-[#0554F4] border border-blue-200 text-[10px] font-black tracking-widest uppercase px-3 py-1.5 rounded-full inline-block">
                Get Started Today
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-[#041F56]">
                Ready to Experience SokoPoint in Action?
              </h3>
              <p className="text-sm sm:text-base text-slate-600 font-medium">
                Contact our Kilimani team or schedule a personalized walkthrough to see how SokoPoint streamlines supermarket and wholesale operations.
              </p>
            </div>
            <div className="shrink-0 w-full md:w-auto">
              <Link
                href="/#contact"
                className="w-full md:w-auto px-8 py-4 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-lg shadow-blue-600/20 transition-all inline-block text-center"
              >
                Contact Sales Team
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}