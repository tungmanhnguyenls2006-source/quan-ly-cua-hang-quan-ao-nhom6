// Dữ liệu giả. Khi bạn Tùng có API thì thay phần này bằng fetch(...)
let products = [
  { id:1, name:"Áo thun basic", type:"Áo", price:150000, variants:[{size:"M",color:"Trắng",qty:20},{size:"L",color:"Đen",qty:3}] },
  { id:2, name:"Quần jean ống suông", type:"Quần", price:350000, variants:[{size:"29",color:"Xanh",qty:12},{size:"30",color:"Xanh",qty:4}] },
  { id:3, name:"Váy hoa nhí", type:"Váy", price:280000, variants:[{size:"S",color:"Hồng",qty:8}] },
];
let nextId = 4, editingId = null, draftVariants = [];
const $ = id => document.getElementById(id);
const money = n => Number(n).toLocaleString("vi-VN") + "đ";
const stock = p => p.variants.reduce((s,v) => s + v.qty, 0);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function login() {
  if ($("user").value === "admin" && $("pass").value === "123456") {
    $("login").classList.add("hidden"); $("app").classList.remove("hidden"); show("dash");
  } else $("loginError").textContent = "Sai tên đăng nhập hoặc mật khẩu";
}
function logout() { $("app").classList.add("hidden"); $("login").classList.remove("hidden"); $("pass").value = ""; $("loginError").textContent = ""; }
$("pass").addEventListener("keydown", e => { if (e.key === "Enter") login(); });

function show(name) {
  ["dash","list","form"].forEach(n => $(n).classList.toggle("hidden", n !== name));
  $("nav-dash").classList.toggle("active", name === "dash");
  $("nav-list").classList.toggle("active", name === "list" || name === "form");
  if (name === "dash") renderDash();
  if (name === "list") renderList();
}

function renderDash() {
  $("cProducts").textContent = products.length;
  $("cStock").textContent = products.reduce((s,p) => s + stock(p), 0);
  const low = [];
  products.forEach(p => p.variants.forEach(v => { if (v.qty < 5) low.push([p.name, v.size, v.color, v.qty]); }));
  $("cLow").textContent = low.length;
  $("lowBody").innerHTML = low.length
    ? low.map(r => "<tr>" + r.map(c => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("")
    : '<tr><td colspan="4">Không có hàng sắp hết</td></tr>';
}

function renderList() {
  const q = $("search").value.trim().toLowerCase();
  const rows = products.filter(p => p.name.toLowerCase().includes(q));
  $("listBody").innerHTML = rows.length ? rows.map(p => `
    <tr><td><div class="ph">ảnh</div></td><td>${esc(p.name)}</td><td>${esc(p.type)}</td>
    <td>${money(p.price)}</td><td>${stock(p)}</td>
    <td><button class="link" onclick="openForm(${p.id})">Sửa</button>
        <button class="link danger" onclick="removeProduct(${p.id})">Xóa</button></td></tr>`).join("")
    : '<tr><td colspan="6">Không tìm thấy sản phẩm</td></tr>';
}

function removeProduct(id) {
  const p = products.find(x => x.id === id);
  if (confirm("Xóa sản phẩm \"" + p.name + "\"?")) { products = products.filter(x => x.id !== id); renderList(); }
}

function openForm(id) {
  editingId = id || null;
  const p = products.find(x => x.id === id);
  $("formTitle").textContent = p ? "Sửa sản phẩm" : "Thêm sản phẩm";
  $("fName").value = p ? p.name : "";
  $("fType").value = p ? p.type : "Áo";
  $("fPrice").value = p ? p.price : "";
  draftVariants = p ? p.variants.map(v => ({...v})) : [{size:"",color:"",qty:0}];
  $("formError").textContent = "";
  renderVariants();
  show("form");
}

function renderVariants() {
  $("varBody").innerHTML = draftVariants.map((v,i) => `
    <tr><td><input value="${esc(v.size)}" oninput="draftVariants[${i}].size=this.value"></td>
    <td><input value="${esc(v.color)}" oninput="draftVariants[${i}].color=this.value"></td>
    <td><input type="number" min="0" value="${v.qty}" oninput="draftVariants[${i}].qty=Number(this.value)"></td>
    <td><button class="link danger" onclick="removeVariant(${i})">Xóa</button></td></tr>`).join("");
}
function addVariant() { draftVariants.push({size:"",color:"",qty:0}); renderVariants(); }
function removeVariant(i) { draftVariants.splice(i,1); renderVariants(); }

function saveProduct() {
  const name = $("fName").value.trim(), price = Number($("fPrice").value);
  if (!name) return $("formError").textContent = "Vui lòng nhập tên sản phẩm";
  if (!(price > 0)) return $("formError").textContent = "Giá phải lớn hơn 0";
  if (!draftVariants.length) return $("formError").textContent = "Cần ít nhất một biến thể";
  if (draftVariants.some(v => !v.size.trim() || !v.color.trim() || v.qty < 0)) return $("formError").textContent = "Biến thể cần có size, màu và số lượng không âm";
  const data = { name, type:$("fType").value, price, variants:draftVariants.map(v => ({...v})) };
  if (editingId) Object.assign(products.find(x => x.id === editingId), data);
  else products.push({ id:nextId++, ...data });
  show("list");
}
