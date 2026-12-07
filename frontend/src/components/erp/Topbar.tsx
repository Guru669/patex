import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User
} from 'lucide-react';
import { Button } from '../ui/button';
import { DateRangeFilter, type QuickPeriod } from './DateRangeFilter';
import { useAuth, useTheme, useTranslation } from '../../context';

interface NotificationItem {
  id: string;
  title: string;
  whatHappened?: string;
  severity?: string;
  category?: string;
  link?: string;
}

interface TopbarProps {
  onOpenMobile: () => void;
  onOpenSearch: () => void;
  notifications?: NotificationItem[];
  period?: QuickPeriod;
  onPeriodChange?: (p: QuickPeriod) => void;
}

const routeMeta: Record<string, { title: string; group: string }> = {
  '/dashboard': { title: 'Operations Dashboard', group: 'Overview' },
  '/materials': { title: 'Materials & Dollar Bundles', group: 'Inventory' },
  '/inventory': { title: 'Material Stock & Ledger', group: 'Inventory' },
  '/receipts': { title: 'Dollar Bundle Receipts (GRN)', group: 'Inventory' },
  '/production': { title: 'Production Floor Tracking', group: 'Manufacturing' },
  '/stitching': { title: 'Stitching Management', group: 'Manufacturing' },
  '/stitching-payments': { title: 'Stitching Payroll', group: 'Accounts' },
  '/packing': { title: 'Packing Management', group: 'Manufacturing' },
  '/workers': { title: 'Workers & Payment Ledger', group: 'Workforce' },
  '/orders': { title: 'Trunks Orders', group: 'Orders' },
  '/companies': { title: 'Dollar & Client Enterprises', group: 'Partners' },
  '/dispatch': { title: 'Outbound Dispatches', group: 'Logistics' },
  '/payments': { title: 'Payments & Expenses', group: 'Accounts' },
  '/reports': { title: 'Production & Payment Reports', group: 'Analytics' },
  '/insights': { title: 'Operational Insights', group: 'Analytics' },
  '/settings': { title: 'System Settings', group: 'Configuration' }
};

export function Topbar({
  onOpenMobile,
  onOpenSearch,
  notifications = [],
  period = 'all',
  onPeriodChange
}: TopbarProps) {
  const { owner, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const baseRoute = '/' + (location.pathname.split('/')[1] || 'dashboard');
  const meta = routeMeta[baseRoute] || { title: 'PATEX ERP', group: 'Workspace' };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm dark:border-slate-800 dark:bg-[#111C2D]/95 sm:px-6 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile trigger + Breadcrumbs + Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300"
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
              <Link to="/dashboard" className="hover:text-[#E67E35] transition-colors">
                PATEX
              </Link>
              <ChevronRight size={11} />
              <span>{meta.group}</span>
              <ChevronRight size={11} />
              <span className="font-semibold text-slate-600 dark:text-slate-300 truncate">{meta.title}</span>
            </div>
            <h1 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {meta.title}
            </h1>
          </div>
        </div>

        {/* Right: Global search, Date filter, Quick add, Notifications, Owner menu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden md:flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F7F8FA] px-2.5 py-1.5 text-xs text-slate-500 hover:border-[#E67E35]/60 hover:text-slate-800 dark:border-slate-700 dark:bg-[#0E1826] dark:text-slate-300 transition-colors"
          >
            <Search size={13} className="text-slate-400" />
            <span>Search…</span>
            <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 border border-slate-200 dark:bg-slate-800 dark:border-slate-700">
              Ctrl+K
            </kbd>
          </button>

          {onPeriodChange && (
            <div className="hidden xl:block">
              <DateRangeFilter period={period} onPeriodChange={onPeriodChange} mode="presets" />
            </div>
          )}

          {/* Quick Entry */}
          <div className="relative">
            <Button
              size="sm"
              onClick={() => {
                setQuickOpen((v) => !v);
                setNotifOpen(false);
                setProfileOpen(false);
              }}
            >
              <Plus size={14} />
              <span className="hidden sm:inline">Quick Entry</span>
            </Button>
            {quickOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#111C2D] z-50">
                {[
                  { label: 'Receive Bundle (Dollar)', path: '/materials?action=receive' },
                  { label: 'Add Material Stock', path: '/materials?action=add' },
                  { label: 'New Production Entry', path: '/production?action=new' },
                  { label: 'Add Stitching Entry', path: '/stitching?action=new' },
                  { label: 'Add Packing Entry', path: '/packing?action=new' }
                ].map((act) => (
                  <button
                    key={act.path}
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      navigate(act.path);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-[#FFF5EE] hover:text-[#C25711] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Plus size={12} className="text-[#E67E35]" />
                    <span>{act.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setQuickOpen(false);
                setProfileOpen(false);
              }}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#E67E35] hover:text-[#E67E35] dark:border-slate-700 dark:bg-[#0E1826] dark:text-slate-300 transition-colors"
              title="Notifications"
            >
              <Bell size={15} />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#E67E35] text-[9px] font-bold text-white">
                  {notifications.length}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-[#111C2D] z-50">
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Alerts & Stock Warnings ({notifications.length})
                  </span>
                  <Link
                    to="/insights"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-semibold text-[#E67E35] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="max-h-64 space-y-1.5 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">All operations nominal.</p>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(n.link || '/insights');
                        }}
                        className="w-full rounded-lg border border-slate-100 bg-[#F7F8FA] p-2 text-left hover:border-[#E67E35]/50 dark:border-slate-800 dark:bg-[#0E1826]"
                      >
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-1">{n.title}</p>
                        {n.whatHappened && (
                          <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{n.whatHappened}</p>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Owner Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setQuickOpen(false);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 text-xs font-semibold text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-[#0E1826] dark:text-slate-200"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#142235] text-[11px] font-bold text-white">
                {owner?.name ? owner.name.charAt(0).toUpperCase() : 'O'}
              </span>
              <span className="hidden sm:inline max-w-[100px] truncate">{owner?.name || 'Owner'}</span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-[#111C2D] z-50">
                <div className="border-b border-slate-100 px-2.5 py-2 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{owner?.name || 'Owner'}</p>
                  <p className="text-[11px] text-slate-400 truncate">{owner?.email || 'Single Owner Account'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="mt-1 flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    {theme === 'dark' ? <Sun size={13} className="text-[#E67E35]" /> : <Moon size={13} />}
                    <span>Theme</span>
                  </span>
                  <span className="text-[10px] uppercase text-slate-400">{theme}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    <Globe size={13} />
                    <span>Language</span>
                  </span>
                  <span className="text-[10px] font-bold text-[#E67E35]">
                    {language === 'en' ? 'English' : 'தமிழ்'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings size={13} />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-800 dark:hover:bg-rose-950/40"
                >
                  <LogOut size={13} />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
