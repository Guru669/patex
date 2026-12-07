import { ArrowRight, Scissors } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context';

export default function FinalCTA() {
  const { owner } = useAuth();
  const navigate = useNavigate();

  const handleAccessWorkspace = () => {
    if (owner) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const scrollToFeatures = () => {
    const el = document.getElementById('features');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="relative py-24 bg-[#101828] text-white overflow-hidden border-t border-slate-800">
      {/* Subtle Emerald Glow */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-[#10B981]/15 blur-[140px] rounded-full" />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 z-10">

        {/* Brand Icon */}
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#047857] to-[#10B981] text-white shadow-xl shadow-emerald-900/40">
            <Scissors size={28} className="rotate-45" />
          </div>
        </div>

        {/* Headline */}
        <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
          Bring clarity to every business decision.
        </h2>

        {/* Description */}
        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
          Bring inventory, orders and business information into one organised workspace.
        </p>

        {/* CTAs */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={handleAccessWorkspace}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#047857] to-[#10B981] px-8 py-4 text-base font-bold text-white shadow-xl shadow-emerald-900/40 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>{owner ? 'Access PATEX ERP Workspace' : 'Access PATEX ERP'}</span>
            <ArrowRight size={18} />
          </button>

          <button
            onClick={scrollToFeatures}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0B1220] hover:bg-slate-800/80 px-8 py-4 text-base font-bold text-slate-200 hover:text-white transition-all cursor-pointer"
          >
            <span>Explore Features</span>
          </button>
        </div>

      </div>
    </section>
  );
}
