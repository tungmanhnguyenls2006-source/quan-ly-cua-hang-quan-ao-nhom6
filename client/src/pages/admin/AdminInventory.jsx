import { Fragment, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Search, X, PackagePlus, PackageMinus } from 'lucide-react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Spinner, Empty, Badge, ErrorBox } from '../../components/ui';

export default function AdminInventory() {
  const { can } = useAuth();
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [low, setLow] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState({});
  useEffect(() => { const t = setTimeout(() => setDq(q), 250); return () => clearTimeout(t); }, [q]);
  const load = useCallback(() => api('/inventory/stock', { query: { q: dq, lowStock: low ? 'true' : '' } }).then(setData).catch((e) => { setData({ items: [], products: [] }); setError(e.message); }), [dq, low]);
  useEffect(() => { load(); }, [load]);

  const grandTotal = data?.products.reduce((s, p) => s + p.totalStock, 0) ?? 0;
  const byProduct = (id) => data.items.filter((i) => i.productId === id);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-black">Tồn kho</h1><p className="text-sm text-gray-500">Tồn theo từng biến thể (Size + màu). Tổng tồn sản phẩm = tổng các biến thể.</p></div>
        <div className="flex gap-2">
          {can('STOCK_IN') && <Link to="/admin/stock-in" className="btn btn-primary"><PackagePlus size={16} /> Nhập kho</Link>}
          {can('STOCK_OUT') && <Link to="/admin/stock-out" className="btn btn-dark"><PackageMinus size={16} /> Xuất kho</Link>}
        </div>
      </div>
      <div className="card mt-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9 pr-9" placeholder="Tìm theo tên hoặc mã sản phẩm…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button aria-label="Xóa từ khóa" onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500"><X size={16} /></button>}
        </div>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-red-700" checked={low} onChange={(e) => setLow(e.target.checked)} /> Chỉ hiện tồn thấp (≤ 10)</label>
        <p className="ml-auto text-sm">Tổng tồn: <b>{grandTotal}</b></p>
      </div>
      <ErrorBox error={error} />
      <div className="card mt-4 overflow-x-auto">
        {!data ? <div className="grid place-items-center py-16"><Spinner className="text-noel" /></div> : data.products.length === 0 ? <div className="p-6"><Empty>Không tìm thấy dữ liệu tồn kho phù hợp.</Empty></div> : (
          <table className="w-full min-w-[680px]">
            <thead className="border-b bg-gray-50"><tr><th className="th">Sản phẩm / Biến thể</th><th className="th text-right">Tổng nhập</th><th className="th text-right">Tổng xuất</th><th className="th text-right">Tồn</th></tr></thead>
            <tbody>
              {data.products.map((p) => (
                <Fragment key={p.productId}>
                  <tr className="cursor-pointer border-t bg-gray-50/60 hover:bg-gray-100" onClick={() => setOpen({ ...open, [p.productId]: !open[p.productId] })}>
                    <td className="td font-bold"><span className="mr-1 inline-block align-middle">{open[p.productId] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>{p.productName} <span className="ml-1 font-mono text-xs font-normal text-gray-500">{p.productCode}</span> <span className="ml-1 text-xs font-normal text-gray-500">· {p.variantCount} biến thể</span></td>
                    <td className="td text-right">{p.quantityIn}</td><td className="td text-right">{p.quantityOut}</td><td className="td text-right text-base font-black">{p.totalStock}</td>
                  </tr>
                  {open[p.productId] && byProduct(p.productId).map((v) => (
                    <tr key={v.variantId} className="border-t">
                      <td className="td pl-10"><span className="mr-2 inline-block h-3.5 w-3.5 rounded-full border align-middle" style={{ background: v.colorHex }} />{v.color} · Size <b>{v.size}</b></td>
                      <td className="td text-right text-gray-600">{v.quantityIn}</td><td className="td text-right text-gray-600">{v.quantityOut}</td>
                      <td className="td text-right font-bold">{v.quantityStock} {v.quantityStock === 0 ? <Badge tone="red">Hết</Badge> : v.quantityStock <= 10 ? <Badge tone="amber">Thấp</Badge> : null}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
