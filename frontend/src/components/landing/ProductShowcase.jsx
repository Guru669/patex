import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Boxes,
  PackageOpen,
  Warehouse,
  ClipboardList,
  Truck,
  FileText,
  Scissors,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Gauge,
  Sparkles
} from 'lucide-react';

export default function ProductShowcase() {
  const [activeTab, setActiveTab] = useState('inventory');

  const workflowSteps = [
    { id: 'products', name: 'PRODUCTS', icon: Boxes, label: '01. Products & Variants' },
    { id: 'inward', name: 'STOCK INWARD', icon: PackageOpen, label: '02. GRN Receipts' },
    { id: 'inventory', name: 'INVENTORY', icon: Warehouse, label: '03. On-Hand Inventory' },
    { id: 'orders', name: 'ORDERS', icon: ClipboardList, label: '04. Production Orders' },
    { id: 'dispatch', name: 'DISPATCH', icon: Truck, label: '05. Outbound Delivery' },
    { id: 'reports', name: 'REPORTS', icon: FileText, label: '06. Audit Reports' }
  ];

  return (
    <section id="showcase" className="py-24 bg-[#0B1220] text-white relative overflow-hidden border-t border-slate-800">
      {/* Background Subtle Gradient Glow */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[500px] bg-[#0F766E]/15 blur-[160px] rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-block rounded-full bg-[#14B8A6]/15 px-3.5 py-1 text-xs font-extrabold tracking-widest text-[#14B8A6] uppercase border border-[#14B8A6]/30">
            DESIGNED AROUND YOUR OPERATIONS
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
            Your entire wholesale workflow, connected.
          </h2>
          <p className="text-slate-300 text-base sm:text-lg font-normal">
            A single unified ledger where every physical transaction automatically flows into your stock and financial records.
          </p>
        </div>

        {/* Visual Workflow Sequence Strip */}
        <div className="bg-[#101828] rounded-2xl p-4 border border-slate-800/80 shadow-xl overflow-x-auto">
          <div className="flex items-center justify-between min-w-[700px] gap-2">
            {workflowSteps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.id} className="flex items-center gap-2 flex-1">
                  <button
                    onClick={() => setActiveTab(step.id)}
                    className={`flex-1 flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      activeTab === step.id
                        ? 'bg-gradient-to-r from-[#047857] to-[#10B981] border-emerald-400 text-white shadow-lg shadow-emerald-900/40'
                        : 'bg-[#0B1220] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <Icon size={16} className={activeTab === step.id ? 'text-white' : 'text-[#10B981]'} />
                    <span className="truncate">{step.name}</span>
                  </button>
                  {idx < workflowSteps.length - 1 && (
                    <ChevronRight size={16} className="text-slate-600 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Realistic ERP Interface Showcase Card */}
        <div className="bg-[#101828] rounded-3xl border border-slate-700/80 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[480px]">

          {/* Left Sidebar Mockup */}
          <div className="lg:col-span-3 bg-[#080C18] border-r border-slate-800 p-4 space-y-6 hidden lg:block">
            {/* Brand Logo */}
            <div className="flex items-center gap-2.5 px-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-[#047857] to-[#10B981] text-white">
                <Scissors size={16} className="rotate-45" />
              </div>
              <span className="font-display font-black text-white text-base tracking-tight">PATEX ERP</span>
            </div>

            {/* Sidebar Navigation Items */}
            <div className="space-y-1 text-xs font-semibold">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Operations Menu
              </p>
              {[
                { name: 'Dashboard', icon: Gauge, active: false },
                { name: 'Products & Sizes', icon: Boxes, active: activeTab === 'products' },
                { name: 'Goods Receipt (GRN)', icon: PackageOpen, active: activeTab === 'inward' },
                { name: 'Inventory Stock', icon: Warehouse, active: activeTab === 'inventory' },
                { name: 'Wholesale Orders', icon: ClipboardList, active: activeTab === 'orders' },
                { name: 'Outbound Dispatch', icon: Truck, active: activeTab === 'dispatch' },
                { name: 'Reports & Audits', icon: FileText, active: activeTab === 'reports' }
              ].map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border ${
                    item.active
                      ? 'bg-[#047857]/20 border-[#10B981]/40 text-white font-bold'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <item.icon size={15} className={item.active ? 'text-[#10B981]' : 'text-slate-400'} />
                  <span>{item.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Workspace Main Content */}
          <div className="lg:col-span-9 p-6 sm:p-8 flex flex-col justify-between bg-[#0D1527]">

            {/* Content header */}
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#10B981] uppercase tracking-wider">
                    MODULE PREVIEW
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white capitalize mt-0.5">
                    {activeTab === 'products' && 'Product Master & Sizes Catalog'}
                    {activeTab === 'inward' && 'Confirmed Goods Receipt Notes (GRN)'}
                    {activeTab === 'inventory' && 'On-Hand Stock & Fabric Ledger'}
                    {activeTab === 'orders' && 'Wholesale Orders & Demand Management'}
                    {activeTab === 'dispatch' && 'Outbound Dispatch & Challan Engine'}
                    {activeTab === 'reports' && 'Business Intelligence & Ledger Audits'}
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-400">
                  Live Operations Ready
                </span>
              </div>

              {/* Dynamic Workspace Mockup Data */}
              <div className="py-6 space-y-4">
                {activeTab === 'inventory' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-[#101828] border border-slate-800">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Total Accepted Stock</span>
                        <p className="text-xl font-black text-white font-mono mt-1">14,280 dz</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#101828] border border-slate-800">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Allocated to Orders</span>
                        <p className="text-xl font-black text-emerald-400 font-mono mt-1">3,450 dz</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#101828] border border-slate-800">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Free Physical Stock</span>
                        <p className="text-xl font-black text-emerald-400 font-mono mt-1">10,830 dz</p>
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#101828] border border-slate-800 text-xs text-slate-300">
                      <p className="font-bold text-white mb-1">Operational Rule:</p>
                      Physical stock balances update automatically when Goods Receipts are confirmed or Outbound Dispatches are recorded.
                    </div>
                  </div>
                )}

                {activeTab !== 'inventory' && (
                  <div className="p-6 rounded-2xl bg-[#101828] border border-slate-800 space-y-3">
                    <div className="flex items-center gap-3 text-[#10B981]">
                      <Sparkles size={20} />
                      <span className="font-bold text-sm text-white">Integrated Workflow Connected</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Every entry in the <strong className="text-white">{activeTab.toUpperCase()}</strong> module links directly into the system central database. No double data entry or manual reconciliations required.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Status Footnote */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Integrated Garments ERP Engine</span>
              <span className="font-mono text-[11px] text-[#10B981]">PATEX Core Architecture</span>
            </div>

          </div>

        </div>

        {/* Operational Business Logic Rules (Section Requirement) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
          <div className="p-5 rounded-2xl bg-[#101828] border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-[#10B981]">
              <CheckCircle2 size={18} />
              <h4 className="text-sm font-bold text-white">Confirmed Stock Receipts</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Recording an inward Goods Receipt Note (GRN) directly increases accepted physical stock.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#101828] border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 size={18} />
              <h4 className="text-sm font-bold text-white">Order Creation Safety</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Creating a customer order registers requested demand without prematurely deducting physical stock.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#101828] border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 size={18} />
              <h4 className="text-sm font-bold text-white">Dispatch Deductions</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Confirming a dispatch reduces physical inventory and updates the order's remaining balance.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#101828] border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-amber-400">
              <CheckCircle2 size={18} />
              <h4 className="text-sm font-bold text-white">Audit-Grade Reports</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Business intelligence reports pull directly from immutable transaction logs for 100% accuracy.
            </p>
          </div>
        </div>

      </div>
    </section>
  );
}
