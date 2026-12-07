import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Scissors, Menu, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { owner } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navLinks = [
    { label: 'Platform', id: 'features' },
    { label: 'Solutions', id: 'showcase' },
    { label: 'Business Insights', id: 'insights' },
    { label: 'About', id: 'why-patex' }
  ];

  const handleAccessWorkspace = () => {
    if (owner) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#0B1220]/95 backdrop-blur-md border-b border-slate-800/80 shadow-xl py-3.5'
          : 'bg-[#0B1220]/60 backdrop-blur-sm border-b border-white/5 py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#047857] to-[#10B981] text-white shadow-lg shadow-emerald-900/30 group-hover:scale-105 transition-transform">
              <Scissors size={18} className="rotate-45" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-xl font-black tracking-tight text-white">
                PATEX
              </span>
              <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#10B981] border border-[#10B981]/25">
                ERP
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => scrollToSection(link.id)}
                className="text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Desktop CTA Buttons */}
          <div className="hidden md:flex items-center gap-4">
            <Link
              to={owner ? '/dashboard' : '/login'}
              className="text-sm font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <button
              onClick={handleAccessWorkspace}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#047857] to-[#10B981] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/40 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>{owner ? 'Go to Dashboard' : 'Access Workspace'}</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-[#0B1220] border-b border-slate-800 px-4 py-5 space-y-4 shadow-2xl"
          >
            <div className="flex flex-col space-y-3">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => scrollToSection(link.id)}
                  className="text-left py-2 text-base font-semibold text-slate-200 hover:text-[#10B981] transition-colors"
                >
                  {link.label}
                </button>
              ))}
            </div>
            <div className="pt-4 border-t border-slate-800/80 flex flex-col gap-3">
              <Link
                to={owner ? '/dashboard' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-xl border border-slate-700/80 text-sm font-bold text-slate-200 hover:text-white"
              >
                Sign In
              </Link>
              <button
                onClick={handleAccessWorkspace}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#047857] to-[#10B981] py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/40"
              >
                <span>{owner ? 'Go to Dashboard' : 'Access Workspace'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
