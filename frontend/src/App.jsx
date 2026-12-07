import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Insights from './pages/Insights';
import Companies from './pages/Companies';
import CompanyDetail from './pages/CompanyDetail';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Receipts from './pages/Receipts';
import Inventory from './pages/Inventory';
import Workers from './pages/Workers';
import Stitching from './pages/Stitching';
import StitchingPayments from './pages/StitchingPayments';
import Packing from './pages/Packing';
import DispatchPage from './pages/Dispatch';
import Payments from './pages/Payments';
import Reports from './pages/Reports';
import SettingsPage from './pages/Settings';

function Guard({ children }) {
  const { owner, loading } = useAuth();
  if (loading) return <div className="p-10 text-center text-slate-500 dark:text-slate-400">Loading PATEX…</div>;
  if (!owner) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/landing" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={<Navigate to="/dashboard" replace />} />
      <Route
        element={
          <Guard>
            <Layout />
          </Guard>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/companies/:id" element={<CompanyDetail />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/receipts" element={<Receipts />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/workers" element={<Workers />} />
        <Route path="/stitching" element={<Stitching />} />
        <Route path="/stitching-payments" element={<StitchingPayments />} />
        <Route path="/packing" element={<Packing />} />
        <Route path="/dispatch" element={<DispatchPage />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
