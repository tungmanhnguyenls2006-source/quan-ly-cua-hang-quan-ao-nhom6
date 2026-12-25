import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, X, Pencil, Trash2, Layers, Loader2, Save, FilterX } from 'lucide-react';
import { api } from '../../api';
import { ProductImage } from '../../components/Garment';
import { useAuth } from '../../context/AuthContext';
import { fmtVND, GENDERS, AGE_GROUPS, CATEGORIES, PRODUCT_GROUPS } from '../../lib/constants';
import { Modal, ConfirmDialog, Field, ErrorBox, Badge, Spinner, Empty, useToast } from '../../components/ui';

const EMPTY_FILTERS = { q: '', group: '', category: '', material: '', size: '', color: '', status: '', gender: '', ageGroup: '', minPrice: '', maxPrice: '' };

export default function AdminProducts() {
  const { can } = useAuth();
  const manage = can('PRODUCT_MANAGE');
  const toast = useToast();
  const [meta, setMeta] = useState({ categories: [], materials: [], sizes: [], colors: [] });
  const [f, setF] = useState(EMPTY_FILTERS);
  const [debounced, setDebounced] = useState(EMPTY_FILTERS);
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null); // {product?}
  const [variantsFor, setVariantsFor] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadMeta = useCallback(() => api('/products/meta').then(setMeta).catch(() => {}), []);
  useEffect(() => { loadMeta(); }, [loadMeta]);
  useEffect(() => { const t = setTimeout(() => setDebounced(f), 250); return () => clearTimeout(t); }, [f]);

  const load = useCallback(() => {
    setError('');
    api('/products', { query: debounced }).then((d) => setItems(d.items)).catch((e) => { setItems([]); setError(e.message); });
  }, [debounced]);
  useEffect(() => { load(); }, [load]);

  const hasFilter = Object.entries(f).some(([k, v]) => v && k !== 'q');
  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value,
    ...(k === 'group' ? { category: '', material: '', size: '', color: '' } : {}),
    ...(k === 'category' ? { material: '', size: '', color: '' } : {}),
    ...(k === 'material' ? { size: '', color: '' } : {}),
    ...(k === 'size' ? { color: '' } : {}),
  }));
  const categories = [...new Set([...meta.categories])].filter((c) => !f.group || meta.categoryGroups?.some((g) => g.name === c && g.groupName === f.group));
  const categoryRows = (meta.facets || []).filter((r) => (!f.group || meta.categoryGroups?.some((g) => g.name === r.category && g.groupName === f.group)) && (!f.category || r.category === f.category));
  const materials = [...new Set(categoryRows.map((r) => r.material).filter(Boolean))].sort();
  const materialRows = categoryRows.filter((r) => !f.material || r.material === f.material);
  const sizes = [...new Set(materialRows.map((r) => r.size).filter(Boolean))].sort();
  const sizeRows = materialRows.filter((r) => !f.size || r.size === f.size);
  const colors = [...new Set(sizeRows.map((r) => r.color).filter(Boolean))].sort();

  const doDelete = async () => {
    setBusy(true);
    try {
      const d = await api(`/products/${del.id}`, { method: 'DELETE', body: { confirm: true } });
      toast(d.message); setDel(null); load(); loadMeta();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-black">Sản phẩm</h1><p className="text-sm text-gray-500">Danh sách sản phẩm đang hoạt động{items ? ` (${items.length})` : ''}</p></div>
        {manage && <button className="btn btn-primary" onClick={() => setForm({})}><Plus size={16} /> Thêm sản phẩm</button>}
      </div>

      {/* Tìm kiếm + bộ lọc (US-06, US-07) */}
      <div className="card mt-5 p-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9 pr-9" placeholder="Tìm theo tên hoặc mã sản phẩm…" aria-label="Tìm kiếm sản phẩm" value={f.q} onChange={set('q')} />
          {f.q && <button aria-label="Xóa từ khóa" onClick={() => setF({ ...f, q: '' })} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-500 hover:bg-gray-100"><X size={16} /></button>}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          <select className="input" aria-label="Nhóm sản phẩm" value={f.group} onChange={set('group')}><option value="">Nhóm sản phẩm</option>{PRODUCT_GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
          <select className="input" aria-label="Danh mục" value={f.category} onChange={set('category')}><option value="">Danh mục</option>{categories.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" aria-label="Chất liệu" value={f.material} onChange={set('material')}><option value="">Chất liệu</option>{materials.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" aria-label="Size" value={f.size} onChange={set('size')}><option value="">Size</option>{sizes.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" aria-label="Màu sắc" value={f.color} onChange={set('color')}><option value="">Màu sắc</option>{colors.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" aria-label="Độ tuổi" value={f.ageGroup} onChange={set('ageGroup')}><option value="">Độ tuổi</option>{Object.entries(AGE_GROUPS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="input" aria-label="Giới tính" value={f.gender} onChange={set('gender')}><option value="">Giới tính</option>{Object.entries(GENDERS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="input" aria-label="Trạng thái" value={f.status} onChange={set('status')}><option value="">Trạng thái</option><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Ngừng bán</option></select>
          <input className="input" type="number" min="0" placeholder="Giá từ" aria-label="Giá từ" value={f.minPrice} onChange={set('minPrice')} />
          <input className="input" type="number" min="0" placeholder="Giá đến" aria-label="Giá đến" value={f.maxPrice} onChange={set('maxPrice')} />
        </div>
        {(hasFilter || f.q) && <button className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-noel" onClick={() => setF(EMPTY_FILTERS)}><FilterX size={14} /> Xóa tất cả điều kiện lọc</button>}
      </div>

      <ErrorBox error={error} />
      <div className="card mt-4 overflow-x-auto">
        {!items ? <div className="grid place-items-center py-16"><Spinner className="text-noel" /></div> : items.length === 0 ? (
          <div className="p-6"><Empty>{f.q ? `Không tìm thấy sản phẩm phù hợp với từ khóa “${f.q}”.` : hasFilter ? 'Không tìm thấy sản phẩm phù hợp với điều kiện lọc.' : 'Chưa có sản phẩm nào.'}</Empty></div>
        ) : (
          <table className="w-full min-w-[820px]">
            <thead className="border-b bg-gray-50"><tr><th className="th">Mã</th><th className="th">Tên sản phẩm</th><th className="th">Danh mục</th><th className="th text-right">Giá</th><th className="th text-right">Tồn</th><th className="th">Trạng thái</th><th className="th text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="td font-mono text-xs">{p.code}</td>
                  <td className="td"><div className="flex items-center gap-3"><div className="h-14 w-12 shrink-0 overflow-hidden rounded bg-gray-100"><ProductImage product={p} /></div><div><p className="font-semibold">{p.name}</p><p className="text-xs text-gray-500">{AGE_GROUPS[p.ageGroup]} · {GENDERS[p.gender]} · {p.material || '—'} · {p.variantCount} biến thể</p></div></div></td>
                  <td className="td">{p.category}</td>
                  <td className="td text-right font-semibold">{fmtVND(p.price)}</td>
                  <td className="td text-right">{p.totalStock}</td>
                  <td className="td"><Badge tone={p.status === 'ACTIVE' ? 'green' : 'amber'}>{p.status === 'ACTIVE' ? 'Đang bán' : 'Ngừng bán'}</Badge></td>
                  <td className="td"><div className="flex justify-end gap-1">
                    <button className="btn btn-outline !px-2.5 !py-1.5" onClick={() => setVariantsFor(p)} title="Biến thể & tồn"><Layers size={15} /> <span className="hidden xl:inline">Biến thể</span></button>
                    {manage && <button className="btn btn-outline !px-2.5 !py-1.5" onClick={() => setForm({ product: p })} title="Sửa"><Pencil size={15} /></button>}
                    {manage && <button className="btn btn-outline !px-2.5 !py-1.5 text-noel" onClick={() => setDel(p)} title="Xóa"><Trash2 size={15} /></button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {form && <ProductForm product={form.product} categories={meta.categories} onClose={() => { setForm(null); loadMeta(); }} onSaved={(p, created) => { setForm(null); load(); loadMeta(); toast(created ? 'Đã thêm sản phẩm. Hãy thêm biến thể (Size/Màu).' : 'Đã lưu thay đổi'); if (created) setVariantsFor(p); }} />}
      {variantsFor && <VariantManager product={variantsFor} manage={manage} onClose={() => { setVariantsFor(null); load(); loadMeta(); }} />}
      {del && <ConfirmDialog danger busy={busy} title="Xóa sản phẩm" confirmText="Xóa sản phẩm" onClose={() => setDel(null)} onConfirm={doDelete}
        message={<>Bạn có chắc muốn xóa <b>{del.name}</b> ({del.code})?<br /><span className="text-gray-500">Đây là xóa mềm: sản phẩm chỉ bị ẩn khỏi danh sách đang hoạt động, biến thể và lịch sử nhập/xuất vẫn được giữ lại và có thể khôi phục.</span></>} />}
    </div>
  );
}

export function ProductForm({ product, categories = [], onClose, onSaved }) {
  const edit = !!product;
  const [f, setF] = useState({
    code: product?.code || '', name: product?.name || '', category: product?.category || '', gender: product?.gender || 'UNISEX', ageGroup: product?.ageGroup || 'ADULT',
    material: product?.material || '', price: product?.price ?? '', status: product?.status || 'ACTIVE', imageUrl: product?.imageUrl || '', description: product?.description || '',
  });
  const [errs, setErrs] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const [groupRows, setGroupRows] = useState([]);
  const [group, setGroup] = useState('');
  const [newCat, setNewCat] = useState('');
  const [catError, setCatError] = useState('');
  const [catBusy, setCatBusy] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  useEffect(() => {
    let active = true;
    api('/products/meta').then((d) => {
      if (!active) return;
      setGroupRows(d.categoryGroups || []);
      setGroup(d.categoryGroups?.find((c) => c.name === product?.category)?.groupName || '');
    }).catch((e) => { if (active) setCatError(e.message); });
    return () => { active = false; };
  }, [product?.id]);
  const addCategory = async () => {
    const name = newCat.trim();
    if (!group || !name) { setCatError('Chọn nhóm và nhập tên danh mục.'); return; }
    setCatBusy(true); setCatError('');
    try {
      const d = await api('/products/categories', { method: 'POST', body: { name, groupName: group } });
      setGroupRows((prev) => [...prev, d.category]);
      setF((prev) => ({ ...prev, category: d.category.name }));
      setNewCat(''); setAddingCat(false);
    } catch (e) { setCatError(e.message); } finally { setCatBusy(false); }
  };
  const cats = groupRows.filter((c) => c.groupName === group).map((c) => c.name);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState('');
  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Chỉ chọn ảnh JPG, PNG hoặc WebP.'); e.target.value = ''; return;
    }
    if (file.size > 10 * 1024 * 1024) { setImageError('Ảnh tối đa 10 MB.'); e.target.value = ''; return; }
    setImageBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let data = canvas.toDataURL('image/jpeg', 0.8);
      if (data.length > 800000) data = canvas.toDataURL('image/jpeg', 0.55);
      if (data.length > 800000) throw new Error('Ảnh quá lớn, hãy chọn ảnh nhỏ hơn.');
      setF((prev) => ({ ...prev, imageUrl: data }));
    } catch (err) { setImageError(err.message || 'Không đọc được ảnh.'); }
    finally { URL.revokeObjectURL(url); setImageBusy(false); e.target.value = ''; }
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrs({}); setError(''); setBusy(true);
    try {
      const body = { ...f, price: f.price === '' ? '' : Number(f.price) };
      const d = edit ? await api(`/products/${product.id}`, { method: 'PUT', body }) : await api('/products', { method: 'POST', body });
      onSaved(d.product, !edit);
    } catch (err) { setErrs(err.errors || {}); setError(Object.keys(err.errors || {}).length ? 'Vui lòng kiểm tra lại các trường được đánh dấu' : err.message); } finally { setBusy(false); }
  };
  const cls = (k) => `input ${errs[k] ? 'input-error' : ''}`;
  return (
    <Modal title={edit ? `Cập nhật sản phẩm ${product.code}` : 'Thêm sản phẩm mới'} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorBox error={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mã sản phẩm *" error={errs.code} hint={edit ? 'Mã sản phẩm không thể thay đổi' : 'VD: NQ-SW-100'}><input className={cls('code')} value={f.code} onChange={set('code')} disabled={edit} /></Field>
          <Field label="Tên sản phẩm *" error={errs.name}><input className={cls('name')} value={f.name} onChange={set('name')} /></Field>
          <Field label="Nhóm sản phẩm *"><select className="input" value={group} onChange={(e) => { setGroup(e.target.value); setF((prev) => ({ ...prev, category: '' })); setAddingCat(false); setNewCat(''); setCatError(''); }}><option value="">Chọn nhóm</option>{PRODUCT_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field>
          <Field label="Danh mục *" error={errs.category}>
            <select className={cls('category')} disabled={!group} value={f.category} onChange={set('category')}><option value="">Chọn danh mục</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
            <button type="button" disabled={!group} className="mt-1 text-sm font-semibold text-noel disabled:opacity-50" onClick={() => { setAddingCat(!addingCat); setCatError(''); }}>+ Thêm danh mục mới</button>
            {addingCat && <div className="mt-2 flex gap-2"><input className="input" placeholder="Tên danh mục mới" value={newCat} maxLength={60} onChange={(e) => setNewCat(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} /><button type="button" className="btn btn-outline" disabled={catBusy} onClick={addCategory}>Lưu</button></div>}
            {catError && <p className="text-sm text-red-600">{catError}</p>}
          </Field>
          <Field label="Giới tính" error={errs.gender}><select className={cls('gender')} value={f.gender} onChange={set('gender')}>{Object.entries(GENDERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Độ tuổi" error={errs.ageGroup}><select className={cls('ageGroup')} value={f.ageGroup} onChange={set('ageGroup')}>{Object.entries(AGE_GROUPS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Giá (VNĐ) *" error={errs.price}><input className={cls('price')} type="number" min="0" step="1000" value={f.price} onChange={set('price')} /></Field>
          <Field label="Chất liệu" error={errs.material}><input className={cls('material')} value={f.material} onChange={set('material')} /></Field>
          <Field label="Trạng thái" error={errs.status}><select className={cls('status')} value={f.status} onChange={set('status')}><option value="ACTIVE">Đang bán</option><option value="INACTIVE">Ngừng bán</option></select></Field>
          <Field label="Đường dẫn ảnh (nếu có)" error={errs.imageUrl} hint="Hoặc chọn ảnh từ máy tính bên dưới"><input className={cls('imageUrl')} placeholder="https://…" value={f.imageUrl.startsWith('data:') ? '' : f.imageUrl} onChange={set('imageUrl')} /></Field>
        </div>
        <Field label="Ảnh sản phẩm" hint="Chọn ảnh JPG, PNG hoặc WebP từ máy tính (tối đa 10 MB).">
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickImage} disabled={imageBusy} />
          {imageError && <p className="text-sm text-red-600">{imageError}</p>}
          {f.imageUrl && <div className="mt-2 flex items-center gap-3"><img src={f.imageUrl} alt="Xem trước ảnh sản phẩm" className="h-20 w-20 rounded object-contain" /><button type="button" className="btn btn-outline" onClick={() => setF((prev) => ({ ...prev, imageUrl: '' }))}>Bỏ ảnh</button></div>}
        </Field>
        <Field label="Mô tả" error={errs.description}><textarea rows={3} className={cls('description')} value={f.description} onChange={set('description')} /></Field>
        <div className="flex justify-end gap-2 border-t pt-4">
          <button type="button" className="btn btn-outline" onClick={onClose}>Hủy</button>
          <button className="btn btn-primary" disabled={busy || imageBusy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {edit ? 'Lưu thay đổi' : 'Thêm sản phẩm'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function VariantManager({ product, manage, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [row, setRow] = useState({ size: '', color: '', colorHex: '#B91C1C', imageUrl: '' });
  const [variantImageBusy, setVariantImageBusy] = useState(false);
  const [variantImageError, setVariantImageError] = useState('');
  const [editing, setEditing] = useState(null);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [delV, setDelV] = useState(null);
  const [batchSize, setBatchSize] = useState('');
  const [selectedColors, setSelectedColors] = useState([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const load = useCallback(() => api(`/products/${product.id}`).then(setData).catch((e) => toast(e.message, 'error')), [product.id, toast]);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setErrs({}); setBusy(true);
    try {
      if (editing) await api(`/products/${product.id}/variants/${editing}`, { method: 'PUT', body: row });
      else await api(`/products/${product.id}/variants`, { method: 'POST', body: row });
      toast(editing ? 'Đã cập nhật biến thể' : 'Đã thêm biến thể');
      setRow({ size: '', color: '', colorHex: row.colorHex, imageUrl: '' }); setEditing(null); load();
    } catch (err) { setErrs(err.errors || {}); toast(err.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api(`/products/${product.id}/variants/${delV.id}`, { method: 'DELETE' }); toast('Đã xóa biến thể'); setDelV(null); load(); } catch (err) { toast(err.message, 'error'); setDelV(null); } finally { setBusy(false); }
  };

  return (
    <Modal title={`Biến thể & tồn kho – ${product.name}`} onClose={onClose} wide>
      {!data ? <div className="grid place-items-center py-10"><Spinner className="text-noel" /></div> : (
        <>
          <p className="mb-3 text-sm text-gray-600">Mã <b className="font-mono">{product.code}</b> · Tổng tồn: <b>{data.product.totalStock}</b> (bằng tổng tồn các biến thể)</p>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[560px]">
              <thead className="bg-gray-50"><tr><th className="th">Màu</th><th className="th">Size</th><th className="th text-right">Nhập</th><th className="th text-right">Xuất</th><th className="th text-right">Tồn</th>{manage && <th className="th text-right">Thao tác</th>}</tr></thead>
              <tbody className="divide-y">
                {data.variants.length === 0 && <tr><td colSpan={6} className="td text-center text-gray-500">Chưa có biến thể nào.</td></tr>}
                {data.variants.map((v) => (
                  <tr key={v.id}>
                    <td className="td"><span className="mr-2 inline-block h-4 w-4 rounded-full border align-middle" style={{ background: v.colorHex }} />{v.color}{v.imageUrl && <img src={v.imageUrl} alt={`Ảnh ${v.color}`} className="mt-1 h-10 w-10 rounded object-cover" />}</td>
                    <td className="td font-semibold">{v.size}</td>
                    <td className="td text-right">{v.quantityIn}</td><td className="td text-right">{v.quantityOut}</td>
                    <td className="td text-right font-bold">{v.quantityStock}</td>
                    {manage && <td className="td text-right">
                      <button className="mr-1 text-gray-600 hover:text-noel" aria-label="Sửa biến thể" onClick={() => { setEditing(v.id); setRow({ size: v.size, color: v.color, colorHex: v.colorHex, imageUrl: v.imageUrl || '' }); setErrs({}); setVariantImageError(''); }}><Pencil size={15} /></button>
                      <button className="text-gray-600 hover:text-noel" aria-label="Xóa biến thể" onClick={() => setDelV(v)}><Trash2 size={15} /></button>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {manage && data.variants.length > 0 && (
            <section className="mt-4 rounded-lg border border-noel/20 bg-white p-4">
              <p className="text-sm font-bold">Thêm một Size cho nhiều màu</p>
              <p className="mt-1 text-xs text-gray-500">Chọn Size và tích những màu đã có. Ảnh màu được dùng lại tự động; mỗi tổ hợp Size + màu vẫn có số lượng tồn riêng.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
                <Field label="Size"><input className="input" placeholder="S, M, L, XL…" value={batchSize} onChange={(e) => setBatchSize(e.target.value)} /></Field>
                <Field label="Chọn màu sắc">
                  <div className="flex min-h-[42px] flex-wrap gap-2 rounded-md border border-gray-300 p-2">
                    {[...new Map(data.variants.map((v) => [v.color.toLowerCase(), v])).values()].map((v) => (
                      <label key={v.color} className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-1 text-sm">
                        <input type="checkbox" checked={selectedColors.includes(v.color)} onChange={(e) => setSelectedColors((old) => e.target.checked ? [...old, v.color] : old.filter((c) => c !== v.color))} />
                        <span className="inline-block h-3 w-3 rounded-full border" style={{ background: v.colorHex }} />{v.color}
                      </label>
                    ))}
                  </div>
                </Field>
                <button type="button" className="btn btn-primary" disabled={batchBusy || !batchSize.trim() || selectedColors.length === 0} onClick={async () => {
                  setBatchBusy(true);
                  try {
                    const existing = new Set(data.variants.map((v) => `${v.size.toLowerCase()}|${v.color.toLowerCase()}`));
                    const pending = selectedColors.filter((c) => !existing.has(`${batchSize.trim().toLowerCase()}|${c.toLowerCase()}`));
                    if (!pending.length) { toast('Size này đã tồn tại ở các màu đã chọn.', 'error'); return; }
                    for (const color of pending) {
                      const source = data.variants.find((v) => v.color.toLowerCase() === color.toLowerCase());
                      await api(`/products/${product.id}/variants`, { method: 'POST', body: { size: batchSize.trim(), color, colorHex: source?.colorHex || '#B91C1C', imageUrl: '' } });
                    }
                    toast(`Đã thêm Size ${batchSize.trim()} cho ${pending.length} màu.`);
                    setBatchSize(''); setSelectedColors([]); await load();
                  } catch (err) { toast(err.message, 'error'); await load(); }
                  finally { setBatchBusy(false); }
                }}>{batchBusy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Thêm cho các màu đã chọn</button>
              </div>
            </section>
          )}
          {manage && (
            <form onSubmit={save} className="mt-4 rounded-lg bg-gray-50 p-4" noValidate>
              <p className="mb-3 text-sm font-bold">{editing ? 'Sửa biến thể' : 'Thêm màu mới hoặc một biến thể'}</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Field label="Size" error={errs.size}><input className={`input ${errs.size ? 'input-error' : ''}`} placeholder="M, L, 30…" value={row.size} onChange={(e) => setRow({ ...row, size: e.target.value })} /></Field>
                <Field label="Màu sắc" error={errs.color}><input className={`input ${errs.color ? 'input-error' : ''}`} placeholder="Đỏ Noel" value={row.color} onChange={(e) => setRow({ ...row, color: e.target.value })} /></Field>
                <Field label="Mã màu" error={errs.colorHex}><input type="color" className="h-[38px] w-full cursor-pointer rounded-md border border-gray-300 bg-white p-1" value={row.colorHex} onChange={(e) => setRow({ ...row, colorHex: e.target.value })} /></Field>
                <Field label="Ảnh đại diện màu sắc" hint="Chỉ cần nhập/tải ảnh ở lần thêm màu đầu tiên. Các Size cùng màu sẽ tự dùng chung ảnh này.">
                  <input className="input mb-2" type="url" placeholder="Dán link ảnh https://... (không bắt buộc)" value={row.imageUrl.startsWith('data:') ? '' : row.imageUrl} onChange={(e) => { setRow((r) => ({ ...r, imageUrl: e.target.value.trim() })); setVariantImageError(''); }} />
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={variantImageBusy} onChange={async (e) => {
                    const file = e.target.files?.[0]; if (!file) return;
                    setVariantImageError('');
                    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) { setVariantImageError('Chọn ảnh JPG, PNG hoặc WebP tối đa 10 MB.'); e.target.value = ''; return; }
                    setVariantImageBusy(true); const url = URL.createObjectURL(file);
                    try { const img = new Image(); img.src = url; await img.decode(); const scale = Math.min(1, 900 / Math.max(img.width, img.height)); const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale)); const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(img,0,0,canvas.width,canvas.height); let data = canvas.toDataURL('image/jpeg', .8); if (data.length > 800000) data = canvas.toDataURL('image/jpeg', .55); if (data.length > 800000) throw new Error('Ảnh quá lớn, hãy chọn ảnh nhỏ hơn.'); setRow((r) => ({ ...r, imageUrl: data })); }
                    catch (err) { setVariantImageError(err.message || 'Không đọc được ảnh.'); } finally { URL.revokeObjectURL(url); setVariantImageBusy(false); e.target.value = ''; }
                  }} />
                  {row.imageUrl && <div className="mt-2 flex items-center gap-2"><img src={row.imageUrl} alt="Ảnh màu" className="h-12 w-12 rounded object-cover" /><button type="button" className="text-xs underline" onClick={() => setRow((r) => ({ ...r, imageUrl: '' }))}>Bỏ ảnh</button></div>}
                  {variantImageError && <p className="text-xs text-red-600">{variantImageError}</p>}
                </Field>
                <div className="flex items-end gap-2">
                  <button className="btn btn-primary" disabled={busy}>{editing ? <Save size={16} /> : <Plus size={16} />} {editing ? 'Lưu' : 'Thêm'}</button>
                  {editing && <button type="button" className="btn btn-outline" onClick={() => { setEditing(null); setRow({ size: '', color: '', colorHex: '#B91C1C', imageUrl: '' }); setErrs({}); setVariantImageError(''); }}>Hủy</button>}
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-500">Dùng mục ‘Thêm một Size cho nhiều màu’ ở phía trên để chọn nhiều màu đã có cho cùng một Size. Khi tạo màu mới, tải ảnh hoặc dán link một lần; các Size sau của màu đó tự dùng chung ảnh. Mỗi tổ hợp Size + màu có tồn kho riêng.</p>
            </form>
          )}
        </>
      )}
      {delV && <ConfirmDialog danger busy={busy} title="Xóa biến thể" confirmText="Xóa" onClose={() => setDelV(null)} onConfirm={remove} message={<>Xóa biến thể <b>{delV.color} / {delV.size}</b>? Chỉ xóa được khi biến thể chưa có giao dịch kho.</>} />}
    </Modal>
  );
}
