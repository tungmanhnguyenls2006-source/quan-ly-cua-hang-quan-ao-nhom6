import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, FilterX, Search } from 'lucide-react';
import { api } from '../../api';
import { fmtDate, fmtDateTime } from '../../lib/constants';
import { Badge, Empty, ErrorBox, Spinner } from '../../components/ui';

const EMPTY = { from: '', to: '', type: '', productId: '', variantId: '', q: '' };

export default function AdminTransactions() {
  const [f, setF] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [variants, setVariants] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/inventory/variants').then((d) => setVariants(d.items)).catch(() => {}); }, []);
  const products = useMemo(() => { const m = new Map(); variants.forEach((v) => m.set(v.productId, `${v.productName} (${v.productCode})`)); return [...m]; }, [variants]);
  const vOpts = variants.filter((v) => String(v.productId) === String(f.productId));

  const load = useCallback(() => {
    setError('');
    const t = setTimeout(() => api('/inventory/transactions', { query: { ...f, page, limit: 50 } }).then(setData).catch((e) => { setData({ items: [], total: 0, totals: { inQty: 0, outQty: 0 } }); setError(e.message); }), 200);
    return () => clearTimeout(t);
  }, [f, page]);
  useEffect(() => load(), [load]);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value, ...(k === 'productId' ? { variantId: '' } : {}) }); setPage(1); };
  const filtered = Object.values(f).some(Boolean);
  const pages = data ? Math.max(1, Math.ceil(data.total / 50)) : 1;

  return (
    <div>
      <h1 className="text-2xl font-black">Lịch sử nhập – xuất</h1>
      <p className="text-sm text-gray-500">Tra cứu mọi giao dịch kho đã ghi nhận.</p>
      <div className="card mt-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="relative xl:col-span-2"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-9" placeholder="Mã phiếu / tên / mã sản phẩm" value={f.q} onChange={set('q')} /></div>
          <input type="date" className="input" aria-label="Từ ngày" value={f.from} onChange={set('from')} />
          <input type="date" className="input" aria-label="Đến ngày" value={f.to} onChange={set('to')} />
          <select className="input" aria-label="Loại giao dịch" value={f.type} onChange={set('type')}><option value="">Tất cả loại</option><option value="IN">Nhập kho</option><option value="OUT">Xuất kho</option></select>
          <select className="input" aria-label="Sản phẩm" value={f.productId} onChange={set('productId')}><option value="">Tất cả sản phẩm</option>{products.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
          <select className="input" aria-label="Biến thể" value={f.variantId} onChange={set('variantId')} disabled={!f.productId}><option value="">Tất cả biến thể</option>{vOpts.map((v) => <option key={v.variantId} value={v.variantId}>{v.color} / {v.size}</option>)}</select>
        </div>
        {filtered && <button className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-noel" onClick={() => { setF(EMPTY); setPage(1); }}><FilterX size={14} /> Xóa bộ lọc</button>}
      </div>
      <ErrorBox error={error} />
      {data && <p className="mt-4 text-sm text-gray-600">{data.total} giao dịch · Tổng nhập <b className="text-pine">+{data.totals.inQty}</b> · Tổng xuất <b className="text-noel">−{data.totals.outQty}</b></p>}
      <div className="card mt-2 overflow-x-auto">
        {!data ? <div className="grid place-items-center py-16"><Spinner className="text-noel" /></div> : data.items.length === 0 ? <div className="p-6"><Empty>Không tìm thấy giao dịch phù hợp.</Empty></div> : (
          <table className="w-full min-w-[900px]">
            <thead className="border-b bg-gray-50"><tr><th className="th">Mã phiếu</th><th className="th">Loại</th><th className="th">Ngày</th><th className="th">Sản phẩm / Biến thể</th><th className="th text-right">Số lượng</th><th className="th">Đối tác / Lý do</th><th className="th">Người thực hiện</th><th className="th">Ghi nhận lúc</th></tr></thead>
            <tbody className="divide-y">
              {data.items.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="td font-mono text-xs">{t.code}</td>
                  <td className="td"><Badge tone={t.type === 'IN' ? 'green' : 'red'}>{t.type === 'IN' ? <><ArrowDownToLine size={12} className="mr-1" />Nhập</> : <><ArrowUpFromLine size={12} className="mr-1" />Xuất</>}</Badge></td>
                  <td className="td">{fmtDate(t.date)}</td>
                  <td className="td"><p className="font-semibold">{t.productName} {t.productDeleted ? <Badge tone="gray">đã xóa</Badge> : null}</p><p className="text-xs text-gray-500"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full border align-middle" style={{ background: t.colorHex }} />{t.color} / {t.size}</p></td>
                  <td className={`td text-right font-bold ${t.type === 'IN' ? 'text-pine' : 'text-noel'}`}>{t.type === 'IN' ? '+' : '−'}{t.quantity}</td>
                  <td className="td text-sm">{t.partner || '—'}{t.note && <p className="text-xs text-gray-500">{t.note}</p>}</td>
                  <td className="td text-sm">{t.createdByName || '—'}</td>
                  <td className="td text-xs text-gray-500">{fmtDateTime(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data && pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button className="btn btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
          <span>Trang {page}/{pages}</span>
          <button className="btn btn-outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</button>
        </div>
      )}
    </div>
  );
}
