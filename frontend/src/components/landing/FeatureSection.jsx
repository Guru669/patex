import { motion } from 'framer-motion';
import {
  Boxes,
  ClipboardList,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  TrendingUp,
  PackageCheck,
  ChevronRight,
  Layers
} from 'lucide-react';

export default function FeatureSection() {
  return (
    <section id="features" className="py-24 bg-[#F5F7FA] text-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-block rounded-full bg-[#0F766E]/10 px-3.5 py-1 text-xs font-extrabold tracking-widest text-[#0F766E] uppercase border border-[#0F766E]/20">
            ONE WORKSPACE. COMPLETE VISIBILITY.
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
            Every operation. One clear picture.
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Bring the essential parts of your wholesale business together in a single, organised workspace.
          </p>
        </div>

        {/* Feature 1 — Smart Inventory (Light Card / Dark Contrast Grid) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xl">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F766E]/10 text-[#0F766E] font-bold">
              <Boxes size={24} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Feature 01 — Smart Inventory
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Know your stock. Make better decisions.
            </h3>
            <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
              Manage products, sizes, colours, brands, packaging and stock movements with accurate quantities.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm font-semibold text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F766E]" />
                <span>Multi-variant tracking by Size (S to 3XL) & Colour</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F766E]" />
                <span>Dual quantity display (Dozens & Boxes/Packs)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F766E]" />
                <span>Real-time stock movement ledger & fabric balances</span>
              </li>
            </ul>
          </div>

          {/* Visual: Inventory Table Mockup */}
          <div className="lg:col-span-7 bg-[#0B1220] rounded-2xl p-4 sm:p-6 text-slate-100 border border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-[#14B8A6]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Live Stock Register
                </span>
              </div>
              <span className="text-[10px] font-mono bg-[#14B8A6]/15 text-[#14B8A6] px-2 py-0.5 rounded border border-[#14B8A6]/30 font-bold">
                7 Product Lines Active
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-2 px-2">Product Name</th>
                    <th className="py-2 px-2">Variant</th>
                    <th className="py-2 px-2 text-right">Avail. (dz)</th>
                    <th className="py-2 px-2 text-right">Boxes</th>
                    <th className="py-2 px-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                  <tr>
                    <td className="py-2.5 px-2 font-sans font-bold text-white">PATEX Mens Premium Trunk</td>
                    <td className="py-2.5 px-2 text-slate-400">Navy / L</td>
                    <td className="py-2.5 px-2 text-right font-bold text-emerald-400">1,250 dz</td>
                    <td className="py-2.5 px-2 text-right text-slate-300">125 bxs</td>
                    <td className="py-2.5 px-2 text-center">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        In Stock
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-2 font-sans font-bold text-white">PATEX Classic Brief 100% Cotton</td>
                    <td className="py-2.5 px-2 text-slate-400">White / XL</td>
                    <td className="py-2.5 px-2 text-right font-bold text-amber-400">85 dz</td>
                    <td className="py-2.5 px-2 text-right text-slate-300">8 bxs</td>
                    <td className="py-2.5 px-2 text-center">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                        Low Stock
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-2 font-sans font-bold text-white">PATEX Ribbed Trunk Export</td>
                    <td className="py-2.5 px-2 text-slate-400">Black / M</td>
                    <td className="py-2.5 px-2 text-right font-bold text-emerald-400">2,400 dz</td>
                    <td className="py-2.5 px-2 text-right text-slate-300">240 bxs</td>
                    <td className="py-2.5 px-2 text-center">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        In Stock
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Feature 2 — Order Management (Dark Navy Card Block) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-[#0B1220] rounded-3xl p-6 sm:p-10 border border-slate-800 text-white shadow-2xl">
          {/* Visual First on Desktop */}
          <div className="lg:col-span-7 lg:order-1 order-2 bg-[#101828] rounded-2xl p-4 sm:p-6 border border-slate-800 shadow-xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ClipboardList size={16} className="text-[#14B8A6]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Order Tracking Matrix
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                Order #ORD-2026-402
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[#0B1220] border border-slate-800">
                <div>
                  <p className="text-xs font-bold text-white">Royal Garments Wholesale Co.</p>
                  <p className="text-[11px] text-slate-400">Target Delivery: 15 Oct 2026</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Partial Dispatch
                  </span>
                </div>
              </div>

              {/* Progress visual bar */}
              <div className="p-3.5 rounded-xl bg-[#0B1220] border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Total Requested: <strong className="text-white">1,000 dz</strong></span>
                  <span className="text-emerald-400 font-bold">Dispatched: 750 dz (75%)</span>
                  <span className="text-amber-400 font-bold">Pending: 250 dz</span>
                </div>
                <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
                  <div className="h-full bg-gradient-to-r from-[#0F766E] to-[#14B8A6]" style={{ width: '75%' }} />
                  <div className="h-full bg-amber-500/40" style={{ width: '25%' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:order-2 order-1 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14B8A6]/10 text-[#14B8A6] font-bold">
              <ClipboardList size={24} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#14B8A6]">
              Feature 02 — Order Management
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight">
              From order received to order fulfilled.
            </h3>
            <p className="text-slate-300 leading-relaxed text-sm sm:text-base">
              Track requested quantities, dispatches, remaining demand and due dates without losing visibility.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm font-semibold text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#14B8A6]" />
                <span>Automatic remaining demand calculation upon dispatch</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#14B8A6]" />
                <span>Multi-size & color itemized breakdown per order</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#14B8A6]" />
                <span>Instant dispatch challan & packing slip generation</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Feature 3 — Business Intelligence (Light Card Block) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-xl">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F766E]/10 text-[#0F766E] font-bold">
              <Sparkles size={24} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Feature 03 — Business Intelligence
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Turn daily operations into useful insights.
            </h3>
            <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
              Surface low-stock products, overdue orders, inventory discrepancies and outstanding balances.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm font-semibold text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F766E]" />
                <span>Proactive reorder alerts before stockouts occur</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F766E]" />
                <span>Client payment aging & receivables tracking</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 size={16} className="text-[#0F766E]" />
                <span>Stitching workforce efficiency & batch yield reports</span>
              </li>
            </ul>
          </div>

          {/* Visual: Analytics & Insights UI Mockup */}
          <div className="lg:col-span-7 bg-[#0B1220] rounded-2xl p-4 sm:p-6 text-slate-100 border border-slate-800 shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <BarChart3 size={16} className="text-[#14B8A6]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Operational Insight Signals
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Real-Time Monitor</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#101828] border border-amber-500/30">
                <span className="text-[9px] font-bold uppercase tracking-wider text-amber-400 px-1.5 py-0.5 rounded bg-amber-500/10">
                  Stock Alert
                </span>
                <p className="text-xs font-bold text-white mt-1">2 Product Variants Low</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Below threshold of 100 dz.</p>
              </div>

              <div className="p-3 rounded-xl bg-[#101828] border border-emerald-500/30">
                <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 px-1.5 py-0.5 rounded bg-emerald-500/10">
                  Order Fulfilment
                </span>
                <p className="text-xs font-bold text-white mt-1">3 Orders Pending Dispatch</p>
                <p className="text-[11px] text-slate-400 mt-0.5">850 dz total ready in packing.</p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
