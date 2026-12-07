import { motion } from 'framer-motion';
import {
  Scissors,
  TrendingUp,
  Package,
  ClipboardList,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Boxes,
  Layers,
  Sparkles
} from 'lucide-react';

export default function DashboardPreview() {
  return (
    <div className="relative w-full max-w-2xl mx-auto lg:max-w-none">
      {/* Background Soft Glow */}
      <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-[#047857]/30 via-[#10B981]/20 to-emerald-500/10 blur-2xl opacity-75" />

      {/* Main ERP Interface Mockup Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="relative rounded-2xl border border-slate-700/60 bg-[#0B1220]/95 p-4 sm:p-5 shadow-2xl backdrop-blur-xl text-slate-100 overflow-hidden"
      >
        {/* Top Product Preview Label */}
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-tr from-[#047857] to-[#10B981] text-white">
              <Scissors size={12} className="rotate-45" />
            </div>
            <span className="font-display text-xs font-black tracking-wider text-white uppercase">
              PATEX ERP <span className="text-[#10B981] text-[10px] ml-1 font-mono">[PRODUCT PREVIEW]</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono font-medium text-slate-400">Live Stock Engine</span>
          </div>
        </div>

        {/* Top Metric Cards Grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {/* Metric 1 */}
          <div className="rounded-xl border border-slate-800 bg-[#101828]/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Available Stock</span>
              <Package size={13} className="text-[#10B981]" />
            </div>
            <div className="text-sm sm:text-base font-black text-white font-mono">14,280 <span className="text-[10px] font-normal text-slate-400">dz</span></div>
            <div className="flex items-center gap-1 mt-0.5 text-[10px] font-bold text-emerald-400">
              <TrendingUp size={10} />
              <span>+12.4% vs last week</span>
            </div>
          </div>

          {/* Metric 2 */}
          <div className="rounded-xl border border-slate-800 bg-[#101828]/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Pending Orders</span>
              <ClipboardList size={13} className="text-emerald-400" />
            </div>
            <div className="text-sm sm:text-base font-black text-white font-mono">3,450 <span className="text-[10px] font-normal text-slate-400">dz</span></div>
            <div className="text-[10px] font-bold text-slate-400 mt-0.5">
              8 Active Wholesale Orders
            </div>
          </div>

          {/* Metric 3 */}
          <div className="rounded-xl border border-slate-800 bg-[#101828]/80 p-2.5 sm:p-3">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider">Sales Overview</span>
              <ArrowUpRight size={13} className="text-emerald-400" />
            </div>
            <div className="text-sm sm:text-base font-black text-white font-mono">₹48.2L <span className="text-[10px] font-normal text-slate-400">MTD</span></div>
            <div className="text-[10px] font-bold text-emerald-400 mt-0.5">
              98.2% Fulfilment Rate
            </div>
          </div>
        </div>

        {/* Center Grid: Stock Movement Chart + Low Stock Alert */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          {/* Stock Movement Visual Chart */}
          <div className="sm:col-span-2 rounded-xl border border-slate-800 bg-[#101828]/90 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-200">Stock Movement & Dispatches (Dozens)</span>
              <span className="text-[9px] font-mono text-slate-400">Weekly Throughput</span>
            </div>
            {/* SVG Bar / Line Chart */}
            <div className="h-28 w-full flex items-end justify-between gap-1.5 pt-2 px-1">
              {[
                { day: 'Mon', in: 60, out: 40 },
                { day: 'Tue', in: 85, out: 70 },
                { day: 'Wed', in: 45, out: 90 },
                { day: 'Thu', in: 95, out: 65 },
                { day: 'Fri', in: 110, out: 85 },
                { day: 'Sat', in: 75, out: 95 }
              ].map((item, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex items-end justify-center gap-1 h-20">
                    <div
                      style={{ height: `${item.in}%` }}
                      className="w-1.5 sm:w-2.5 rounded-t bg-[#047857]"
                      title={`Inward: ${item.in} dz`}
                    />
                    <div
                      style={{ height: `${item.out}%` }}
                      className="w-1.5 sm:w-2.5 rounded-t bg-[#10B981]"
                      title={`Dispatch: ${item.out} dz`}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-slate-400">{item.day}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#047857]" /> Inward GRN
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Dispatched Stock
              </span>
            </div>
          </div>

          {/* Right Column: Low Stock Notification Box */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-amber-400 mb-2">
                <AlertTriangle size={14} />
                <span className="text-[11px] font-extrabold uppercase">Low Stock Signal</span>
              </div>
              <p className="text-xs font-bold text-slate-100 mb-1">
                Classic Men's Trunk — XL
              </p>
              <p className="text-[11px] text-slate-300 leading-tight">
                Current: <span className="font-mono font-bold text-amber-300">42 dz</span> (Reorder threshold: 100 dz).
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-amber-500/20 text-[10px] font-bold text-amber-300">
              Action: Create Stitching Batch →
            </div>
          </div>
        </div>

        {/* Recent Transactions Table Preview */}
        <div className="rounded-xl border border-slate-800 bg-[#101828]/80 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-200">Recent Wholesale Activity</span>
            <span className="text-[9px] font-mono text-slate-400">Auto-updated</span>
          </div>
          <div className="space-y-1.5">
            {[
              { code: 'ORD-2026-88', client: 'Apex Innerwear Wholesale', qty: '450 dz', status: 'Dispatched', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
              { code: 'GRN-2026-14', client: 'Client Cutting Section A', qty: '800 dz', status: 'Stock Inward', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
              { code: 'BAT-2026-09', client: 'Stitching Floor #2 (Ramesh)', qty: '300 dz', status: 'In Stitching', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' }
            ].map((tx, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs py-1.5 px-2 rounded-lg bg-[#0B1220]/60 border border-slate-800/50">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold text-slate-300">{tx.code}</span>
                  <span className="text-slate-300 text-[11px] font-medium hidden sm:inline">{tx.client}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-slate-200">{tx.qty}</span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${tx.color}`}>
                    {tx.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Garments-Inspired Supporting Accent Card */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="hidden md:flex absolute -bottom-6 -right-6 z-20 items-center gap-3 rounded-2xl border border-slate-700 bg-[#101828]/95 p-3.5 shadow-2xl backdrop-blur-md max-w-xs"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-[#10B981] border border-slate-700">
          <Boxes size={20} />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-white">Innerwear & Textile Specific</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          </div>
          <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
            Tracks per-dozen packaging, sizes (S-3XL), colors, and fabric receipts natively.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
