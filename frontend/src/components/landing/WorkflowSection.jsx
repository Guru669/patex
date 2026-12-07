import { Boxes, ClipboardEdit, Gauge, TrendingUp } from 'lucide-react';

export default function WorkflowSection() {
  const steps = [
    {
      num: '01',
      title: 'Organise',
      description: 'Set up products, packaging and company records.',
      icon: Boxes
    },
    {
      num: '02',
      title: 'Record',
      description: 'Capture incoming stock, outgoing dispatches and orders.',
      icon: ClipboardEdit
    },
    {
      num: '03',
      title: 'Monitor',
      description: 'Track inventory, outstanding quantities and payments.',
      icon: Gauge
    },
    {
      num: '04',
      title: 'Improve',
      description: 'Use reports and operational insights to plan the next action.',
      icon: TrendingUp
    }
  ];

  return (
    <section className="py-24 bg-[#101828] text-white border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-block rounded-full bg-[#14B8A6]/15 px-3.5 py-1 text-xs font-extrabold tracking-widest text-[#14B8A6] uppercase border border-[#14B8A6]/30">
            HOW IT WORKS
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
            Streamlined operations in four structured steps.
          </h2>
          <p className="text-slate-300 text-base sm:text-lg font-normal">
            Designed for clarity at every phase of your wholesale manufacturing cycle.
          </p>
        </div>

        {/* Timeline Grid: Horizontal on Desktop, Vertical on Mobile */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">

          {/* Desktop Connecting Line */}
          <div className="hidden md:block absolute top-1/2 left-0 right-0 h-0.5 bg-slate-800 -translate-y-6 z-0" />

          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={idx}
                className="relative z-10 bg-[#0B1220] rounded-3xl p-6 border border-slate-800 shadow-xl flex flex-col justify-between hover:border-[#14B8A6]/50 transition-all duration-300 group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-2xl font-black text-[#14B8A6]">
                      {step.num}
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14B8A6]/10 text-[#14B8A6] border border-[#14B8A6]/20">
                      <Icon size={20} />
                    </div>
                  </div>

                  <h3 className="font-display text-xl font-bold text-white mb-2">
                    {step.title}
                  </h3>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {step.description}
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
