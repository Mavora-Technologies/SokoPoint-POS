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
    <div className="min-h-screen flex flex-col bg-white font-sans text-gray-900">
      <Navbar />

      {/* Top Hero Section */}
      <main className="w-full flex flex-col items-center justify-center text-center px-6 lg:px-16 py-20 lg:py-28 space-y-8">
        <div className="space-y-4 max-w-4xl mx-auto">
          <span className="text-xs font-black tracking-[0.2em] text-[#00c6b5] uppercase">
            Platform Capabilities
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
            <span className="text-[#071321]">Engineered for Complete</span>
            <br />
            <span className="text-[#00a3ff]">Retail &amp; Wholesale Control</span>
          </h1>
          <p className="text-lg lg:text-xl text-[#2d7f8d] max-w-3xl mx-auto pt-2 font-medium leading-relaxed">
            Discover how SokoPoint unifies checkout lanes, bulk wholesale billing, warehouse procurement, M-Pesa collections, and multi-branch accounting into a single cloud platform.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
          <Link
            href="/register"
            className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] rounded-lg shadow-md transition-colors"
          >
            Start Free Trial
          </Link>
          <Link
            href="/pricing"
            className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-[#071321] bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-lg shadow-sm transition-all"
          >
            View Pricing Plans
          </Link>
        </div>
      </main>

      {/* Feature Grid Section */}
      <section className="w-full bg-[#f8f9fc] px-6 lg:px-16 py-20 lg:py-28">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <span className="text-xs font-black tracking-[0.2em] text-[#00c6b5] uppercase">
              Core Modules
            </span>
            <h2 className="text-3xl lg:text-4xl font-black text-[#071321]">
              Built for the Realities of Kenyan Commerce
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 pt-8">
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="bg-white p-8 rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-gray-100 hover:shadow-lg transition-shadow"
                >
                  <div className="w-12 h-12 bg-[#eef5ff] rounded-xl flex items-center justify-center mb-6 border border-[#d6e6ff]">
                    <Icon className="w-6 h-6 text-[#0052FF]" />
                  </div>
                  <h3 className="text-[17px] font-bold text-[#071321] mb-2.5">{mod.title}</h3>
                  <p className="text-[13.5px] text-gray-500 leading-relaxed font-medium">
                    {mod.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA Banner */}
          <div className="mt-20 bg-white rounded-3xl p-8 lg:p-12 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl text-center md:text-left">
              <span className="bg-[#eef5ff] text-[#0052FF] text-[10px] font-black tracking-widest uppercase px-3 py-1.5 rounded-full">
                Get Started Today
              </span>
              <h3 className="text-2xl lg:text-3xl font-black text-[#071321]">
                Ready to Experience SokoPoint in Action?
              </h3>
              <p className="text-sm text-gray-500 font-medium">
                Contact our Kilimani team or schedule a personalized walkthrough to see how SokoPoint streamlines supermarket and wholesale operations.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                href="/#contact"
                className="px-8 py-3.5 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] rounded-xl shadow-lg transition-colors inline-block"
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