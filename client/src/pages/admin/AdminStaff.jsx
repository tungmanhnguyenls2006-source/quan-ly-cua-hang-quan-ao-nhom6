import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Lock, Unlock, Search, Pencil, Loader2 } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { fmtDateTime } from '../../lib/constants';
import { Modal, ConfirmDialog, Field, ErrorBox, Badge, Spinner, Empty, useToast } from '../../components/ui';

const PERMS = [
  ['PRODUCT_VIEW', 'Xem sản phẩm'], ['PRODUCT_MANAGE', 'Quản lý sản phẩm (thêm/sửa/xóa/khôi phục/biến thể)'],
  ['STOCK_IN', 'Lập phiếu nhập kho'], ['STOCK_OUT', 'Lập phiếu xuất kho'], ['INVENTORY_VIEW', 'Xem tồn kho & lịch sử'],
];
const PERM_SHORT = { PRODUCT_VIEW: 'Xem SP', PRODUCT_MANAGE: 'Quản lý SP', STOCK_IN: 'Nhập kho', STOCK_OUT: 'Xuất kho', INVENTORY_VIEW: 'Xem kho' };

export default function AdminStaff() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [lockT, setLockT] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api('/users', { query: { q } }).then((d) => setItems(d.items)).catch((e) => { setItems([]); setError(e.message); }), [q]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);

  const toggle = async () => {
    setBusy(true);
    try {
      const locking = lockT.status === 'ACTIVE';
      const d = await api(`/users/${lockT.id}/${locking ? 'lock' : 'unlock'}`, { method: 'POST', body: { confirm: true } });
      toast(d.message); setLockT(null); load();
    } catch (e) { toast(e.message, 'error'); setLockT(null); } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-black">Tài khoản nhân viên</h1><p className="text-sm text-gray-500">Chỉ Quản lý mới thấy và truy cập chức năng này.</p></div>
        <button className="btn btn-primary" onClick={() => setForm({})}><UserPlus size={16} /> Tạo tài khoản</button>
      </div>
      <div className="relative mt-5 max-w-md"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-9" placeholder="Tìm theo tên, email, tên đăng nhập…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <ErrorBox error={error} />
      <div className="card mt-4 overflow-x-auto">
        {!items ? <div className="grid place-items-center py-16"><Spinner className="text-noel" /></div> : items.length === 0 ? <div className="p-6"><Empty>Không tìm thấy tài khoản.</Empty></div> : (
          <table className="w-full min-w-[900px]">
            <thead className="border-b bg-gray-50"><tr><th className="th">Họ tên</th><th className="th">Tên đăng nhập / Email</th><th className="th">SĐT</th><th className="th">Vai trò</th><th className="th">Quyền được phân</th><th className="th">Trạng thái</th><th className="th">Tạo lúc</th><th className="th text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y">
              {items.map((u) => (
                <tr key={u.id} className={u.status === 'LOCKED' ? 'bg-red-50/50' : ''}>
                  <td className="td font-semibold">{u.fullName}{u.id === me.id && <span className="ml-1 text-xs font-normal text-gray-500">(bạn)</span>}</td>
                  <td className="td"><p>{u.username}</p><p className="text-xs text-gray-500">{u.email}</p></td>
                  <td className="td">{u.phone || '—'}</td>
                  <td className="td"><Badge tone={u.role === 'ADMIN' ? 'red' : 'blue'}>{u.roleLabel}</Badge></td>
                  <td className="td"><div className="flex max-w-[260px] flex-wrap gap-1">{u.role === 'ADMIN' ? <Badge>Toàn quyền</Badge> : u.permissions.length ? u.permissions.map((p) => <Badge key={p}>{PERM_SHORT[p]}</Badge>) : <span className="text-xs text-gray-400">Chưa phân quyền</span>}</div></td>
                  <td className="td">{u.status === 'LOCKED' ? <Badge tone="red"><Lock size={11} className="mr-1" />Đã khóa</Badge> : <Badge tone="green">Hoạt động</Badge>}</td>
                  <td className="td text-xs text-gray-500">{fmtDateTime(u.createdAt)}</td>
                  <td className="td"><div className="flex justify-end gap-1">
                    {u.role === 'STAFF' && <>
                      <button className="btn btn-outline !px-2.5 !py-1.5" aria-label="Sửa quyền" title="Sửa quyền" onClick={() => setForm({ user: u })}><Pencil size={15} /></button>
                      <button className={`btn btn-outline !py-1.5 ${u.status === 'ACTIVE' ? 'text-noel' : 'text-pine'}`} onClick={() => setLockT(u)}>{u.status === 'ACTIVE' ? <><Lock size={15} /> Khóa</> : <><Unlock size={15} /> Mở khóa</>}</button>
                    </>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {form && <StaffForm user={form.user} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); toast(form.user ? 'Đã cập nhật tài khoản' : 'Đã tạo tài khoản nhân viên'); }} />}
      {lockT && <ConfirmDialog danger={lockT.status === 'ACTIVE'} busy={busy} title={lockT.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'} confirmText={lockT.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa'} onClose={() => setLockT(null)} onConfirm={toggle}
        message={lockT.status === 'ACTIVE' ? <>Khóa tài khoản <b>{lockT.fullName}</b> ({lockT.username})? Tài khoản sẽ không thể đăng nhập; thông tin và lịch sử liên quan vẫn được giữ lại.</> : <>Mở khóa tài khoản <b>{lockT.fullName}</b> để cho phép đăng nhập trở lại?</>} />}
    </div>
  );
}

function StaffForm({ user, onClose, onSaved }) {
  const edit = !!user;
  const [f, setF] = useState({ username: user?.username || '', email: user?.email || '', phone: user?.phone || '', fullName: user?.fullName || '', password: '' });
  const [perms, setPerms] = useState(user?.permissions || ['PRODUCT_VIEW', 'INVENTORY_VIEW']);
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const cls = (k) => `input ${errs[k] ? 'input-error' : ''}`;

  const submit = async (e) => {
    e.preventDefault(); setErrs({}); setError(''); setBusy(true);
    try {
      if (edit) await api(`/users/${user.id}`, { method: 'PATCH', body: { fullName: f.fullName, phone: f.phone, permissions: perms } });
      else await api('/users', { method: 'POST', body: { ...f, permissions: perms } });
      onSaved();
    } catch (err) { setErrs(err.errors || {}); setError(Object.keys(err.errors || {}).length ? 'Vui lòng kiểm tra lại các trường được đánh dấu' : err.message); } finally { setBusy(false); }
  };
  return (
    <Modal title={edit ? `Cập nhật ${user.username}` : 'Tạo tài khoản nhân viên'} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorBox error={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ tên *" error={errs.fullName}><input className={cls('fullName')} value={f.fullName} onChange={set('fullName')} /></Field>
          <Field label="Số điện thoại" error={errs.phone}><input className={cls('phone')} value={f.phone} onChange={set('phone')} placeholder="09xxxxxxxx" /></Field>
          <Field label="Tên đăng nhập *" error={errs.username} hint="4-30 ký tự: chữ, số, dấu chấm, gạch dưới"><input className={cls('username')} value={f.username} onChange={set('username')} disabled={edit} autoComplete="off" /></Field>
          <Field label="Email *" error={errs.email}><input className={cls('email')} type="email" value={f.email} onChange={set('email')} disabled={edit} autoComplete="off" /></Field>
          {!edit && <Field label="Mật khẩu *" error={errs.password} hint="≥ 8 ký tự, gồm chữ hoa, chữ thường, chữ số"><input className={cls('password')} type="password" value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>}
        </div>
        <div>
          <p className="label">Phân quyền (vai trò: Nhân viên)</p>
          <div className="grid gap-2">
            {PERMS.map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-red-700" checked={perms.includes(k)} onChange={(e) => setPerms(e.target.checked ? [...perms, k] : perms.filter((p) => p !== k))} />{l}</label>
            ))}
          </div>
          {errs.permissions && <p className="mt-1 text-xs text-red-600">{errs.permissions}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t pt-4">
          <button type="button" className="btn btn-outline" onClick={onClose}>Hủy</button>
          <button className="btn btn-primary" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} {edit ? 'Lưu' : 'Tạo tài khoản'}</button>
        </div>
      </form>
    </Modal>
  );
}
