import { CheckCircle2, ShieldCheck } from 'lucide-react';

export default function WhyPatex() {
  const benefits = [
    {
      title: 'Accurate Inventory Visibility',
      description: 'Know exact physical quantities across S-3XL sizes and colors without stock count discrepancies.'
    },
    {
      title: 'Clear Order Fulfilment Tracking',
      description: 'Monitor requested vs dispatched dozens and remaining demand per client in real time.'
    },
    {
      title: 'Organised Customer and Supplier Records',
      description: 'Maintain complete transaction histories, contact details, and financial balance ledgers.'
    },
    {
      title: 'Business Information in One Workspace',
      description: 'Unify stock receipts, stitching batch costs, dispatches, and reports into a single trusted system.'
    }
  ];

  return (
    <section id="why-patex" className="py-24 bg-[#F5F7FA] text-slate-800 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

          {/* Left Column: Typographic Statement */}
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-block rounded-full bg-[#0F766E]/10 px-3.5 py-1 text-xs font-extrabold tracking-widest text-[#0F766E] uppercase border border-[#0F766E]/20">
              BUILT FOR REAL WHOLESALE OPERATIONS
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Software engineered around the daily realities of garments manufacturing.
            </h2>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Wholesale garments management requires strict tracking of per-dozen packaging, fabric receipts, stitching charges, and partial dispatches. PATEX ERP eliminates guesswork with accurate, connected operational records.
            </p>
          </div>

          {/* Right Column: 4 Benefits */}
          <div className="lg:col-span-6 space-y-4">
            {benefits.map((benefit, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-md flex items-start gap-4 hover:border-[#0F766E]/30 transition-all"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] font-bold">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {benefit.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>
    </section>
  );
}
