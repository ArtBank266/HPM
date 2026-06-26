/* ============================================================
   CC SHOP — Frontend App JavaScript
   Shopping Cart, Products, Videos, Checkout, Chat
   ============================================================ */

// --- State ---
let cart = JSON.parse(localStorage.getItem('cc_cart') || '[]');
let products = [];

// --- DOM Ready ---
document.addEventListener('DOMContentLoaded', () => {
  loadProducts();
  loadVideos();
  updateCartUI();
  setupNavbar();
  setupCartEvents();
  setupCheckout();
  setupChat();
});

// ============================================================
//  NAVBAR SCROLL EFFECT
// ============================================================
function setupNavbar() {
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if(confirm('ต้องการออกจากระบบหรือไม่?')) {
        await fetch('/api/logout');
        window.location.href = '/';
      }
    });
  }
}

// ============================================================
//  LOAD PRODUCTS
// ============================================================
async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    products = await res.json();
    renderProducts();
  } catch (err) {
    console.error('Error loading products:', err);
  }
}

function renderProducts() {
  const grid = document.getElementById('productGrid');
  if (products.length === 0) {
    grid.innerHTML = '<p style="text-align:center; color: var(--text-muted); grid-column: 1/-1;">ยังไม่มีสินค้า</p>';
    return;
  }
  grid.innerHTML = products.map((p, i) => `
    <div class="product-card" style="animation-delay: ${i * 0.1}s">
      <div class="product-image-wrapper">
        <img src="${p.image}" alt="${p.name}" class="product-image" onerror="this.src='https://via.placeholder.com/400x400/1a1a2e/8b5cf6?text=No+Image'">
      </div>
      <div class="product-info">
        <h3 class="product-name">${p.name}</h3>
        <p class="product-price">฿${p.price.toLocaleString()}</p>
        <button class="add-to-cart-btn" onclick="addToCart('${p.id}')" id="addBtn-${p.id}">
          🛒 หยิบใส่ตะกร้า
        </button>
      </div>
    </div>
  `).join('');
}

// ============================================================
//  LOAD VIDEOS
// ============================================================
async function loadVideos() {
  try {
    const res = await fetch('/api/videos');
    const videos = await res.json();
    renderVideos(videos);
  } catch (err) {
    console.error('Error loading videos:', err);
  }
}

function renderVideos(videos) {
  const grid = document.getElementById('videoGrid');
  if (videos.length === 0) {
    grid.innerHTML = '<p style="text-align:center; color: var(--text-muted);">ยังไม่มีวิดีโอ</p>';
    return;
  }
  grid.innerHTML = videos.map((v, i) => `
    <div class="video-card" style="animation-delay: ${i * 0.15}s">
      <div class="video-wrapper">
        <video src="${v.url}" controls playsinline preload="metadata"></video>
      </div>
      <div class="video-title">${v.title}</div>
    </div>
  `).join('');
}

// ============================================================
//  CART SYSTEM
// ============================================================
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      qty: 1
    });
  }

  saveCart();
  updateCartUI();

  // Button feedback
  const btn = document.getElementById('addBtn-' + productId);
  if (btn) {
    btn.classList.add('added');
    btn.innerHTML = '✔ เพิ่มแล้ว!';
    setTimeout(() => {
      btn.classList.remove('added');
      btn.innerHTML = '🛒 หยิบใส่ตะกร้า';
    }, 1200);
  }

  // Pulse badge
  const badge = document.getElementById('cartBadge');
  badge.classList.remove('pulse');
  void badge.offsetWidth; // reflow
  badge.classList.add('pulse');
}

function changeQuantity(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== productId);
  }

  saveCart();
  updateCartUI();
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.id !== productId);
  saveCart();
  updateCartUI();
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
}

function getCartCount() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function saveCart() {
  localStorage.setItem('cc_cart', JSON.stringify(cart));
}

