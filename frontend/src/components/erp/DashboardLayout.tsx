import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { type QuickPeriod } from './DateRangeFilter';
import { GlobalSearchModal } from '../UI';
import { ToastProvider } from './ToastContext';
import api from '../../api';
import { cn } from '@/lib/utils';

export function DashboardLayout() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [period, setPeriod] = useState<QuickPeriod>('all');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    api
      .get('/insights')
      .then((res) => setNotifications(res.data.insights || []))
      .catch(() => {});
  }, [location.pathname]);

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#F7F8FA] text-slate-800 dark:bg-[#0B121E] dark:text-slate-100 flex antialiased selection:bg-[#E67E35] selection:text-white">
        <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <div
          className={cn(
            'flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-200',
            collapsed ? 'lg:pl-[72px]' : 'lg:pl-[248px]'
          )}
        >
          <Topbar
            onOpenMobile={() => setMobileOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            notifications={notifications}
            period={period}
            onPeriodChange={setPeriod}
          />

          <main className="flex-1 w-full max-w-[1520px] p-4 sm:p-6">
            <Outlet context={{ period, setPeriod }} />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
