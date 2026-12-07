import { Link, useNavigate } from 'react-router-dom';
import { Scissors } from 'lucide-react';
import { useAuth } from '../../context';

export default function Footer() {
  const { owner } = useAuth();
  const navigate = useNavigate();

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-[#0B1220] border-t border-slate-800 text-slate-400 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-800/80">

          {/* Brand & Tagline */}
          <div className="flex flex-col items-center md:items-start gap-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-[#0F766E] to-[#14B8A6] text-white">
                <Scissors size={14} className="rotate-45" />
              </div>
              <span className="font-display font-black text-white text-lg tracking-tight">
                PATEX ERP
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Manage Smarter. Grow Stronger.
            </p>
          </div>

          {/* Navigation Links */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-300">
            <button
              onClick={() => scrollToSection('features')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Platform
            </button>
            <button
              onClick={() => scrollToSection('features')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection('insights')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Business Insights
            </button>
            <Link
              to={owner ? '/dashboard' : '/login'}
              className="hover:text-white transition-colors"
            >
              {owner ? 'Workspace' : 'Sign In'}
            </Link>
          </div>

        </div>

        {/* Restrained Copyright Notice */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} PATEX ERP. All rights reserved.
          </p>
          <p className="font-mono text-[11px]">
            Garments & Wholesale Business Management Software
          </p>
        </div>

      </div>
    </footer>
  );
}
