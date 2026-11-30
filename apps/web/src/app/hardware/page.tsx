'use client';

import Link from 'next/link';
import { Monitor, Printer, ScanBarcode, Landmark, Check } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const HARDWARE_BUNDLES = [
  {
    icon: Monitor,
    title: 'Touch POS Terminal',
    description:
      'Industrial 15-inch capacitive touchscreen terminal engineered for high-throughput supermarket lanes and wholesale counters.',
    specs: ['Splash- and dust-resistant front bezel', 'Dual-screen customer pole/display option'],
  },
  {
    icon: ScanBarcode,
    title: '2D Omnidirectional Barcode Scanners',
    description:
      'Hands-free desktop and wireless handheld barcode readers for rapid SKU scanning, carton labels, and mobile QR vouchers.',
    specs: ['Instant 1D/2D & damaged barcode decoding', 'USB & Bluetooth plug-and-play setup'],
  },
  {
    icon: Printer,
    title: 'Thermal Receipt & Barcode Printers',
    description:
      'High-speed 80mm thermal receipt printers and adhesive shelf-label printers for crisp KRA eTIMS QR receipts and price tags.',
    specs: ['Ethernet, USB, & Wi-Fi connectivity', 'Auto-cutter with audible cash-out alert'],
  },
  {
    icon: Landmark,
    title: 'Heavy-Duty Steel Cash Drawers',
    description:
      'Reinforced cash drawers with RJ11/12 printer kick interfaces for secure cashier shift custody and till reconciliation.',
    specs: ['5 bill slots & 8 removable coin compartments', '3-position key lock security'],
  },
];

export default function HardwarePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white font-sans text-gray-900">
      <Navbar />

      {/* Top Hero Section */}
      <section className="w-full flex flex-col items-center justify-center text-center px-6 lg:px-16 pt-20 pb-16 lg:pt-28 lg:pb-24 space-y-8">
        <div className="space-y-4 max-w-4xl mx-auto">
          <span className="text-xs font-black tracking-[0.2em] text-[#00c6b5] uppercase">
            Reliable Retail Hardware &amp; Procurement
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
            <span className="text-[#071321]">Enterprise-Grade POS Hardware &amp;</span>
            <br />
            <span className="text-[#00a3ff]">Peripherals for Kenya</span>
          </h1>
          <p className="text-lg lg:text-xl text-[#2d7f8d] max-w-3xl mx-auto pt-4 font-medium leading-relaxed">
            Equip your supermarket, mini-mart, or wholesale depot with high-speed touch terminals, 2D barcode scanners, thermal receipt printers, and heavy-duty cash drawers.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
          <Link
            href="/#contact"
            className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] rounded-lg shadow-md transition-colors"
          >
            Request Hardware Quote
          </Link>
          <Link
            href="/pricing"
            className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold text-[#071321] bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-lg shadow-sm transition-all"
          >
            View Software Plans
          </Link>
        </div>
      </section>

      {/* Dark Navy Procurement Section */}
      <section className="w-full bg-[#071321] px-6 lg:px-16 py-20 lg:py-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div className="space-y-6">
            <div className="inline-block px-3 py-1.5 bg-[#0a1e35] text-[#00c6b5] text-xs font-bold rounded border border-[#00c6b5]/30">
              Full-Service Procurement &amp; Outsourcing
            </div>
            <h2 className="text-3xl lg:text-4xl font-black text-white leading-tight">
              We Source, Configure &amp; Install Custom POS Hardware For You
            </h2>
            <p className="text-slate-300 text-[15px] leading-relaxed">
              Skip vendor guesswork and driver compatibility headaches. Mavora Technologies sources, imports, stress-tests, and pre-configures all POS terminals, barcode scanners, label printers, and network hardware tailored to your store footprint.
            </p>
          </div>

          <div className="space-y-4">
            {[
              'Direct Vendor Sourcing & Bulk Outlet Discounts',
              'Pre-Configured with SokoPoint POS & Quality Tested',
              'On-Site Lane Setup & Cashier Training Across Kenya',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-4 bg-[#112338] border border-[#1e3a5f] p-4 rounded-xl"
              >
                <div className="w-6 h-6 rounded bg-[#00c6b5] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 text-white stroke-[3]" />
                </div>
                <span className="text-white text-sm font-bold">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hardware Bundles Grid */}
      <section className="w-full bg-[#f8f9fc] px-6 lg:px-16 py-20 lg:py-24">
        <div className="max-w-7xl mx-auto space-y-12">
          <h2 className="text-3xl lg:text-4xl font-black text-[#071321] text-center">
            Recommended POS Hardware Bundles
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
            {HARDWARE_BUNDLES.map((bundle) => {
              const Icon = bundle.icon;
              return (
                <div
                  key={bundle.title}
                  className="bg-white rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-gray-100 flex flex-col hover:shadow-lg transition-shadow"
                >
                  <div className="p-7 flex-1">
                    <div className="w-12 h-12 bg-[#eef5ff] rounded-xl flex items-center justify-center mb-6 border border-[#d6e6ff]">
                      <Icon className="w-6 h-6 text-[#0052FF]" />
                    </div>
                    <h3 className="text-lg font-bold text-[#071321] mb-3">{bundle.title}</h3>
                    <p className="text-[13px] text-[#2d7f8d] leading-relaxed mb-6 font-medium">
                      {bundle.description}
                    </p>
                    <ul className="space-y-2 mb-4">
                      {bundle.specs.map((spec) => (
                        <li
                          key={spec}
                          className="flex items-start gap-2 text-[12.5px] text-gray-600 font-medium"
                        >
                          <span className="text-[#00c6b5] font-bold mt-0.5">&#10003;</span> {spec}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="px-7 py-4 border-t border-gray-100 bg-gray-50/50 rounded-b-2xl">
                    <span className="text-[10px] font-black tracking-widest text-[#2d7f8d] uppercase">
                      IN STOCK / SOURCED ON DEMAND
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA Banner */}
          <div className="mt-20 bg-white rounded-3xl p-8 lg:p-12 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl text-center md:text-left">
              <span className="bg-[#eef5ff] text-[#0052FF] text-[10px] font-black tracking-widest uppercase px-3 py-1.5 rounded-full">
                Hardware Solutions
              </span>
              <h3 className="text-2xl lg:text-3xl font-black text-[#071321]">
                Need Us to Handle Your Hardware Procurement?
              </h3>
              <p className="text-sm text-[#2d7f8d] font-medium">
                Share the number of checkout lanes and warehouse stations you operate. We will supply, pre-configure, and install everything on-site.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                href="/#contact"
                className="px-8 py-3.5 text-sm font-bold text-white bg-[#0052FF] hover:bg-[#0043ce] rounded-xl shadow-lg transition-colors inline-block"
              >
                Request Procurement Brief
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}