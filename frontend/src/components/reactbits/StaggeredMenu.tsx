import { type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface StaggeredMenuProps {
  open: boolean;
  onClose: () => void;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function StaggeredMenu({ open, onClose, header, footer, children }: StaggeredMenuProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-[272px] flex-col bg-[#142235] text-slate-200 shadow-2xl border-r border-[#223650]"
          >
            <div className="flex items-center justify-between border-b border-[#223650] px-4 py-3.5">
              {header}
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1B2D45] hover:text-white transition-colors"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: 0.05 }}
              className="flex-1 overflow-y-auto px-3 py-3"
            >
              {children}
            </motion.div>
            {footer && <div className="border-t border-[#223650]">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
