import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import { AuthShell } from './Login';
import { Field, ErrorBox } from '../components/ui';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const [info, setInfo] = useState(null);

  const run = async (fn) => {
    setError(''); setFields({}); setBusy(true);
    try { await fn(); } catch (e) { setError(e.message); setFields(e.errors || {}); } finally { setBusy(false); }
  };

  const send = (e) => { e.preventDefault(); run(async () => { const d = await api('/auth/forgot-password', { method: 'POST', body: { identifier } }); setInfo(d); setStep(2); }); };
  const reset = (e) => { e.preventDefault(); run(async () => { await api('/auth/reset-password', { method: 'POST', body: { identifier, code, newPassword, confirmPassword } }); setStep(3); }); };

  return (
    <AuthShell title="Quên mật khẩu" subtitle="Xác minh bằng email hoặc số điện thoại đã đăng ký để đặt mật khẩu mới.">
      {step === 1 && (
        <form onSubmit={send} className="space-y-4" noValidate>
          <ErrorBox error={error && !fields.identifier ? error : ''} />
          <Field label="Email hoặc số điện thoại" error={fields.identifier}>
            <input className="input" autoFocus value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="staff@noeliq.vn hoặc 0900000002" />
          </Field>
          <button className="btn btn-primary w-full py-3" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} GỬI MÃ XÁC MINH</button>
          <p className="text-center text-sm"><Link to="/login" className="font-semibold text-noel hover:underline">Quay lại đăng nhập</Link></p>
        </form>
      )}
      {step === 2 && (
        <form onSubmit={reset} className="space-y-4" noValidate>
          <div className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{info?.message}</div>
          {info?.devCode && <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"><b>{info.devNote}</b><br />Mã của bạn: <span className="font-mono text-lg font-bold tracking-widest">{info.devCode}</span></div>}
          <ErrorBox error={error && !Object.keys(fields).length ? error : ''} />
          <Field label="Mã xác minh (6 chữ số)" error={fields.code}>
            <input className="input font-mono tracking-widest" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <Field label="Mật khẩu mới" error={fields.newPassword} hint="Tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và chữ số">
            <input className="input" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </Field>
          <Field label="Xác nhận mật khẩu mới" error={fields.confirmPassword}>
            <input className="input" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </Field>
          <button className="btn btn-primary w-full py-3" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} ĐẶT LẠI MẬT KHẨU</button>
          <p className="text-center text-sm"><button type="button" className="font-semibold text-noel hover:underline" onClick={() => setStep(1)}>Gửi lại mã / đổi thông tin</button></p>
        </form>
      )}
      {step === 3 && (
        <div className="text-center">
          <CheckCircle2 size={56} className="mx-auto text-pine" />
          <p className="mt-3 font-semibold">Đặt lại mật khẩu thành công!</p>
          <Link to="/login" className="btn btn-primary mt-6 w-full py-3">ĐĂNG NHẬP</Link>
        </div>
      )}
    </AuthShell>
  );
}
