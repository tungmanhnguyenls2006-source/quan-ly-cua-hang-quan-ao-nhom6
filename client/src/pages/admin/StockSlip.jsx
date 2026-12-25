import { useEffect, useMemo, useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../../api';
import { Field, ErrorBox, Modal, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { ProductForm, VariantManager } from './AdminProducts';

const today = () => new Date().toLocaleDateString('sv');

// Dùng chung cho Phiếu nhập (US-13) và Phiếu xuất (US-14)
export default function StockSlip({ type }) {
  const isIn = type === 'IN';
  const { can } = useAuth();
  const [newProduct, setNewProduct] = useState(false);
  const [categories, setCategories] = useState([]);
  const [variantProduct, setVariantProduct] = useState(null);
  const [variants, setVariants] = useState(null);
  const [productId, setProductId] = useState('');
  const [f, setF] = useState({ variantId: '', quantity: '', date: today(), partner: '', note: '' });
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const load = () => api('/inventory/variants').then((d) => setVariants(d.items)).catch((e) => { setVariants([]); setError(e.message); });
  useEffect(() => { load(); api('/products/meta').then((d) => setCategories(d.categories || [])).catch(() => {}); }, []);

  const products = useMemo(() => {
    const m = new Map();
    (variants || []).filter((v) => isIn || v.quantityStock > 0).forEach((v) => m.set(v.productId, `${v.productName} (${v.productCode})`));
    return [...m];
  }, [variants, isIn]);
  const options = (variants || []).filter((v) => String(v.productId) === String(productId) && (isIn || v.quantityStock > 0));
  const current = (variants || []).find((v) => String(v.variantId) === String(f.variantId));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (!f.variantId) e.variantId = 'Vui lòng chọn sản phẩm và biến thể';
    const n = Number(f.quantity);
    if (f.quantity === '') e.quantity = 'Vui lòng nhập số lượng';
    else if (!Number.isInteger(n) || n <= 0) e.quantity = 'Số lượng phải là số nguyên dương';
    else if (!isIn && current && n > current.quantityStock) e.quantity = `Vượt quá tồn kho khả dụng (${current.quantityStock})`;
    if (!f.date) e.date = 'Vui lòng chọn ngày';
    if (!f.partner.trim()) e.partner = isIn ? 'Vui lòng nhập nhà cung cấp / nguồn nhập' : 'Vui lòng nhập nơi nhận hoặc lý do xuất';
    return e;
  };
  const review = (e) => { e.preventDefault(); const v = validate(); setErrs(v); setError(''); if (!Object.keys(v).length) setConfirm(true); };

  const submit = async () => {
    setBusy(true);
    try {
      const d = await api(isIn ? '/inventory/receipts' : '/inventory/issues', { method: 'POST', body: { ...f, variantId: Number(f.variantId), quantity: Number(f.quantity) } });
      setDone(d[isIn ? 'receipt' : 'issue']);
      setConfirm(false);
      setF({ variantId: '', quantity: '', date: today(), partner: '', note: '' }); setProductId('');
      load();
    } catch (err) { setConfirm(false); setErrs(err.errors || {}); setError(err.message); load(); } finally { setBusy(false); }
  };

  const cls = (k) => `input ${errs[k] ? 'input-error' : ''}`;
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-black">{isIn ? 'Lập phiếu nhập kho' : 'Lập phiếu xuất kho'}</h1>
      <p className="text-sm text-gray-500">{isIn ? 'Ghi nhận hàng nhập theo từng biến thể; xác nhận phiếu sẽ tăng tồn kho.' : 'Ghi nhận hàng xuất theo từng biến thể; không cho phép xuất vượt tồn.'}</p>

      {isIn && can('PRODUCT_MANAGE') && <button type="button" className="btn btn-outline mt-4" onClick={() => setNewProduct(true)}>+ Thêm sản phẩm mới</button>}
      {newProduct && <ProductForm categories={categories} onClose={() => setNewProduct(false)} onSaved={(p) => { setNewProduct(false); setVariantProduct(p); }} />}
      {variantProduct && <VariantManager product={variantProduct} manage={true} onClose={() => { setProductId(String(variantProduct.id)); setF((prev) => ({ ...prev, variantId: '' })); setVariantProduct(null); load(); }} />}
      {isIn && variants && (
        <div className="card mt-4 p-4">
          <h2 className="mb-2 font-bold">Danh sách sản phẩm để nhập kho</h2>
          {products.length === 0 ? <p className="text-sm text-gray-500">Chưa có sản phẩm có biến thể.</p> : (
            <div className="max-h-56 overflow-auto">
              <table className="w-full text-sm"><thead><tr><th className="th">Sản phẩm</th><th className="th">Tổng tồn</th><th className="th">Chọn</th></tr></thead>
                <tbody>{products.map(([id, label]) => (
                  <tr key={id} className="border-t"><td className="td">{label}</td><td className="td">{variants.filter((v) => v.productId === id).reduce((sum, v) => sum + v.quantityStock, 0)}</td>
                    <td className="td"><button type="button" className="btn btn-outline" onClick={() => { setProductId(String(id)); setF((prev) => ({ ...prev, variantId: '' })); }}>{String(productId) === String(id) ? 'Đã chọn' : 'Chọn'}</button></td></tr>
                ))}</tbody></table>
            </div>
          )}
        </div>
      )}
      {done && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">
          <CheckCircle2 className="mt-0.5 shrink-0 text-pine" size={20} />
          <div><b>Đã lập phiếu {done.code}</b> – số lượng {done.quantity}, ngày {done.date}. Tồn hiện tại của biến thể: <b>{done.quantityStock}</b>.</div>
        </div>
      )}
      {!variants ? <div className="grid place-items-center py-16"><Spinner className="text-noel" /></div> : (
        <form onSubmit={review} className="card mt-5 space-y-4 p-6" noValidate>
          <ErrorBox error={error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sản phẩm *"><select className="input" value={productId} onChange={(e) => { setProductId(e.target.value); setF({ ...f, variantId: '' }); }}><option value="">— Chọn sản phẩm —</option>{products.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Field>
            <Field label="Biến thể (Màu / Size) *" error={errs.variantId}>
              <select className={cls('variantId')} value={f.variantId} onChange={set('variantId')} disabled={!productId}>
                <option value="">— Chọn biến thể —</option>
                {options.map((v) => <option key={v.variantId} value={v.variantId}>{v.color} / {v.size} (tồn {v.quantityStock})</option>)}
              </select>
            </Field>
          </div>
          {current && <p className="rounded-md bg-gray-50 px-3 py-2 text-sm">Tồn hiện tại: <b>{current.quantityStock}</b></p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Số lượng ${isIn ? 'nhập' : 'xuất'} *`} error={errs.quantity}><input className={cls('quantity')} type="number" min="1" step="1" value={f.quantity} onChange={set('quantity')} /></Field>
            <Field label={`Ngày ${isIn ? 'nhập' : 'xuất'} *`} error={errs.date}><input className={cls('date')} type="date" max={today()} value={f.date} onChange={set('date')} /></Field>
          </div>
          <Field label={isIn ? 'Nhà cung cấp / nguồn nhập *' : 'Nơi nhận / lý do xuất *'} error={errs.partner}><input className={cls('partner')} value={f.partner} onChange={set('partner')} placeholder={isIn ? 'VD: Công ty May Việt Tiến' : 'VD: Cửa hàng Quận 1 / Bán online'} /></Field>
          <Field label="Ghi chú" error={errs.note}><textarea rows={2} className={cls('note')} value={f.note} onChange={set('note')} /></Field>
          <button className={`btn ${isIn ? 'btn-primary' : 'btn-dark'}`}>Xem lại & xác nhận phiếu</button>
        </form>
      )}
      {confirm && current && (
        <Modal title={`Xác nhận phiếu ${isIn ? 'nhập' : 'xuất'} kho`} onClose={() => setConfirm(false)}
          footer={<><button className="btn btn-outline" onClick={() => setConfirm(false)} disabled={busy}>Quay lại</button><button className="btn btn-primary" onClick={submit} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} Xác nhận lập phiếu</button></>}>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Sản phẩm</dt><dd className="font-semibold">{current.productName}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Biến thể</dt><dd className="font-semibold">{current.color} / {current.size}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Số lượng</dt><dd className="font-semibold">{isIn ? '+' : '−'}{f.quantity}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Tồn sau khi lập phiếu</dt><dd className="font-bold">{current.quantityStock + (isIn ? 1 : -1) * Number(f.quantity)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Ngày</dt><dd>{f.date}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">{isIn ? 'Nhà cung cấp' : 'Nơi nhận / lý do'}</dt><dd>{f.partner}</dd></div>
          </dl>
        </Modal>
      )}
    </div>
  );
}
