/* ============================================================
   CC SHOP — Admin Dashboard JavaScript
   Products / Videos / Orders CRUD
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  setupTabs();
  setupLogout();
  loadProducts();
  loadVideos();
  loadOrders();
  setupProductForm();
  setupVideoForm();
});

// ============================================================
//  AUTH CHECK
// ============================================================
async function checkAuth() {
  try {
    const res = await fetch('/api/auth/check');
    const data = await res.json();
    if (!data.isAdmin) {
      window.location.href = '/login.html';
    }
  } catch {
    window.location.href = '/login.html';
  }
}

// ============================================================
//  TABS
// ============================================================
function setupTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });
}

// ============================================================
//  LOGOUT
// ============================================================
function setupLogout() {
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch('/api/logout');
    window.location.href = '/login.html';
  });
}

// ============================================================
//  TOAST
// ============================================================
function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' error' : '');
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ============================================================
//  PRODUCTS
// ============================================================
let adminProducts = [];
let editingProductId = null;

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    adminProducts = await res.json();
    renderProductsTable();
  } catch (err) {
    console.error('Error loading products:', err);
  }
}

function renderProductsTable() {
  const tbody = document.getElementById('productsTableBody');
  if (adminProducts.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">ยังไม่มีสินค้า</td></tr>';
    return;
  }

  tbody.innerHTML = adminProducts.map(p => `
    <tr>
      <td><img src="${p.image}" alt="${p.name}" class="table-img" onerror="this.src='https://via.placeholder.com/50x50/1a1a2e/8b5cf6?text=N/A'"></td>
      <td>${p.name}</td>
      <td class="price-cell">฿${p.price.toLocaleString()}</td>
      <td>
        <div class="table-actions">
          <button class="action-btn edit" onclick="editProduct('${p.id}')">✏️ แก้ไข</button>
          <button class="action-btn delete" onclick="deleteProduct('${p.id}')">🗑 ลบ</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function setupProductForm() {
  const form = document.getElementById('productForm');
  const cancelBtn = document.getElementById('prodCancelBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('prodName').value.trim();
    const price = document.getElementById('prodPrice').value.trim();
    const image = document.getElementById('prodImage').value.trim();

    if (!name || !price) return;

    try {
      if (editingProductId) {
        // UPDATE
        await fetch('/api/products/' + editingProductId, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, price: Number(price), image })
        });
        showToast('แก้ไขสินค้าสำเร็จ ✔');
        cancelEditProduct();
      } else {
        // CREATE
        await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, price: Number(price), image })
        });
        showToast('เพิ่มสินค้าสำเร็จ ✔');
      }

      form.reset();
      loadProducts();
    } catch (err) {
      showToast('เกิดข้อผิดพลาด', 'error');
    }
  });

  cancelBtn.addEventListener('click', cancelEditProduct);
}

function editProduct(id) {
  const product = adminProducts.find(p => p.id === id);
  if (!product) return;

  editingProductId = id;
  document.getElementById('prodName').value = product.name;
  document.getElementById('prodPrice').value = product.price;
  document.getElementById('prodImage').value = product.image;
  document.getElementById('prodSubmitBtn').textContent = '💾 บันทึกการแก้ไข';
  document.getElementById('prodCancelBtn').style.display = 'inline-block';

  // Scroll to form
  document.getElementById('productForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function cancelEditProduct() {
  editingProductId = null;
  document.getElementById('productForm').reset();
  document.getElementById('prodSubmitBtn').textContent = '➕ เพิ่มสินค้า';
  document.getElementById('prodCancelBtn').style.display = 'none';
}

async function deleteProduct(id) {
  if (!confirm('ต้องการลบสินค้านี้ใช่ไหม?')) return;

  try {
    await fetch('/api/products/' + id, { method: 'DELETE' });
    showToast('ลบสินค้าสำเร็จ');
    loadProducts();
  } catch (err) {
    showToast('เกิดข้อผิดพลาด', 'error');
  }
}

// ============================================================
//  VIDEOS
// ============================================================
async function loadVideos() {
  try {
    const res = await fetch('/api/videos');
    const videos = await res.json();
    renderVideosTable(videos);
  } catch (err) {
    console.error('Error loading videos:', err);
  }
}

function renderVideosTable(videos) {
  const tbody = document.getElementById('videosTableBody');
  if (videos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" class="empty-cell">ยังไม่มีวิดีโอ</td></tr>';
    return;
  }

  tbody.innerHTML = videos.map(v => `
    <tr>
      <td>${v.title}</td>
      <td style="max-width:250px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
        <a href="${v.url}" target="_blank" style="color: var(--accent-blue);">${v.url}</a>
      </td>
      <td>
        <div class="table-actions">
          <button class="action-btn delete" onclick="deleteVideo('${v.id}')">🗑 ลบ</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function setupVideoForm() {
  const form = document.getElementById('videoForm');
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('vidTitle').value.trim();
    const fileInput = document.getElementById('vidFile');
    const file = fileInput.files[0];

    if (!title || !file) return;

    submitBtn.textContent = '⏳ กำลังอัปโหลด...';
    submitBtn.disabled = true;

    try {
      // 1. Upload file
      const formData = new FormData();
      formData.append('videoFile', file);

      const uploadRes = await fetch('/api/upload-video', {
        method: 'POST',
        body: formData
      });
      const uploadData = await uploadRes.json();

      if (!uploadData.success) {
        throw new Error(uploadData.message || 'อัปโหลดไม่สำเร็จ');
      }

      // 2. Save video entry
      const url = uploadData.url;
      await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, url })
      });

      showToast('เพิ่มวิดีโอสำเร็จ ✔');
      form.reset();
      loadVideos();
    } catch (err) {
      console.error(err);
      showToast(err.message || 'เกิดข้อผิดพลาด', 'error');
    } finally {
      submitBtn.textContent = '➕ เพิ่มวิดีโอ';
      submitBtn.disabled = false;
    }
  });
}

async function deleteVideo(id) {
  if (!confirm('ต้องการลบวิดีโอนี้ใช่ไหม?')) return;

  try {
    await fetch('/api/videos/' + id, { method: 'DELETE' });
    showToast('ลบวิดีโอสำเร็จ');
    loadVideos();
  } catch (err) {
    showToast('เกิดข้อผิดพลาด', 'error');
  }
}

// ============================================================
//  ORDERS
// ============================================================
async function loadOrders() {
  try {
    const res = await fetch('/api/orders');
    const orders = await res.json();
    renderOrdersTable(orders);
  } catch (err) {
    console.error('Error loading orders:', err);
  }
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('ordersTableBody');
  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">ยังไม่มีคำสั่งซื้อ</td></tr>';
    return;
  }

  tbody.innerHTML = orders.map(o => {
    const itemsList = o.items.map(i => `<div><strong>${i.name}</strong> × ${i.qty} = ฿${(i.price * i.qty).toLocaleString()}</div>`).join('');
    const date = new Date(o.createdAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });

    return `
      <tr>
        <td style="font-size:0.78rem; color: var(--text-muted);">${o.id}</td>
        <td><strong>${o.customerName}</strong></td>
        <td>${o.phone}</td>
        <td><div class="order-items-list">${itemsList}</div></td>
        <td class="price-cell">฿${o.total.toLocaleString()}</td>
        <td style="max-width:150px; font-size:0.82rem;">${o.address}</td>
        <td style="font-size:0.82rem; white-space:nowrap;">${date}</td>
        <td>
          <div class="table-actions">
            <button class="action-btn delete" onclick="deleteOrder('${o.id}')">🗑 ลบ</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function deleteOrder(id) {
  if (!confirm('ต้องการลบออเดอร์นี้ใช่ไหม?')) return;

  try {
    await fetch('/api/orders/' + id, { method: 'DELETE' });
    showToast('ลบออเดอร์สำเร็จ');
    loadOrders();
  } catch (err) {
    showToast('เกิดข้อผิดพลาด', 'error');
  }
}
