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
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('patex_sidebar_collapsed') === 'true';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Accordion state
  const [expanded, setExpanded] = useState({
    overview: true,
    orders_supply: true,
    manufacturing: true,
    finance_admin: true,
    workers_group: true
  });

  const toggleGroup = (key) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('patex_sidebar_collapsed', String(next));
      return next;
    });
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
      id: 'overview',
      title: 'OVERVIEW',
      items: [
        {
          to: '/dashboard',
          label: language === 'ta' ? 'செயல்பாட்டு பலகை' : 'Dashboard',
          icon: Gauge,
          badge: null
        },
        {
          to: '/reports',
          label: language === 'ta' ? 'பகுப்பாய்வு & அறிக்கைகள்' : 'Analytics & Reports',
          icon: Calendar,
          badge: null
        }
      ]
    },
    {
      id: 'orders_supply',
      title: 'ORDERS & SUPPLY',
      items: [
        {
          to: '/companies',
          label: language === 'ta' ? 'வாடிக்கையாளர்கள்' : 'Clients',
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
          label: language === 'ta' ? 'சரக்கு வரவு (GRN)' : 'Material Receipts (GRN)',
          icon: PackageOpen,
          badge: 'GRN'
        },
        {
          to: '/inventory',
          label: language === 'ta' ? 'இருப்பு & துணி மேலாண்மை' : 'Inventory & Materials',
          icon: Warehouse,
          badge: null
        }
      ]
    },
    {
      id: 'manufacturing',
      title: 'MANUFACTURING',
      items: [
        {
          to: '/stitching',
          label: language === 'ta' ? 'தையல் உற்பத்தி' : 'Stitching Production',
          icon: Scissors,
          badge: null
        },
        {
          id: 'workers_group',
          label: language === 'ta' ? 'தொழிலாளர்கள்' : 'Workers',
          icon: Users,
          hasSub: true,
          subItems: [
            {
              to: '/workers',
              label: language === 'ta' ? 'தொழிலாளர் விபரம்' : 'Worker Directory'
            },
            {
              to: '/stitching-payments',
              label: language === 'ta' ? 'தொழிலாளர் சம்பளம்' : 'Workforce Payroll'
            }
          ]
        },
        {
          to: '/packing',
          label: language === 'ta' ? 'பினிஷிங் & பேக்கிங்' : 'Finishing & Packing',
          icon: Boxes,
          badge: null
        },
        {
          to: '/dispatch',
          label: language === 'ta' ? 'சரக்கு அனுப்புதல்' : 'Dispatch Management',
          icon: Truck,
          badge: null
        }
      ]
    },
    {
      id: 'finance_admin',
      title: 'FINANCE & ADMINISTRATION',
      items: [
        {
          to: '/payments',
          label: language === 'ta' ? 'நிதி பேரேடு' : 'Financial Ledger',
          icon: Receipt,
          badge: null
        },
        {
          to: '/settings',
          label: language === 'ta' ? 'அமைப்புகள்' : 'Settings',
          icon: Settings,
          badge: null
        }
      ]
    }
  ];

  // Route to title map
  const routeTitles = {
    '/dashboard': 'Dashboard Overview',
    '/insights': 'Business Insights & Analytics',
    '/companies': 'Client Directory & History',
    '/orders': 'Production Orders Pipeline',
    '/receipts': 'Material Receipts (Inward GRN)',
    '/inventory': 'Inventory & Material Stock',
    '/stitching': 'Stitching Production Batches',
    '/stitching-payments': 'Workforce Payroll & Rates',
    '/workers': 'Worker Directory & History',
    '/packing': 'Finishing & Packing Operations',
    '/dispatch': 'Dispatch Management & Challans',
    '/payments': 'Financial Ledger & Cash Flow',
    '/reports': 'Analytics & Production Reports',
    '/settings': 'System Configurations & Preferences'
  };

  const currentTitle = routeTitles[location.pathname] || 'PATEX Garments SaaS';

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0B0E14] text-slate-800 dark:text-[#F5F7FA] flex antialiased selection:bg-[#FF7134] selection:text-white">
      {/* Global Search Modal */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar - Premium Charcoal & Orange SaaS Design */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#10141D] border-r border-[#252D3A] text-[#929BAC] transition-all duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-[72px]' : 'w-[260px]'}`}
      >
        {/* Brand Header & Collapse Toggle */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-[#252D3A]">
          <Link to="/dashboard" className="flex items-center gap-3 truncate">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#FF7134] to-[#FF965E] text-white shadow-saas-glow">
              <Scissors size={18} className="rotate-45" />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-base font-bold text-[#F5F7FA] tracking-tight">
                    PATEX
                  </span>
                  <span className="rounded bg-[#FF7134]/20 px-1.5 py-0.5 text-[8px] font-extrabold tracking-wider text-[#FF7134] border border-[#FF7134]/30">
                    SaaS
                  </span>
                </div>
                <p className="text-[9px] font-medium text-[#929BAC] mt-0.5 truncate">
                  Garment ERP Platform
                </p>
              </div>
            )}
          </Link>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleCollapse}
              className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-[#929BAC] hover:bg-[#171D28] hover:text-[#F5F7FA] transition-colors"
              title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              <ChevronRight size={16} className={`transition-transform duration-200 ${collapsed ? '' : 'rotate-180'}`} />
            </button>
            <button
              onClick={() => setMobileOpen(false)}
              className="text-[#929BAC] hover:text-white lg:hidden p-1"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Global Search Trigger inside Sidebar */}
        {!collapsed && (
          <div className="px-3 pt-3">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#252D3A] bg-[#171D28] px-3 py-2 text-xs font-semibold text-[#929BAC] hover:border-[#FF7134]/40 hover:text-[#F5F7FA] transition-all"
            >
              <div className="flex items-center gap-2">
                <Search size={14} className="text-[#FF7134]" />
                <span>Search modules…</span>
              </div>
              <kbd className="rounded bg-[#10141D] px-1.5 py-0.5 text-[10px] font-mono text-[#929BAC] border border-[#252D3A]">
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
                    className="flex w-full items-center justify-between px-2.5 py-1 text-[9px] font-bold tracking-widest uppercase text-[#929BAC]/70 hover:text-[#F5F7FA] transition-colors"
                  >
                    <span className="truncate">{group.title}</span>
                    {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                )}

                {isOpen && (
                  <div className="space-y-1 pt-0.5">
                    {group.items.map((item) => {
                      if (item.hasSub) {
                        const isSubOpen = expanded[item.id] !== false;
                        const isAnySubActive = item.subItems.some((sub) => location.pathname.startsWith(sub.to));

                        return (
                          <div key={item.id} className="space-y-1">
                            {!collapsed ? (
                              <button
                                onClick={() => toggleGroup(item.id)}
                                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                                  isAnySubActive
                                    ? 'bg-[#FF7134]/10 text-[#FF7134]'
                                    : 'text-[#929BAC] hover:bg-[#171D28] hover:text-[#F5F7FA]'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 truncate">
                                  <item.icon size={16} className={isAnySubActive ? 'text-[#FF7134]' : 'text-[#929BAC]'} />
                                  <span className="truncate">{item.label}</span>
                                </div>
                                {isSubOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                              </button>
                            ) : (
                              <div className="relative group">
                                <div className="flex justify-center py-2 text-[#929BAC] hover:text-white">
                                  <item.icon size={18} />
                                </div>
                              </div>
                            )}

                            {(!collapsed && isSubOpen) && (
                              <div className="pl-6 space-y-1 border-l border-[#252D3A] ml-4">
                                {item.subItems.map((sub) => {
                                  const isSubActive = location.pathname.startsWith(sub.to);
                                  return (
                                    <NavLink
                                      key={sub.to}
                                      to={sub.to}
                                      onClick={() => setMobileOpen(false)}
                                      className={
                                        isSubActive
                                          ? 'block rounded-lg bg-[#FF7134] px-2.5 py-1.5 text-xs font-bold text-white shadow-sm'
                                          : 'block rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#929BAC] hover:bg-[#171D28] hover:text-[#F5F7FA] transition-colors'
                                      }
                                    >
                                      {sub.label}
                                    </NavLink>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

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
                              ? 'flex items-center justify-between gap-2.5 rounded-xl bg-[#FF7134] px-3 py-2 text-xs font-bold text-white shadow-saas-glow transition-all'
                              : 'flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#929BAC] hover:bg-[#171D28] hover:text-[#F5F7FA] transition-colors'
                          }
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <item.icon
                              size={16}
                              className={isActive ? 'text-white shrink-0' : 'text-[#929BAC] shrink-0'}
                            />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                          </div>
                          {!collapsed && item.badge && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                isActive ? 'bg-white/20 text-white' : 'bg-[#171D28] text-[#929BAC] border border-[#252D3A]'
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
        <div className="border-t border-[#252D3A] px-3 py-2.5 bg-[#10141D]">
          <div className="flex items-center justify-between text-[#929BAC] text-xs">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                title="Intelligence Alerts"
                className="relative p-1 hover:text-white transition-colors"
              >
                <Bell size={15} />
                {notifications.length > 0 && (
                  <span className="absolute top-0 right-0 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FF7134] text-[8px] font-black text-white">
                    {notifications.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                title="Toggle Theme"
                className="p-1 hover:text-white transition-colors"
              >
                {theme === 'dark' ? <Sun size={15} className="text-[#FF965E]" /> : <Moon size={15} />}
              </button>
              <button
                onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
                title="Switch Language / மொழியை மாற்றுக"
                className="p-1 text-[11px] font-bold hover:text-[#FF7134] transition-colors"
              >
                {language === 'en' ? 'தமிழ்' : 'EN'}
              </button>
            </div>
            {!collapsed && (
              <span className="text-[9px] text-[#929BAC]/70 font-mono">v3.0 SaaS</span>
            )}
          </div>
        </div>

        {/* User Profile Footer */}
        <div className="border-t border-[#252D3A] p-3 bg-[#10141D]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 truncate">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF7134]/20 text-[#FF7134] font-bold text-xs border border-[#FF7134]/30">
                {owner?.name ? owner.name.charAt(0).toUpperCase() : 'G'}
              </div>
              {!collapsed && (
                <div className="leading-tight truncate">
                  <p className="text-xs font-bold text-[#F5F7FA] truncate max-w-[120px]">
                    {owner?.name || 'Guru'}
                  </p>
                  <p className="text-[10px] text-[#FF965E] font-medium truncate">Owner & Administrator</p>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign Out"
              className="text-[#929BAC] hover:text-rose-400 transition-colors p-1"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]'
        }`}
      >
        {/* Top Minimal Navigation Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-[#252D3A] dark:bg-[#0B0E14]/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-1 rounded text-slate-600 dark:text-[#929BAC] lg:hidden"
            >
              <Menu size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA] tracking-tight">
                  {currentTitle}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[#28C78A]/10 px-2 py-0.5 text-[9px] font-bold text-[#28C78A] border border-[#28C78A]/20">
                  <ShieldCheck size={10} />
                  Live Operational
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
