// server.js
require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const validator = require('validator');

const PORT = process.env.PORT || 3000;
const DB_FILE = process.env.DB_FILE || './data/bilim.db';

const app = express();
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: true // agar hatto frontend boshqa domendan bo'lsa, kerakli originlarni shu yerga qo'ying
}));

// Rate limiter
const limiter = rateLimit({
  windowMs: (parseInt(process.env.RATE_LIMIT_WINDOW_MIN || '15') * 60 * 1000),
  max: parseInt(process.env.RATE_LIMIT_MAX || '80'),
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// Serve static frontend (agar frontend shu loyihada bo'lsa 'public' papkasi)
app.use(express.static(path.join(__dirname, 'public')));

// Open DB
const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) {
    console.error('Could not open DB', err);
    process.exit(1);
  } else {
    console.log('Connected to SQLite DB at', DB_FILE);
  }
});

/* --- API ROUTES --- */

// GET /api/courses
app.get('/api/courses', (req, res) => {
  db.all('SELECT id, slug, title, description, duration, price FROM courses ORDER BY id', (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json({ data: rows });
  });
});

// GET /api/teachers
app.get('/api/teachers', (req, res) => {
  db.all('SELECT id, name, bio, experience FROM teachers ORDER BY id', (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    res.json({ data: rows });
  });
});

// GET /api/stats
app.get('/api/stats', (req, res) => {
  db.all('SELECT key, value FROM stats', (err, rows) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    const out = {};
    rows.forEach(r => out[r.key] = r.value);
    res.json({ data: out });
  });
});

// POST /api/register  (from registration form)
app.post('/api/register',
  // validation middleware
  body('name').trim().isLength({ min: 2 }).withMessage('Ism kerak'),
  body('phone').trim().isLength({ min: 5 }).withMessage('Telefon kerak'),
  body('course').trim().notEmpty().withMessage('Kurs tanlanishi kerak'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    // basic sanitize
    const name = req.body.name;
    let phone = req.body.phone;
    const course = req.body.course;
    const message = req.body.message ? String(req.body.message).slice(0, 1000) : null;

    // optional phone normalization
    phone = phone.replace(/[^\d+]/g, '');

    // insert
    const stmt = db.prepare('INSERT INTO registrations (name, phone, course, message) VALUES (?, ?, ?, ?)');
    stmt.run(name, phone, course, message, function(err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'DB insert error' });
      }

      // increment stats
      db.run("UPDATE stats SET value = value + 1 WHERE key = 'registrations'");

      res.json({ success: true, id: this.lastID });
    });
    stmt.finalize();
  }
);

// POST /api/contact  (contact form)
app.post('/api/contact',
  body('message').trim().isLength({ min: 3 }).withMessage('Xabar yozing'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const name = req.body.name ? String(req.body.name).slice(0, 200) : null;
    const email = req.body.email && validator.isEmail(String(req.body.email)) ? req.body.email : null;
    const subject = req.body.subject ? String(req.body.subject).slice(0, 200) : null;
    const message = String(req.body.message).slice(0, 2000);

    const stmt = db.prepare('INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)');
    stmt.run(name, email, subject, message, function(err) {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'DB insert error' });
      }
      db.run("UPDATE stats SET value = value + 1 WHERE key = 'contacts'");
      res.json({ success: true, id: this.lastID });
    });
    stmt.finalize();
  }
);

// simple health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// fallback: 404 JSON for API
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// start
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
