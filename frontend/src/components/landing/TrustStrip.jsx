import { Warehouse, ClipboardCheck, Wallet, Sparkles } from 'lucide-react';

export default function TrustStrip() {
  const capabilities = [
    {
      icon: Warehouse,
      title: 'Inventory Control',
      description: 'Know what is available.'
    },
    {
      icon: ClipboardCheck,
      title: 'Order Fulfilment',
      description: 'Track requested and dispatched quantities.'
    },
    {
      icon: Wallet,
      title: 'Financial Clarity',
      description: 'Understand receivables and payables.'
    },
    {
      icon: Sparkles,
      title: 'Business Insights',
      description: 'Identify issues that need attention.'
    }
  ];

  return (
    <section className="bg-[#101828] border-y border-slate-800/80 py-8 relative z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 divide-y sm:divide-y-0 sm:divide-x divide-slate-800/80">
          {capabilities.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-4 pt-4 sm:pt-0 ${
                idx !== 0 ? 'sm:pl-6 lg:pl-8' : ''
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/20 text-[#14B8A6] border border-[#14B8A6]/30">
                <item.icon size={20} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white tracking-tight">
                  {item.title}
                </h3>
                <p className="text-xs font-normal text-slate-400 mt-0.5">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
