const path = require('path');
const fs = require('fs');
const express = require('express');
const session = require('express-session');
const multer = require('multer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Session setup
app.use(session({
  secret: process.env.SESSION_SECRET || 'replace-with-a-secure-random-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(PUBLIC_DIR));

// Multer storage
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename: function(req, file, cb) {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-');
    const stamp = Date.now();
    cb(null, `${base}-${stamp}${ext}`);
  }
});
const upload = multer({ storage });

// Helpers
function readContent() {
  try {
    const raw = fs.readFileSync(CONTENT_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return {};
  }
}

function writeContent(obj) {
  fs.writeFileSync(CONTENT_FILE, JSON.stringify(obj, null, 2), 'utf8');
}

function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.status(401).json({ ok: false, error: 'No autorizado' });
}

// Auth
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'replace-with-a-secure-password';

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASSWORD) {
    req.session.user = { username };
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false, error: 'Credenciales invÃ¡lidas' });
});

app.get('/api/admin/session', (req, res) => {
  res.json({ ok: true, loggedIn: !!(req.session && req.session.user) });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// Content API
app.get('/api/content', (req, res) => {
  const content = readContent();
  res.json({ ok: true, content });
});

app.get('/api/admin/content', requireAuth, (req, res) => {
  const content = readContent();
  res.json({ ok: true, content });
});

app.put('/api/admin/content', requireAuth, (req, res) => {
  const { content } = req.body || {};
  if (!content || typeof content !== 'object') {
    return res.status(400).json({ ok: false, error: 'Contenido invÃ¡lido' });
  }
  try {
    writeContent(content);
    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'No se pudo guardar' });
  }
});

app.post('/api/admin/upload', requireAuth, upload.single('file'), (req, res) => {
  const relPath = `/uploads/${req.file.filename}`;
  res.json({ ok: true, url: relPath });
});

// Fallback for SPA-like admin routes
app.get('/admin', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'admin', 'login.html'));
});

app.listen(PORT, () => {
  console.log(`Clinica IPS server running on http://localhost:${PORT}`);
});


