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
    <div className="min-h-screen w-full flex flex-col bg-white font-sans text-slate-900 overflow-x-hidden">
      <Navbar />

      {/* Top Hero Section */}
      <section className="w-full flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-16 sm:py-24 lg:py-28 bg-gradient-to-b from-[#EFF6FF] to-white space-y-8">
        <div className="space-y-4 max-w-5xl mx-auto">
          <span className="text-xs font-black tracking-[0.2em] text-[#0554F4] uppercase">
            Reliable Retail Hardware &amp; Procurement
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
            <span className="text-[#041F56]">Enterprise-Grade POS Hardware &amp;</span>
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0554F4] to-[#0EA5E9]">
              Peripherals for Kenya
            </span>
          </h1>
          <p className="text-base sm:text-lg lg:text-xl text-slate-600 max-w-3xl mx-auto pt-2 font-medium leading-relaxed">
            Equip your supermarket, mini-mart, or wholesale depot with high-speed touch terminals, 2D barcode scanners, thermal receipt printers, and heavy-duty cash drawers.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4 pt-2 w-full sm:w-auto justify-center">
          <Link
            href="/#contact"
            className="w-full sm:w-auto px-8 py-3.5 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-md shadow-blue-600/20 transition-all text-center"
          >
            Request Hardware Quote
          </Link>
          <Link
            href="/pricing"
            className="w-full sm:w-auto px-8 py-3.5 text-sm sm:text-base font-bold text-[#041F56] bg-white border border-blue-200 hover:bg-blue-50/70 rounded-xl shadow-xs transition-all text-center"
          >
            View Software Plans
          </Link>
        </div>
      </section>

      {/* Deep Navy Procurement Section — Edge-to-Edge */}
      <section className="w-full bg-[#041F56] px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-16 sm:py-24">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="space-y-6">
            <div className="inline-block px-3.5 py-1.5 bg-blue-950/90 text-sky-400 text-xs font-bold rounded-lg border border-sky-400/30">
              Full-Service Procurement &amp; Outsourcing
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
              We Source, Configure &amp; Install Custom POS Hardware For You
            </h2>
            <p className="text-blue-100/80 text-sm sm:text-base leading-relaxed">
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
                className="flex items-center gap-4 bg-[#0B2B6B] border border-blue-800/80 p-4 sm:p-5 rounded-2xl"
              >
                <div className="w-7 h-7 rounded-lg bg-[#0554F4] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 text-white stroke-[3]" />
                </div>
                <span className="text-white text-sm sm:text-base font-bold">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hardware Bundles Grid — Edge-to-Edge */}
      <section className="w-full bg-[#F4F7FB] px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-20 py-16 sm:py-24">
        <div className="w-full space-y-12 lg:space-y-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#041F56] text-center">
            Recommended POS Hardware Bundles
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 w-full">
            {HARDWARE_BUNDLES.map((bundle) => {
              const Icon = bundle.icon;
              return (
                <div
                  key={bundle.title}
                  className="bg-white rounded-3xl shadow-sm border border-blue-100 flex flex-col hover:shadow-xl hover:border-[#0554F4] transition-all group"
                >
                  <div className="p-7 flex-1 flex flex-col">
                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-6 border border-blue-200 text-[#0554F4] group-hover:bg-[#0554F4] group-hover:text-white transition-all">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#041F56] mb-3">{bundle.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-6 font-medium flex-1">
                      {bundle.description}
                    </p>
                    <ul className="space-y-2.5">
                      {bundle.specs.map((spec) => (
                        <li
                          key={spec}
                          className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-600 font-medium"
                        >
                          <span className="text-[#0554F4] font-bold mt-0.5">&#10003;</span> {spec}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="px-7 py-4 border-t border-blue-50 bg-blue-50/40 rounded-b-3xl">
                    <span className="text-[10px] font-black tracking-widest text-[#0554F4] uppercase">
                      IN STOCK / SOURCED ON DEMAND
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Edge-to-Edge CTA Banner */}
          <div className="w-full bg-white rounded-3xl p-8 sm:p-10 lg:p-14 shadow-md border border-blue-100 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl text-center md:text-left">
              <span className="bg-blue-50 text-[#0554F4] border border-blue-200 text-[10px] font-black tracking-widest uppercase px-3 py-1.5 rounded-full inline-block">
                Hardware Solutions
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-[#041F56]">
                Need Us to Handle Your Hardware Procurement?
              </h3>
              <p className="text-sm sm:text-base text-slate-600 font-medium">
                Share the number of checkout lanes and warehouse stations you operate. We will supply, pre-configure, and install everything on-site.
              </p>
            </div>
            <div className="shrink-0 w-full md:w-auto">
              <Link
                href="/#contact"
                className="w-full md:w-auto px-8 py-4 text-sm sm:text-base font-bold text-white bg-[#0554F4] hover:bg-[#0441c4] rounded-xl shadow-lg shadow-blue-600/20 transition-all inline-block text-center"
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