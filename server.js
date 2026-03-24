const express = require('express');
const cors = require('cors');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const ADMIN_CREDENTIALS = {
  email: 'admin@site.com',
  password: 'admin123'
};

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

const uploadsDir = path.join(__dirname, 'uploads');
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const contentFile = path.join(dataDir, 'content.json');
const settingsFile = path.join(dataDir, 'settings.json');
const analyticsFile = path.join(dataDir, 'analytics.json');

function initDataFiles() {
  if (!fs.existsSync(contentFile)) {
    fs.writeFileSync(contentFile, JSON.stringify({ type: null, url: null, filename: null, originalName: null, size: 0, uploadedAt: null }, null, 2));
  }
  if (!fs.existsSync(settingsFile)) {
    fs.writeFileSync(settingsFile, JSON.stringify({
      whatsapp_number: '+1234567890',
      boost: { enabled: false, start_date: null, end_date: null, base_count: 2847, hourly_increment: 12 }
    }, null, 2));
  }
  if (!fs.existsSync(analyticsFile)) {
    fs.writeFileSync(analyticsFile, JSON.stringify({ total_visits: 0, total_clicks: 0, visit_logs: [], click_logs: [] }, null, 2));
  }
}
initDataFiles();

function readJSON(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch (e) { return null; }
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function calculateSocialProofCount(boost) {
  if (!boost || !boost.enabled || !boost.start_date) return boost ? (boost.base_count || 2847) : 2847;
  const now = new Date();
  const startDate = new Date(boost.start_date);
  const endDate = boost.end_date ? new Date(boost.end_date) : null;
  if (now < startDate) return boost.base_count || 2847;
  if (endDate && now > endDate) {
    const totalHours = Math.floor((endDate - startDate) / 3600000);
    return (boost.base_count || 2847) + totalHours * (boost.hourly_increment || 12);
  }
  const hoursElapsed = Math.floor((now - startDate) / 3600000);
  return (boost.base_count || 2847) + hoursElapsed * (boost.hourly_increment || 12);
}

function authenticateToken(req, res, next) {
  const token = (req.headers['authorization'] || '').split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `${uuidv4()}-${file.originalname}`)
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg','image/jpg','image/png','image/gif','video/mp4'];
  allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error('Invalid file type. Only JPG, PNG, GIF, MP4 allowed.'), false);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// ==================== API ROUTES ====================

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
    const token = jwt.sign({ email, role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
    return res.json({ token, message: 'Login successful' });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

app.get('/api/content', (req, res) => {
  const content = readJSON(contentFile);
  if (!content || !content.type) return res.status(404).json({ error: 'No content uploaded yet' });
  res.json(content);
});

app.post('/api/content/upload', authenticateToken, upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const oldContent = readJSON(contentFile);
    if (oldContent && oldContent.filename) {
      const oldPath = path.join(uploadsDir, oldContent.filename);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    const type = req.file.mimetype.startsWith('video/') ? 'video' : 'image';
    const contentData = { type, url: `/uploads/${req.file.filename}`, filename: req.file.filename, originalName: req.file.originalname, size: req.file.size, uploadedAt: new Date().toISOString() };
    writeJSON(contentFile, contentData);
    res.json({ message: 'File uploaded successfully', content: contentData });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

app.delete('/api/content', authenticateToken, (req, res) => {
  const content = readJSON(contentFile);
  if (!content || !content.filename) return res.status(404).json({ error: 'No content to delete' });
  const filePath = path.join(uploadsDir, content.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  writeJSON(contentFile, { type: null, url: null, filename: null, originalName: null, size: 0, uploadedAt: null });
  res.json({ message: 'Content deleted successfully' });
});

app.get('/api/settings', (req, res) => {
  const settings = readJSON(settingsFile);
  if (!settings) return res.json({ whatsapp_number: '' });
  res.json({ whatsapp_number: settings.whatsapp_number || '', boost_active: !!(settings.boost && settings.boost.enabled) });
});

app.get('/api/social-proof', (req, res) => {
  const settings = readJSON(settingsFile);
  const count = calculateSocialProofCount(settings ? settings.boost : null);
  res.json({ count });
});

app.put('/api/settings', authenticateToken, (req, res) => {
  const { whatsapp_number, boost } = req.body;
  if (whatsapp_number === undefined) return res.status(400).json({ error: 'whatsapp_number is required' });
  const currentSettings = readJSON(settingsFile) || {};
  const newSettings = {
    whatsapp_number,
    boost: boost || currentSettings.boost || { enabled: false, start_date: null, end_date: null, base_count: 2847, hourly_increment: 12 }
  };
  writeJSON(settingsFile, newSettings);
  res.json({ message: 'Settings updated successfully', settings: newSettings });
});

app.post('/api/analytics/visit', (req, res) => {
  const analytics = readJSON(analyticsFile) || { total_visits: 0, total_clicks: 0, visit_logs: [], click_logs: [] };
  analytics.total_visits++;
  analytics.visit_logs.unshift({ id: uuidv4(), timestamp: new Date().toISOString(), userAgent: req.body.userAgent || req.headers['user-agent'], referrer: req.body.referrer || '', ip: req.ip });
  if (analytics.visit_logs.length > 1000) analytics.visit_logs = analytics.visit_logs.slice(0, 1000);
  writeJSON(analyticsFile, analytics);
  res.json({ message: 'Visit tracked' });
});

app.post('/api/analytics/click', (req, res) => {
  const analytics = readJSON(analyticsFile) || { total_visits: 0, total_clicks: 0, visit_logs: [], click_logs: [] };
  analytics.total_clicks++;
  analytics.click_logs.unshift({ id: uuidv4(), timestamp: new Date().toISOString(), type: req.body.type || 'whatsapp_click', ip: req.ip });
  if (analytics.click_logs.length > 1000) analytics.click_logs = analytics.click_logs.slice(0, 1000);
  writeJSON(analyticsFile, analytics);
  res.json({ message: 'Click tracked' });
});

app.get('/api/analytics', authenticateToken, (req, res) => {
  const analytics = readJSON(analyticsFile) || { total_visits: 0, total_clicks: 0, visit_logs: [], click_logs: [] };
  const ctr = analytics.total_visits > 0 ? ((analytics.total_clicks / analytics.total_visits) * 100).toFixed(2) : 0;
  res.json({ ...analytics, click_through_rate: parseFloat(ctr) });
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'File too large. Maximum size is 5MB.' });
    return res.status(400).json({ error: error.message });
  }
  if (error) return res.status(400).json({ error: error.message });
  next();
});

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/go', (req, res) => res.sendFile(path.join(__dirname, 'public', 'redirect.html')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Admin: http://localhost:${PORT}/admin`);
});
