import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  Factory,
  Scissors,
  PackageCheck,
  Users,
  ClipboardList,
  BarChart3,
  Settings,
  Building2,
  Truck,
  Wallet,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Search
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { StaggeredMenu } from '../reactbits';
import { useAuth, useTranslation } from '../../context';

export interface NavItem {
  to: string;
  label: string;
  icon: any;
  badge?: string;
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenSearch: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenSearch
}: SidebarProps) {
  const { owner, logout } = useAuth();
  const { language } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const primaryNav: NavItem[] = [
    { to: '/dashboard', label: language === 'ta' ? 'முகப்பு பலகை' : 'Dashboard', icon: LayoutDashboard },
    { to: '/materials', label: language === 'ta' ? 'மூலப்பொருட்கள்' : 'Materials', icon: Layers, badge: 'Dollar' },
    { to: '/production', label: language === 'ta' ? 'உற்பத்தி' : 'Production', icon: Factory },
    { to: '/stitching', label: language === 'ta' ? 'தையல் பிரிவு' : 'Stitching', icon: Scissors },
    { to: '/packing', label: language === 'ta' ? 'பேக்கிங் பிரிவு' : 'Packing', icon: PackageCheck },
    { to: '/workers', label: language === 'ta' ? 'தொழிலாளர்கள்' : 'Workers', icon: Users },
    { to: '/orders', label: language === 'ta' ? 'ஆர்டர்கள்' : 'Orders', icon: ClipboardList },
    { to: '/reports', label: language === 'ta' ? 'அறிக்கைகள்' : 'Reports', icon: BarChart3 },
    { to: '/settings', label: language === 'ta' ? 'அமைப்புகள்' : 'Settings', icon: Settings }
  ];

  const secondaryNav: NavItem[] = [
    { to: '/receipts', label: 'Bundle Receipts (GRN)', icon: Layers },
    { to: '/stitching-payments', label: 'Stitching Payroll', icon: Wallet },
    { to: '/dispatch', label: 'Dispatch & Challans', icon: Truck },
    { to: '/companies', label: 'Dollar & Clients', icon: Building2 },
    { to: '/payments', label: 'Cash & Expenses', icon: Wallet },
    { to: '/insights', label: 'Insights', icon: Sparkles }
  ];

  const Brand = ({ isCollapsed }: { isCollapsed?: boolean }) => (
    <Link to="/dashboard" onClick={onCloseMobile} className="flex items-center gap-2.5 min-w-0">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E67E35] text-white font-display font-black text-sm shadow-sm">
        P
      </div>
      {!isCollapsed && (
        <div className="leading-tight truncate">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-base font-extrabold tracking-tight text-white">PATEX</span>
            <span className="rounded bg-[#E67E35]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#F9AD78] border border-[#E67E35]/30">
              ERP
            </span>
          </div>
          <p className="text-[10px] text-slate-400 truncate">Trunks Mfg · Dollar</p>
        </div>
      )}
    </Link>
  );

  const renderLinks = (isCollapsed: boolean) => (
    <div className="space-y-5">
      {!isCollapsed && (
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenSearch();
          }}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#223650] bg-[#0E1826] px-2.5 py-1.5 text-xs text-slate-400 hover:border-[#E67E35]/50 hover:text-white transition-colors"
        >
          <span className="flex items-center gap-2">
            <Search size={13} className="text-[#E67E35]" />
            <span>Quick Search…</span>
          </span>
          <kbd className="rounded bg-[#1B2D45] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">Ctrl+K</kbd>
        </button>
      )}

      <div>
        {!isCollapsed && (
          <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Operations
          </p>
        )}
        <nav className="space-y-0.5">
          {primaryNav.map((item) => {
            const active =
              location.pathname === item.to ||
              (item.to !== '/dashboard' && location.pathname.startsWith(item.to));
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  'group flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors',
                  active
                    ? 'bg-[#213652] text-white border-l-2 border-[#E67E35] rounded-l-none'
                    : 'text-slate-300 hover:bg-[#1B2D45] hover:text-white'
                )}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <item.icon
                    size={16}
                    className={cn(
                      'shrink-0',
                      active ? 'text-[#E67E35]' : 'text-slate-400 group-hover:text-slate-200'
                    )}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!isCollapsed && item.badge && (
                  <span className="rounded bg-[#E67E35]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#F9AD78]">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div>
        {!isCollapsed && (
          <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Accounts & Dispatch
          </p>
        )}
        <nav className="space-y-0.5">
          {secondaryNav.map((item) => {
            const active = location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  'group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                  active
                    ? 'bg-[#213652] text-white border-l-2 border-[#E67E35] rounded-l-none'
                    : 'text-slate-400 hover:bg-[#1B2D45] hover:text-slate-200'
                )}
              >
                <item.icon
                  size={14}
                  className={cn('shrink-0', active ? 'text-[#E67E35]' : 'text-slate-400 group-hover:text-slate-200')}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );

  const Footer = ({ isCollapsed }: { isCollapsed?: boolean }) => (
    <div className="border-t border-[#223650] bg-[#0E1826] p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E67E35]/20 text-xs font-bold text-[#F9AD78] border border-[#E67E35]/30">
            {owner?.name ? owner.name.charAt(0).toUpperCase() : 'O'}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-white">{owner?.name || 'Owner'}</p>
              <p className="text-[10px] text-slate-400">Single Owner</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          title="Sign Out"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1B2D45] hover:text-rose-400 transition-colors"
        >
          <LogOut size={15} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Collapsible Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden lg:flex flex-col bg-[#142235] border-r border-[#223650] text-slate-200 transition-all duration-200',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#223650] px-3.5 py-3.5">
          <Brand isCollapsed={collapsed} />
          <button
            type="button"
            onClick={onToggleCollapse}
            className="rounded-lg p-1 text-slate-400 hover:bg-[#1B2D45] hover:text-white transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 py-3">{renderLinks(collapsed)}</div>

        <Footer isCollapsed={collapsed} />
      </aside>

      {/* Mobile StaggeredMenu Drawer */}
      <StaggeredMenu
        open={mobileOpen}
        onClose={onCloseMobile}
        header={<Brand />}
        footer={<Footer />}
      >
        {renderLinks(false)}
      </StaggeredMenu>
    </>
  );
}
