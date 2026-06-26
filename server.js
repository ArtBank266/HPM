const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Paths to JSON data files ---
const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const VIDEOS_FILE = path.join(DATA_DIR, 'videos.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

// --- Hardcoded Admin Credentials ---
const ADMIN_USER = 'Admin';
const ADMIN_PASS = '123456789';

// --- Middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'hpm-bioagro-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// --- Multer Setup ---
const uploadDir = path.join(__dirname, 'public', 'uploads', 'videos');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, 'vid-' + Date.now() + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit
});

// --- Helper: Read / Write JSON ---
function readJSON(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// --- Auth Middleware ---
function requireAdmin(req, res, next) {
  if (req.session && req.session.role === 'admin') {
    return next();
  }
  return res.status(401).json({ error: 'กรุณาล็อกอินก่อนเข้าใช้งาน' });
}

function requireLogin(req, res, next) {
  if (req.session && req.session.role) {
    return next();
  }
  return res.status(401).json({ error: 'กรุณาล็อกอินก่อน' });
}

// ============================================================
//  PAGE ROUTES (must be BEFORE static middleware)
// ============================================================

// Root: if logged in redirect to shop or admin, else show login page
app.get('/', (req, res) => {
  if (req.session && req.session.role === 'admin') {
    return res.redirect('/admin.html');
  }
  if (req.session && req.session.role === 'customer') {
    return res.redirect('/shop.html');
  }
  // Not logged in — serve login page
  return res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Shop page: require login
app.get('/shop.html', (req, res) => {
  if (req.session && req.session.role) {
    return res.sendFile(path.join(__dirname, 'public', 'shop.html'));
  }
  return res.redirect('/');
});

// Admin page: require admin role
app.get('/admin.html', (req, res) => {
  if (req.session && req.session.role === 'admin') {
    return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  }
  return res.redirect('/');
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================
//  AUTH ROUTES
// ============================================================

// Admin login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.role = 'admin';
    req.session.displayName = 'Admin';
    return res.json({ success: true, role: 'admin', message: 'ล็อกอินสำเร็จ' });
  }
  return res.status(401).json({ success: false, message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
});

// Social login (Facebook / LINE) — simulated
app.post('/api/social-login', (req, res) => {
  const { provider, displayName } = req.body;
  if (!provider) {
    return res.status(400).json({ success: false, message: 'กรุณาเลือกช่องทางล็อกอิน' });
  }
  req.session.role = 'customer';
  req.session.provider = provider; // 'facebook' or 'line'
  req.session.displayName = displayName || ('ผู้ใช้ ' + provider);
  return res.json({ success: true, role: 'customer', message: 'ล็อกอินสำเร็จ' });
});

// Logout
app.get('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, message: 'ล็อกเอาท์สำเร็จ' });
});

// Auth check
app.get('/api/auth/check', (req, res) => {
  if (req.session && req.session.role) {
    return res.json({
      loggedIn: true,
      role: req.session.role,
      displayName: req.session.displayName || '',
      provider: req.session.provider || '',
      isAdmin: req.session.role === 'admin'
    });
  }
  res.json({ loggedIn: false, role: null, isAdmin: false });
});

// ============================================================
//  PRODUCT ROUTES
// ============================================================
app.get('/api/products', (req, res) => {
  const products = readJSON(PRODUCTS_FILE);
  res.json(products);
});

app.post('/api/products', requireAdmin, (req, res) => {
  const products = readJSON(PRODUCTS_FILE);
  const newProduct = {
    id: 'prod-' + uuidv4().slice(0, 8),
    name: req.body.name,
    price: Number(req.body.price),
    image: req.body.image || ''
  };
  products.push(newProduct);
  writeJSON(PRODUCTS_FILE, products);
  res.json({ success: true, product: newProduct });
});

app.put('/api/products/:id', requireAdmin, (req, res) => {
  let products = readJSON(PRODUCTS_FILE);
  const index = products.findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'ไม่พบสินค้า' });

  products[index] = {
    ...products[index],
    name: req.body.name || products[index].name,
    price: req.body.price !== undefined ? Number(req.body.price) : products[index].price,
    image: req.body.image !== undefined ? req.body.image : products[index].image
  };
  writeJSON(PRODUCTS_FILE, products);
  res.json({ success: true, product: products[index] });
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  let products = readJSON(PRODUCTS_FILE);
  products = products.filter(p => p.id !== req.params.id);
  writeJSON(PRODUCTS_FILE, products);
  res.json({ success: true });
});

// ============================================================
//  VIDEO ROUTES
// ============================================================
app.get('/api/videos', (req, res) => {
  const videos = readJSON(VIDEOS_FILE);
  res.json(videos);
});

// Upload Video File
app.post('/api/upload-video', requireAdmin, upload.single('videoFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'ไม่มีไฟล์อัปโหลด' });
  }
  const fileUrl = '/uploads/videos/' + req.file.filename;
  res.json({ success: true, url: fileUrl });
});

app.post('/api/videos', requireAdmin, (req, res) => {
  const videos = readJSON(VIDEOS_FILE);
  const newVideo = {
    id: 'vid-' + uuidv4().slice(0, 8),
    title: req.body.title,
    url: req.body.url
  };
  videos.push(newVideo);
  writeJSON(VIDEOS_FILE, videos);
  res.json({ success: true, video: newVideo });
});

app.delete('/api/videos/:id', requireAdmin, (req, res) => {
  let videos = readJSON(VIDEOS_FILE);
  videos = videos.filter(v => v.id !== req.params.id);
  writeJSON(VIDEOS_FILE, videos);
  res.json({ success: true });
});

// ============================================================
//  ORDER ROUTES
// ============================================================
app.get('/api/orders', requireAdmin, (req, res) => {
  const orders = readJSON(ORDERS_FILE);
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const orders = readJSON(ORDERS_FILE);
  const newOrder = {
    id: 'order-' + uuidv4().slice(0, 8),
    items: req.body.items || [],
    total: Number(req.body.total) || 0,
    customerName: req.body.customerName || '',
    phone: req.body.phone || '',
    address: req.body.address || '',
    createdAt: new Date().toISOString()
  };
  orders.push(newOrder);
  writeJSON(ORDERS_FILE, orders);
  res.json({ success: true, order: newOrder });
});

app.delete('/api/orders/:id', requireAdmin, (req, res) => {
  let orders = readJSON(ORDERS_FILE);
  orders = orders.filter(o => o.id !== req.params.id);
  writeJSON(ORDERS_FILE, orders);
  res.json({ success: true });
});

// ============================================================
//  START SERVER
// ============================================================
app.listen(PORT, () => {
  console.log(`🌿 HPM BIOAGRO server is running at http://localhost:${PORT}`);
  console.log(`🔑 Admin: Admin / 123456789`);
});
