import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Gauge,
  Sparkles,
  Calendar,
  Building2,
  ClipboardList,
  PackageOpen,
  Receipt,
  Warehouse,
  Scissors,
  Wallet,
  Users,
  Boxes,
  Truck,
  Settings,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  Plus,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ChevronRight
} from 'lucide-react';
import { useAuth, useTheme, useTranslation } from '../context';
import { GlobalSearchModal, Button } from './UI';
import api from '../api';

export default function Layout() {
  const { owner, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [period, setPeriod] = useState('all');

  // Accordion state
  const [expanded, setExpanded] = useState({
    controlTower: true,
    purchasing: true,
    inventory: true
  });

  const toggleGroup = (key) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Keyboard shortcut Ctrl+K for search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch quick notifications / insights summary
  useEffect(() => {
    api
      .get('/insights')
      .then((res) => {
        setNotifications(res.data.insights || []);
      })
      .catch(() => {});
  }, [location.pathname]);

  const navGroups = [
    {
      id: 'controlTower',
      title: language === 'ta' ? 'கட்டுப்பாட்டு மையம்' : 'Executive Control Tower',
      items: [
        {
          to: '/dashboard',
          label: language === 'ta' ? 'செயல்பாட்டு முகப்பு பலகை' : 'Operations Dashboard',
          icon: Gauge,
          badge: null
        },
        {
          to: '/insights',
          label: language === 'ta' ? 'வணிக நுண்ணறிவு பகுப்பாய்வு' : 'Business Insights',
          icon: Sparkles,
          badge: 'Intel',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
        },
        {
          to: '/reports',
          label: language === 'ta' ? 'உற்பத்தி காலண்டர் & அறிக்கைகள்' : 'Throughput Calendar & Reports',
          icon: Calendar,
          badge: null
        }
      ]
    },
    {
      id: 'purchasing',
      title: language === 'ta' ? 'வணிகம் & சப்ளை' : 'Wholesale & Supply',
      items: [
        {
          to: '/companies',
          label: language === 'ta' ? 'வாடிக்கையாளர்கள் & 360° விவரம்' : 'Client Enterprises (360°)',
          icon: Building2,
          badge: null
        },
        {
          to: '/orders',
          label: language === 'ta' ? 'உற்பத்தி ஆர்டர்கள்' : 'Production Orders',
          icon: ClipboardList,
          badge: null
        },
        {
          to: '/receipts',
          label: language === 'ta' ? 'சரக்கு வரவு (GRN Inward)' : 'Goods Receipt (GRN)',
          icon: PackageOpen,
          badge: 'GRN'
        },
        {
          to: '/payments',
          label: language === 'ta' ? 'நிதி செலவுகள் & வரவு' : 'Financial Ledger & Payables',
          icon: Receipt,
          badge: null
        }
      ]
    },
    {
      id: 'inventory',
      title: language === 'ta' ? 'இருப்பு & உற்பத்தி மேலாண்மை' : 'Manufacturing & Inventory',
      items: [
        {
          to: '/inventory',
          label: language === 'ta' ? 'இருப்பு விவரம் & துணி' : 'On-Hand Stock & Materials',
          icon: Warehouse,
          badge: null
        },
        {
          to: '/stitching',
          label: language === 'ta' ? 'தையல் உற்பத்தி பேட்ச்' : 'Stitching Batches',
          icon: Scissors,
          badge: null
        },
        {
          to: '/stitching-payments',
          label: language === 'ta' ? 'தையல் கூலி பட்டுவாடா' : 'Workforce Payroll',
          icon: Wallet,
          badge: null
        },
        {
          to: '/workers',
          label: language === 'ta' ? 'தையல் தொழிலாளர்கள்' : 'Stitching Workforce',
          icon: Users,
          badge: null
        },
        {
          to: '/packing',
          label: language === 'ta' ? 'பினிஷிங் & பேக்கிங்' : 'Finishing & Packing',
          icon: Boxes,
          badge: null
        },
        {
          to: '/dispatch',
          label: language === 'ta' ? 'சரக்கு அனுப்புதல் & சலான்' : 'Outbound Dispatches',
          icon: Truck,
          badge: null
        },
        {
          to: '/settings',
          label: language === 'ta' ? 'கணினி அமைப்புகள்' : 'System Settings',
          icon: Settings,
          badge: null
        }
      ]
    }
  ];

  // Route to title map
  const routeTitles = {
    '/dashboard': 'Executive Operations Dashboard',
    '/insights': 'Consulting-Grade Business Insights',
    '/companies': 'Client & Supplier Enterprises',
    '/orders': 'Wholesale Production Orders',
    '/receipts': 'Goods Receipt Notes (Inward GRN)',
    '/inventory': 'Physical Inventory & Fabric Balances',
    '/stitching': 'Stitching Production Batches',
    '/stitching-payments': 'Workforce Per-Dozen Payroll',
    '/workers': 'Stitching Workforce Register',
    '/packing': 'Finishing & Bulk Packing Batches',
    '/dispatch': 'Outbound Transport Dispatches',
    '/payments': 'Financial Ledgers & Commercial Cash Flow',
    '/reports': 'Production Calendar & Compliance Reports',
    '/settings': 'System Configurations & Audit Logs'
  };

  const currentTitle = routeTitles[location.pathname] || 'PATEX Commercial ERP';

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#060912] text-slate-800 dark:text-slate-100 flex antialiased selection:bg-teal-500 selection:text-white">
      {/* Global Search Modal */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar - Deep midnight navy with refined emerald active states */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#080c18] border-r border-[#1a243b] text-slate-300 transition-all duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-[78px]' : 'w-[270px]'}`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-[#1a243b]">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-green-400 text-white shadow-emerald-glow">
              <Scissors size={18} className="rotate-45" />
            </div>
            {!collapsed && (
              <div>
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-display text-lg font-black text-white tracking-tight">
                    PATEX
                  </span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-400 border border-emerald-500/30">
                    ERP
                  </span>
                </div>
                <p className="text-[9px] font-bold tracking-wider text-slate-400 mt-0.5">
                  Manage Smarter. Grow Stronger.
                </p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="text-slate-400 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Global Search Trigger inside Sidebar */}
        {!collapsed && (
          <div className="px-3 pt-3">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0c1324] px-3 py-2 text-xs font-semibold text-slate-400 hover:border-emerald-500/40 hover:text-white transition-all shadow-inner"
            >
              <div className="flex items-center gap-2">
                <Search size={14} className="text-emerald-400" />
                <span>Search records…</span>
              </div>
              <kbd className="rounded bg-[#16213b] px-1.5 py-0.5 text-[10px] font-mono text-slate-300 border border-slate-700/60">
                Ctrl+K
              </kbd>
            </button>
          </div>
        )}

        {/* Navigation Accordion Groups */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
          {navGroups.map((group) => {
            const isOpen = expanded[group.id] !== false;
            return (
              <div key={group.id} className="space-y-1">
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center justify-between px-2.5 py-1 text-[10px] font-bold tracking-widest uppercase text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <span className="truncate">{group.title}</span>
                    {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}

                {isOpen && (
                  <div className="space-y-0.5 pt-0.5">
                    {group.items.map((item) => {
                      const isActive =
                        item.to === '/'
                          ? location.pathname === '/'
                          : location.pathname.startsWith(item.to);
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.to === '/'}
                          onClick={() => setMobileOpen(false)}
                          title={collapsed ? item.label : undefined}
                          className={
                            isActive
                              ? 'flex items-center justify-between gap-2.5 rounded-xl border border-emerald-500/40 bg-[#0c2a20] px-3 py-2 text-xs font-bold text-white shadow-erp-active transition-all'
                              : 'flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-[#0d221b] hover:text-slate-200 transition-colors'
                          }
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <item.icon
                              size={16}
                              className={isActive ? 'text-emerald-400 shrink-0' : 'text-slate-400 shrink-0'}
                            />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                          </div>
                          {!collapsed && item.badge && (
                            <span
                              className={`rounded px-1.5 py-0.2 text-[9px] font-bold ${
                                item.badgeColor || (isActive ? 'bg-emerald-600 text-white' : 'bg-[#18233c] text-slate-300')
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Utility Bar */}
        <div className="border-t border-[#1a243b] px-3 py-2.5 bg-[#070a14]">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                title="Intelligence Alerts"
                className="relative p-1 hover:text-white transition-colors"
              >
                <Bell size={15} />
                {notifications.length > 0 && (
                  <span className="absolute top-0 right-0 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-[8px] font-black text-slate-950">
                    {notifications.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                title="Toggle Theme"
                className="p-1 hover:text-white transition-colors"
              >
                {theme === 'dark' ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
              </button>
              <button
                onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
                title="Switch Language / மொழியை மாற்றுக"
                className="p-1 text-[11px] font-bold hover:text-emerald-400 transition-colors"
              >
                {language === 'en' ? 'தமிழ்' : 'EN'}
              </button>
            </div>
            {!collapsed && (
              <span className="text-[10px] text-slate-400 font-mono">v2.4 Enterprise</span>
            )}
          </div>
        </div>

        {/* Business Owner Profile Footer */}
        <div className="border-t border-[#1a243b] p-3 bg-[#080c18]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-300 font-bold text-xs border border-emerald-500/30">
                {owner?.name ? owner.name.charAt(0).toUpperCase() : 'G'}
              </div>
              {!collapsed && (
                <div className="leading-tight">
                  <p className="text-xs font-bold text-white truncate max-w-[130px]">
                    {owner?.name || 'Guru'}
                  </p>
                  <p className="text-[10px] text-emerald-400/80 font-medium">Business Owner</p>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign Out"
              className="text-slate-400 hover:text-rose-400 transition-colors p-1"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          collapsed ? 'lg:pl-[78px]' : 'lg:pl-[270px]'
        }`}
      >
        {/* Top Minimal Navigation Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/90 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#060912]/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-1 rounded text-slate-600 dark:text-slate-300 lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {currentTitle}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <ShieldCheck size={11} />
                  Enterprise Operational
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Action Trigger Button */}
            <div className="relative">
              <Button
                variant="primary"
                onClick={() => setQuickActionOpen(!quickActionOpen)}
                className="!py-1.5 !px-3 !text-xs font-bold shadow-sm"
              >
                <Plus size={14} />
                <span className="hidden sm:inline">Quick Action</span>
              </Button>

              {quickActionOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] z-50 animate-in fade-in zoom-in-95 duration-150">
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Instant Operations
                  </p>
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      navigate('/orders');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ClipboardList size={14} className="text-emerald-500" />
                    <span>Create Production Order</span>
                  </button>
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      navigate('/receipts');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <PackageOpen size={14} className="text-blue-500" />
                    <span>Record Inward Stock (GRN)</span>
                  </button>
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      navigate('/dispatch');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Truck size={14} className="text-amber-500" />
                    <span>Generate Outbound Dispatch</span>
                  </button>
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      navigate('/payments');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Wallet size={14} className="text-emerald-500" />
                    <span>Record Financial Payment</span>
                  </button>
                </div>
              )}
            </div>

            {/* Notification Drawer Toggle */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] text-slate-600 dark:text-slate-300 hover:border-emerald-500 transition-colors"
                title="Operational Alerts"
              >
                <Bell size={16} />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-black text-slate-950">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-800 dark:bg-[#0f172a] z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Operational Intelligence Alerts ({notifications.length})
                    </span>
                    <Link
                      to="/insights"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-bold text-emerald-600 hover:underline"
                    >
                      View All Insights →
                    </Link>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">No active operational alerts.</p>
                    ) : (
                      notifications.slice(0, 4).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(n.link || '/insights');
                          }}
                          className="p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-emerald-500/40 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span
                              className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded ${
                                n.severity === 'critical'
                                  ? 'bg-rose-500/20 text-rose-400'
                                  : 'bg-amber-500/20 text-amber-400'
                              }`}
                            >
                              {n.severity}
                            </span>
                            <span className="text-[10px] text-slate-400">{n.category}</span>
                          </div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-1">
                            {n.title}
                          </p>
                          <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                            {n.whatHappened}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
