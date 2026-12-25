import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { api } from '../../api';
import { fmtVND, fmtDateTime } from '../../lib/constants';
import { ConfirmDialog, Spinner, Empty, ErrorBox, useToast } from '../../components/ui';

export default function AdminTrash() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api('/products', { query: { deleted: 'true' } }).then((d) => setItems(d.items)).catch((e) => { setItems([]); setError(e.message); }), []);
  useEffect(() => { load(); }, [load]);

  const restore = async () => {
    setBusy(true);
    try { const d = await api(`/products/${target.id}/restore`, { method: 'POST' }); toast(d.message); setTarget(null); load(); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div>
      <h1 className="text-2xl font-black">Sản phẩm đã xóa</h1>
      <p className="text-sm text-gray-500">Sản phẩm xóa mềm vẫn giữ nguyên biến thể và lịch sử nhập – xuất. Khôi phục để đưa lại vào danh sách hoạt động.</p>
      <ErrorBox error={error} />
      <div className="card mt-5 overflow-x-auto">
        {!items ? <div className="grid place-items-center py-16"><Spinner className="text-noel" /></div> : items.length === 0 ? <div className="p-6"><Empty>Không có sản phẩm nào đã bị xóa.</Empty></div> : (
          <table className="w-full min-w-[700px]">
            <thead className="border-b bg-gray-50"><tr><th className="th">Mã</th><th className="th">Tên sản phẩm</th><th className="th">Danh mục</th><th className="th text-right">Giá</th><th className="th text-right">Tồn</th><th className="th">Xóa lúc</th><th className="th text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y">
              {items.map((p) => (
                <tr key={p.id}>
                  <td className="td font-mono text-xs">{p.code}</td><td className="td font-semibold">{p.name}</td><td className="td">{p.category}</td>
                  <td className="td text-right">{fmtVND(p.price)}</td><td className="td text-right">{p.totalStock}</td><td className="td text-xs text-gray-500">{fmtDateTime(p.deletedAt)}</td>
                  <td className="td text-right"><button className="btn btn-outline !py-1.5" onClick={() => setTarget(p)}><RotateCcw size={15} /> Khôi phục</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {target && <ConfirmDialog busy={busy} title="Khôi phục sản phẩm" confirmText="Khôi phục" onClose={() => setTarget(null)} onConfirm={restore} message={<>Khôi phục <b>{target.name}</b> ({target.code}) về trạng thái hoạt động?</>} />}
    </div>
  );
}
