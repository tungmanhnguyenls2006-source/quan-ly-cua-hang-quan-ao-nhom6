import { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/Header';
import { Field, ErrorBox } from '../components/ui';
import Garment from '../components/Garment';

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-noel-dark via-noel to-[#0b3a1f] lg:block">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, #fff 1.5px, transparent 2px), radial-gradient(circle at 70% 60%, #fff 1px, transparent 2px)', backgroundSize: '110px 110px, 80px 80px' }} />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Logo className="self-start !bg-white !text-noel" />
          <div className="relative">
            <Garment kind="sweater" color="#F3EBDD" name="Giáng sinh" className="mx-auto h-[340px] w-[260px] animate-floatY drop-shadow-2xl [--r:-4deg]" />
            <h2 className="mt-6 text-4xl font-black leading-tight">Chào mừng<br />đến với NOELIQ</h2>
            <p className="mt-2 max-w-sm text-white/80">Hệ thống quản lý sản phẩm, biến thể và tồn kho cho cửa hàng thời trang Giáng sinh.</p>
          </div>
          <p className="text-xs text-white/60">© 2026 NOELIQ</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Logo className="mb-8 lg:hidden" />
          <h1 className="text-3xl font-black tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-gray-600">{subtitle}</p>
          {children}
          <p className="mt-8 text-center text-xs text-gray-500"><Link to="/" className="underline">← Về cửa hàng NOELIQ</Link></p>
        </div>
      </div>
    </div>
  );
}

const DEMO = [
  ['Quản lý', 'admin@noeliq.vn', 'Admin@123'],
  ['Nhân viên', 'staff@noeliq.vn', 'Staff@123'],
  ['Bị khóa', 'locked@noeliq.vn', 'Staff@123'],
];

export default function Login() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  if (!loading && user) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setFields({}); setBusy(true);
    try {
      await login(identifier.trim(), password);
      navigate(loc.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message); setFields(err.errors || {});
    } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Đăng nhập" subtitle="Dành cho Quản lý và Nhân viên NOELIQ.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorBox error={error} />
        <Field label="Tên đăng nhập hoặc email" error={fields.identifier}>
          <input className={`input ${fields.identifier ? 'input-error' : ''}`} autoComplete="username" autoFocus value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="admin@noeliq.vn" />
        </Field>
        <Field label="Mật khẩu" error={fields.password}>
          <div className="relative">
            <input className={`input pr-10 ${fields.password ? 'input-error' : ''}`} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
        </Field>
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-noel hover:underline">Quên mật khẩu?</Link></div>
        <button className="btn btn-primary w-full py-3" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} ĐĂNG NHẬP</button>
      </form>
      <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Tài khoản demo (bấm để điền)</p>
        <div className="flex flex-wrap gap-2">
          {DEMO.map(([l, u, p]) => (
            <button key={u} type="button" onClick={() => { setIdentifier(u); setPassword(p); setError(''); setFields({}); }} className="rounded-full border bg-white px-3 py-1 text-xs font-semibold hover:border-noel hover:text-noel">{l}</button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
