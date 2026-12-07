import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardPreview from './DashboardPreview';
import { useAuth } from '../../context';

export default function HeroSection() {
  const { owner } = useAuth();
  const navigate = useNavigate();

  const scrollToFeatures = () => {
    const el = document.getElementById('features');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAccessWorkspace = () => {
    if (owner) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <section className="relative min-h-screen pt-28 pb-20 bg-gradient-to-b from-[#0B1220] via-[#0D1527] to-[#101828] text-white overflow-hidden flex items-center">
      {/* Background Decorative Ambient Lights */}
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-gradient-to-tr from-[#047857]/20 via-[#10B981]/10 to-transparent blur-[140px] rounded-full" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-[500px] h-[400px] bg-emerald-900/10 blur-[120px] rounded-full" />

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

          {/* Left Column Text Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6 text-center lg:text-left"
          >
            {/* Eyebrow Label */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-1.5 text-xs font-bold tracking-widest text-[#10B981] uppercase shadow-inner">
              <Sparkles size={13} className="text-[#10B981]" />
              <span>WHOLESALE OPERATIONS, REIMAGINED</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
              Run your garments business with{' '}
              <span className="bg-gradient-to-r from-[#10B981] via-emerald-300 to-green-400 bg-clip-text text-transparent">
                clarity and control.
              </span>
            </h1>

            {/* Supporting Paragraph */}
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
              Manage inventory, track orders, coordinate suppliers and customers, and understand your business performance — all from one intelligent workspace.
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                onClick={scrollToFeatures}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#047857] to-[#10B981] px-6 py-3.5 text-base font-bold text-white shadow-xl shadow-emerald-900/40 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Explore the Platform</span>
                <ArrowRight size={18} />
              </button>

              <button
                onClick={handleAccessWorkspace}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#101828]/80 hover:bg-slate-800/80 px-6 py-3.5 text-base font-bold text-slate-200 hover:text-white transition-all cursor-pointer shadow-sm"
              >
                <span>{owner ? 'Go to Workspace' : 'Access Workspace'}</span>
              </button>
            </div>

            {/* Trust Statement */}
            <div className="pt-3 flex items-center justify-center lg:justify-start gap-2 text-xs font-semibold text-slate-400">
              <ShieldCheck size={15} className="text-[#14B8A6]" />
              <span>Built for the realities of wholesale garments operations.</span>
            </div>
          </motion.div>

          {/* Right Column Product Visual */}
          <div className="lg:col-span-6">
            <DashboardPreview />
          </div>

        </div>
      </div>
    </section>
  );
}
