import { AlertTriangle, Clock, Wallet, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function BusinessInsights() {
  const insights = [
    {
      type: 'Stock Replenishment',
      icon: AlertTriangle,
      iconColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      badge: 'SAMPLE SIGNAL',
      product: 'Classic Cotton Trunk (Size: XL, Color: Navy)',
      detail: 'Available: 42 dz | Reorder Level: 100 dz',
      action: 'Recommended action: Review replenishment requirements.',
      actionLinkText: 'View Inventory Status'
    },
    {
      type: 'Pending Customer Demand',
      icon: Clock,
      iconColor: 'text-[#14B8A6] bg-[#14B8A6]/10 border-[#14B8A6]/20',
      badge: 'SAMPLE SIGNAL',
      product: 'Apex Innerwear Wholesale — Order #ORD-2026-92',
      detail: 'Requested: 1,200 dz | Dispatched: 800 dz | Remaining: 400 dz',
      action: 'Recommended action: Review availability and fulfilment priorities.',
      actionLinkText: 'Check Order Priorities'
    },
    {
      type: 'Outstanding Payments',
      icon: Wallet,
      iconColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
      badge: 'SAMPLE SIGNAL',
      product: 'Southern Textile Distributors — Invoice #INV-2026-31',
      detail: 'Due Date: 12 Oct 2026 | Paid: ₹1,50,000 | Outstanding: ₹85,000',
      action: 'Recommended action: Review the outstanding balance and payment follow-up.',
      actionLinkText: 'Open Ledger Follow-up'
    }
  ];

  return (
    <section id="insights" className="py-24 bg-[#F5F7FA] text-slate-800 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">

        {/* Editorial Section Header */}
        <div className="max-w-3xl space-y-3">
          <span className="inline-block rounded-full bg-[#0F766E]/10 px-3.5 py-1 text-xs font-extrabold tracking-widest text-[#0F766E] uppercase border border-[#0F766E]/20">
            CONSULTING-GRADE OPERATIONAL SIGNALS
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
            See what needs attention before it becomes a problem.
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Bring important operational signals into focus, so the next action is easier to identify.
          </p>
        </div>

        {/* 3 Insight Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {insights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl flex flex-col justify-between hover:border-[#0F766E]/40 transition-all duration-300 group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${item.iconColor}`}>
                      <Icon size={20} />
                    </div>
                    <span className="text-[10px] font-mono font-extrabold text-slate-400 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {item.badge}
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                      {item.type}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 mt-1 line-clamp-2">
                      {item.product}
                    </h3>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 font-mono text-xs text-slate-700 leading-relaxed">
                    {item.detail}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 space-y-3">
                  <p className="text-xs font-bold text-slate-800 flex items-start gap-2">
                    <CheckCircle2 size={15} className="text-[#0F766E] shrink-0 mt-0.5" />
                    <span>{item.action}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