function updateCartUI() {
  // Badge
  const badge = document.getElementById('cartBadge');
  const count = getCartCount();
  badge.textContent = count;
  badge.style.display = count > 0 ? 'flex' : 'none';

  // Cart items
  const cartItemsEl = document.getElementById('cartItems');
  const cartEmpty = document.getElementById('cartEmpty');
  const cartFooter = document.getElementById('cartFooter');

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `
      <div class="cart-empty">
        <span class="cart-empty-icon">🛒</span>
        <p>ยังไม่มีสินค้าในตะกร้า</p>
      </div>`;
    cartFooter.style.display = 'none';
    return;
  }

  cartFooter.style.display = 'block';
  cartItemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.name}" class="cart-item-image" onerror="this.src='https://via.placeholder.com/70x70/1a1a2e/8b5cf6?text=No+Img'">
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">฿${(item.price * item.qty).toLocaleString()}</div>
      </div>
      <div class="cart-item-actions">
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQuantity('${item.id}', -1)">−</button>
          <span class="qty-value">${item.qty}</span>
          <button class="qty-btn" onclick="changeQuantity('${item.id}', 1)">+</button>
        </div>
        <button class="remove-item-btn" onclick="removeFromCart('${item.id}')">🗑 ลบ</button>
      </div>
    </div>
  `).join('');

  // Total
  document.getElementById('cartTotalPrice').textContent = '฿' + getCartTotal().toLocaleString();
}

// ============================================================
//  CART SIDEBAR TOGGLE
// ============================================================
function setupCartEvents() {
  const toggleBtn = document.getElementById('cartToggleBtn');
  const closeBtn = document.getElementById('cartCloseBtn');
  const overlay = document.getElementById('cartOverlay');
  const sidebar = document.getElementById('cartSidebar');

  function openCart() {
    sidebar.classList.add('active');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    sidebar.classList.remove('active');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  toggleBtn.addEventListener('click', openCart);
  closeBtn.addEventListener('click', closeCart);
  overlay.addEventListener('click', closeCart);

  // Checkout button
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (cart.length === 0) return;
    closeCart();
    openCheckout();
  });
}

// ============================================================
//  CHECKOUT MODAL
// ============================================================
function setupCheckout() {
  const overlay = document.getElementById('checkoutOverlay');
  const closeBtn = document.getElementById('checkoutCloseBtn');
  const form = document.getElementById('checkoutForm');

  closeBtn.addEventListener('click', closeCheckout);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeCheckout();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitOrder();
  });

  // Success modal close
  document.getElementById('successCloseBtn').addEventListener('click', () => {
    document.getElementById('successOverlay').classList.remove('active');
  });
  document.getElementById('successOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'successOverlay') {
      document.getElementById('successOverlay').classList.remove('active');
    }
  });
}

function openCheckout() {
  // Fill order summary
  const summary = document.getElementById('orderSummary');
  summary.innerHTML = `
    <div class="order-summary-title">📦 รายการสินค้า</div>
    ${cart.map(item => `
      <div class="order-summary-item">
        <span>${item.name} × ${item.qty}</span>
        <span>฿${(item.price * item.qty).toLocaleString()}</span>
      </div>
    `).join('')}
  `;

  document.getElementById('checkoutTotalPrice').textContent = '฿' + getCartTotal().toLocaleString();
  document.getElementById('checkoutOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCheckout() {
  document.getElementById('checkoutOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

async function submitOrder() {
  const customerName = document.getElementById('customerName').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();

  if (!customerName || !phone || !address) {
    alert('กรุณากรอกข้อมูลให้ครบทุกช่อง');
    return;
  }

  const orderData = {
    items: cart.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      qty: item.qty
    })),
    total: getCartTotal(),
    customerName,
    phone,
    address
  };

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });

    const data = await res.json();
    if (data.success) {
      // Clear cart
      cart = [];
      saveCart();
      updateCartUI();

      // Close checkout, show success
      closeCheckout();
      document.getElementById('checkoutForm').reset();
      document.getElementById('successOverlay').classList.add('active');
    }
  } catch (err) {
    console.error('Error submitting order:', err);
    alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
  }
}

// ============================================================
//  CHAT WIDGET
// ============================================================
function setupChat() {
  const toggleBtn = document.getElementById('chatToggleBtn');
  const chatBox = document.getElementById('chatBox');
  const closeBtn = document.getElementById('chatBoxClose');
  const sendBtn = document.getElementById('chatSendBtn');
  const input = document.getElementById('chatInput');
  const messages = document.getElementById('chatMessages');

  toggleBtn.addEventListener('click', () => {
    chatBox.classList.toggle('active');
  });

  closeBtn.addEventListener('click', () => {
    chatBox.classList.remove('active');
  });

  function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'chat-msg user';
    userMsg.textContent = text;
    messages.appendChild(userMsg);

    input.value = '';
    messages.scrollTop = messages.scrollHeight;

    // Bot auto reply
    setTimeout(() => {
      const botMsg = document.createElement('div');
      botMsg.className = 'chat-msg bot';
      const replies = [
        'ขอบคุณสำหรับข้อความค่ะ! ทีมงานจะตอบกลับเร็วๆ นี้นะคะ 😊',
        'รับทราบค่ะ! หากต้องการสอบถามเพิ่มเติม ทักมาได้เลยนะคะ',
        'สวัสดีค่ะ! ยินดีให้บริการค่ะ มีอะไรให้ช่วยเพิ่มเติมไหมคะ? 🛍️',
        'ขอบคุณที่สนใจสินค้าของเราค่ะ! ทีมงานจะติดต่อกลับให้เร็วที่สุดนะคะ 💜'
      ];
      botMsg.textContent = replies[Math.floor(Math.random() * replies.length)];
      messages.appendChild(botMsg);
      messages.scrollTop = messages.scrollHeight;
    }, 1000);
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
}
