import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../../api';
import { Field, ErrorBox, useToast } from '../../components/ui';

export default function ChangePassword() {
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErrs({}); setError(''); setBusy(true);
    try {
      await api('/auth/change-password', { method: 'POST', body: f });
      toast('Đổi mật khẩu thành công');
      setF({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) { setErrs(err.errors || {}); setError(Object.keys(err.errors || {}).length ? '' : err.message); } finally { setBusy(false); }
  };
  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-black">Đổi mật khẩu</h1>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6" noValidate>
        <ErrorBox error={error} />
        <Field label="Mật khẩu hiện tại" error={errs.currentPassword}><input type="password" autoComplete="current-password" className={`input ${errs.currentPassword ? 'input-error' : ''}`} value={f.currentPassword} onChange={set('currentPassword')} /></Field>
        <Field label="Mật khẩu mới" error={errs.newPassword} hint="Tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và chữ số"><input type="password" autoComplete="new-password" className={`input ${errs.newPassword ? 'input-error' : ''}`} value={f.newPassword} onChange={set('newPassword')} /></Field>
        <Field label="Xác nhận mật khẩu mới" error={errs.confirmPassword}><input type="password" autoComplete="new-password" className={`input ${errs.confirmPassword ? 'input-error' : ''}`} value={f.confirmPassword} onChange={set('confirmPassword')} /></Field>
        <button className="btn btn-primary" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} Cập nhật mật khẩu</button>
      </form>
    </div>
  );
}
