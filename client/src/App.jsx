import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Spinner } from './components/ui';
import StoreLayout from './layouts/StoreLayout';
import AdminLayout, { Guard } from './layouts/AdminLayout';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/admin/Dashboard';
import AdminProducts from './pages/admin/AdminProducts';
import AdminTrash from './pages/admin/AdminTrash';
import AdminInventory from './pages/admin/AdminInventory';
import StockSlip from './pages/admin/StockSlip';
import AdminTransactions from './pages/admin/AdminTransactions';
import AdminStaff from './pages/admin/AdminStaff';
import ChangePassword from './pages/admin/ChangePassword';

// Chặn các trang cần đăng nhập (US-02). Quyền thật sự vẫn được backend kiểm tra (US-20).
function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="grid min-h-screen place-items-center"><Spinner className="text-noel" size={32} /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return children;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route element={<StoreLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/favorites" element={<Products favoritesOnly />} />
          <Route path="/product/:code" element={<ProductDetail />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Guard perm="PRODUCT_VIEW"><AdminProducts /></Guard>} />
          <Route path="products/trash" element={<Guard perm="PRODUCT_MANAGE"><AdminTrash /></Guard>} />
          <Route path="inventory" element={<Guard any={['INVENTORY_VIEW', 'STOCK_IN', 'STOCK_OUT']}><AdminInventory /></Guard>} />
          <Route path="stock-in" element={<Guard perm="STOCK_IN"><StockSlip type="IN" /></Guard>} />
          <Route path="stock-out" element={<Guard perm="STOCK_OUT"><StockSlip type="OUT" /></Guard>} />
          <Route path="transactions" element={<Guard perm="INVENTORY_VIEW"><AdminTransactions /></Guard>} />
          <Route path="staff" element={<Guard admin><AdminStaff /></Guard>} />
          <Route path="change-password" element={<ChangePassword />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
