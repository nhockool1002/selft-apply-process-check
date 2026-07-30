const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbDir = path.join(__dirname, '../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = process.env.DB_PATH || path.join(dbDir, 'cv_tracker.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err.message);
  } else {
    console.log(`Connected to SQLite database at: ${dbPath}`);
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      position TEXT DEFAULT '',
      applied_date TEXT NOT NULL,
      status TEXT DEFAULT 'APPLIED',
      interview_date TEXT DEFAULT '',
      start_date TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating table:', err.message);
      return;
    }

    // Ensure start_date column exists for older DB instances
    db.run("ALTER TABLE applications ADD COLUMN start_date TEXT DEFAULT ''", () => {});

    // Seed sample data if empty
    db.get('SELECT COUNT(*) AS count FROM applications', [], (err, row) => {
      if (!err && row.count === 0) {
        console.log('Seeding initial demo data...');
        const stmt = db.prepare(`
          INSERT INTO applications (company, position, applied_date, status, interview_date, notes)
          VALUES (?, ?, ?, ?, ?, ?)
        `);

        const today = new Date().toISOString().split('T')[0];
        
        stmt.run('Công ty Công Nghệ A', 'Senior Backend Engineer', today, 'REJECTED', '', 'Bị từ chối qua Email sau vòng CV');
        stmt.run('Công ty B Solution', 'Fullstack Developer (Node/React)', today, 'INTERVIEW', '2026-08-05 14:00', 'Sắp xếp phỏng vấn vòng 1 với HR & Tech Lead');
        stmt.run('Tập đoàn C Global', 'Frontend Developer (Vue/React)', today, 'OFFERED', '2026-07-28 10:00', 'Đã nhận Offer - Lương thỏa thuận tốt');
        stmt.run('Startup D Tech', 'NodeJS Microservices Lead', today, 'APPLIED', '', 'Đã gửi CV qua LinkedIn, đang chờ phản hồi');

        stmt.finalize();
      }
    });
  });
});

module.exports = db;
