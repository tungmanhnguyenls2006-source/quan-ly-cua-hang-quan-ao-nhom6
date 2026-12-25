export const fmtVND = (n) => new Intl.NumberFormat('vi-VN').format(n) + '₫';
export const fmtDate = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');
export const fmtDateTime = (s) => {
  if (!s) return '';
  const [d, t] = s.replace('T', ' ').split(' ');
  return `${t ? t.slice(0, 5) + ' ' : ''}${d.split('-').reverse().join('/')}`;
};

export const GENDERS = {
  WOMEN: 'Nữ', MEN: 'Nam', UNISEX: 'Unisex',
};

export const AGE_GROUPS = { ADULT: 'Người lớn', KIDS: 'Trẻ em', BABY: 'Em bé' };

// 18 danh mục thời trang đông / Giáng sinh (kind = kiểu hình minh họa)
export const CATEGORIES = [
  { name: 'Áo khoác lông vũ', kind: 'down', color: '#B91C1C' },
  { name: 'Áo len', kind: 'sweater', color: '#14532D' },
  { name: 'Áo nỉ & hoodie', kind: 'hoodie', color: '#9CA3AF' },
  { name: 'Áo Heattech', kind: 'tee', color: '#111111' },
  { name: 'Áo khoác fleece', kind: 'jacket', color: '#C8B49A' },
  { name: 'Áo khoác gió', kind: 'jacket', color: '#1E293B' },
  { name: 'Áo sơ mi', kind: 'shirt', color: '#B91C1C' },
  { name: 'Áo thun dài tay', kind: 'tee', color: '#F3EBDD' },
  { name: 'Quần jeans', kind: 'pants', color: '#1E3A5F' },
  { name: 'Quần kaki', kind: 'pants', color: '#C8B49A' },
  { name: 'Quần legging ấm', kind: 'legging', color: '#111111' },
  { name: 'Váy len', kind: 'dress', color: '#B91C1C' },
  { name: 'Đồ ngủ Giáng sinh', kind: 'onesie', color: '#14532D' },
  { name: 'Áo thun Giáng sinh', kind: 'xmastee', color: '#B91C1C' },
  { name: 'Khăn quàng', kind: 'scarf', color: '#B91C1C' },
  { name: 'Mũ len', kind: 'beanie', color: '#14532D' },
  { name: 'Găng tay', kind: 'gloves', color: '#111111' },
  { name: 'Tất & vớ', kind: 'socks', color: '#B91C1C' },
];
export const kindOf = (category) => CATEGORIES.find((c) => c.name === category)?.kind || 'sweater';

const pick = (names) => CATEGORIES.filter((c) => names.includes(c.name)).map((c) => c.name);

export const NAV = [
  {
    key: 'ADULT', label: 'NGƯỜI LỚN',
    groups: [
      { title: 'Áo', items: pick(['Áo khoác lông vũ','Áo len','Áo nỉ & hoodie','Áo sơ mi']) },
      { title: 'Quần & váy', items: pick(['Quần jeans','Quần kaki','Quần legging ấm','Váy len']) },
      { title: 'Đồ ngủ', items: pick(['Đồ ngủ Giáng sinh']) },
      { title: 'Khác', items: pick(['Khăn quàng','Mũ len','Găng tay','Tất & vớ']) },
    ],
  },
  {
    key: 'WOMEN', label: 'NỮ',
    groups: [
      { title: 'Áo khoác & áo ấm', items: pick(['Áo khoác lông vũ', 'Áo khoác fleece', 'Áo khoác gió', 'Áo len', 'Áo nỉ & hoodie']) },
      { title: 'Áo & đồ lót ấm', items: pick(['Áo Heattech', 'Áo thun dài tay', 'Áo sơ mi', 'Áo thun Giáng sinh']) },
      { title: 'Quần & váy', items: pick(['Váy len', 'Quần legging ấm', 'Quần jeans']) },
      { title: 'Phụ kiện', items: pick(['Khăn quàng', 'Mũ len', 'Găng tay', 'Tất & vớ']) },
    ],
  },
  {
    key: 'MEN', label: 'NAM',
    groups: [
      { title: 'Áo khoác & áo ấm', items: pick(['Áo khoác lông vũ', 'Áo khoác fleece', 'Áo khoác gió', 'Áo len', 'Áo nỉ & hoodie']) },
      { title: 'Áo', items: pick(['Áo Heattech', 'Áo sơ mi', 'Áo thun dài tay', 'Áo thun Giáng sinh']) },
      { title: 'Quần', items: pick(['Quần jeans', 'Quần kaki', 'Quần legging ấm']) },
      { title: 'Phụ kiện', items: pick(['Khăn quàng', 'Mũ len', 'Găng tay', 'Tất & vớ']) },
    ],
  },
  {
    key: 'KIDS', label: 'TRẺ EM',
    groups: [
      { title: 'Áo', items: pick(['Áo thun Giáng sinh', 'Áo len', 'Áo nỉ & hoodie', 'Áo Heattech']) },
      { title: 'Đồ ngủ Giáng sinh', items: pick(['Đồ ngủ Giáng sinh']) },
      { title: 'Phụ kiện', items: pick(['Mũ len', 'Găng tay', 'Tất & vớ', 'Khăn quàng']) },
    ],
  },
  {
    key: 'BABY', label: 'EM BÉ',
    groups: [
      { title: 'Áo liền thân & đồ ngủ', items: pick(['Đồ ngủ Giáng sinh']) },
      { title: 'Áo ấm', items: pick(['Áo thun Giáng sinh', 'Áo len', 'Áo Heattech']) },
      { title: 'Phụ kiện', items: pick(['Mũ len', 'Tất & vớ', 'Găng tay']) },
    ],
  },
];

export const PRODUCT_GROUPS = ['Áo', 'Quần', 'Váy', 'Đồ ngủ', 'Khác'];

// Menu cửa hàng: đối tượng tuổi và giới tính là hai tiêu chí độc lập.
export function navParams(key) {
  if (key === 'KIDS' || key === 'BABY' || key === 'ADULT') return `ageGroup=${key}`;
  return `gender=${key}&ageGroup=ADULT`;
}
