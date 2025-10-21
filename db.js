// db.js — initialize sqlite DB and seed some data
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

require('dotenv').config();
const DB_FILE = process.env.DB_FILE || './data/bilim.db';
const dir = path.dirname(DB_FILE);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
if (fs.existsSync(DB_FILE)) {
  console.log(DB_FILE + ' already exists — will open and ensure tables.');
}

const db = new sqlite3.Database(DB_FILE);

db.serialize(() => {
  // registrations table (from contact form)
  db.run(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      course TEXT NOT NULL,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // contacts table (messages)
  db.run(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT,
      subject TEXT,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // courses table (seeded)
  db.run(`
    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE,
      title TEXT,
      description TEXT,
      duration TEXT,
      price INTEGER
    )
  `);

  // teachers table (seeded)
  db.run(`
    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      bio TEXT,
      experience TEXT
    )
  `);

  // stats table (optional counters)
  db.run(`
    CREATE TABLE IF NOT EXISTS stats (
      key TEXT PRIMARY KEY,
      value INTEGER
    )
  `);

  // seed courses if empty
  db.get("SELECT COUNT(*) as cnt FROM courses", (err, row) => {
    if (err) return console.error(err);
    if (row.cnt === 0) {
      const courses = [
        ['programming', 'Dasturlash Asoslari', 'Python, JavaScript va boshqa tillar. Noldan professionallikka.', '3 oy', 600000],
        ['english', 'Ingliz Tili', "IELTS va TOEFL tayyorgarligi, boshlang'ichdan ilg'or.", '6 oy', 400000],
        ['math', 'Matematika', "Maktab va universitet tayyorligi, testlar.", '4 oy', 350000]
      ];
      const stmt = db.prepare("INSERT INTO courses (slug, title, description, duration, price) VALUES (?, ?, ?, ?, ?)");
      for (const c of courses) stmt.run(c);
      stmt.finalize();
      console.log('Seeded courses');
    }
  });

  // seed teachers if empty
  db.get("SELECT COUNT(*) as cnt FROM teachers", (err, row) => {
    if (err) return console.error(err);
    if (row.cnt === 0) {
      const teachers = [
        ['Aziza Alimova', 'Dasturlash bo\'yicha o\'qituvchi', '5 yil'],
        ['Dilshod Rahimov', 'Ingliz tili o\'qituvchisi', '7 yil'],
        ['Sanjar Ismoilov', 'Matematika o\'qituvchisi', '8 yil']
      ];
      const stmt = db.prepare("INSERT INTO teachers (name, bio, experience) VALUES (?, ?, ?)");
      for (const t of teachers) stmt.run(t);
      stmt.finalize();
      console.log('Seeded teachers');
    }
  });

  // init stats if empty
  db.get("SELECT COUNT(*) as cnt FROM stats", (err, row) => {
    if (err) return console.error(err);
    if (row.cnt === 0) {
      const stmt = db.prepare("INSERT INTO stats (key, value) VALUES (?, ?)");
      stmt.run('registrations', 0);
      stmt.run('contacts', 0);
      stmt.finalize();
    }
  });

  console.log('DB initialization finished.');
});

db.close();
