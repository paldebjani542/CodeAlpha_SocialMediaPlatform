const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'socialmedia.sqlite');
let db = null;

function saveDatabase() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runQuery(sql, params = []) {
  db.run(sql, params);
  const idRow = queryOne('SELECT last_insert_rowid() AS id');
  saveDatabase();
  return { lastInsertRowid: idRow ? idRow.id : null };
}

async function initDatabase() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      bio TEXT DEFAULT 'Building cool things on the web.',
      location TEXT DEFAULT 'India',
      avatar_color TEXT DEFAULT '#4f46e5',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      tag TEXT DEFAULT 'General',
      image_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(post_id, user_id),
      FOREIGN KEY (post_id) REFERENCES posts(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS followers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id),
      FOREIGN KEY (following_id) REFERENCES users(id)
    );
  `);

  const userCount = queryOne('SELECT COUNT(*) AS count FROM users');
  if (userCount.count === 0) {
    const hash = bcrypt.hashSync('password123', 10);
    const seedUsers = [
      ['Debjani Pal', 'paldebjani542', 'debjani@example.com', hash, 'Full Stack Development Intern at CodeAlpha | Building clean web apps with JS & Express.', 'West Bengal, India', '#4f46e5'],
      ['Aarav Sen', 'aarav_dev', 'aarav@example.com', hash, 'Frontend enthusiast & UI designer exploring CSS Grid and Web Accessibility.', 'Kolkata, India', '#0ea5e9'],
      ['Riya Das', 'riya_codes', 'riya@example.com', hash, 'Backend developer focused on REST APIs, databases, and scalable architectures.', 'Bengaluru, India', '#10b981'],
      ['Kabir Mehta', 'kabir_tech', 'kabir@example.com', hash, 'Open-source contributor, coffee lover, and lifelong learner.', 'Pune, India', '#f59e0b']
    ];

    for (const u of seedUsers) {
      db.run(
        `INSERT INTO users (name, username, email, password_hash, bio, location, avatar_color)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        u
      );
    }

    const seedPosts = [
      [1, 'Excited to launch PulseConnect — a full-stack social media platform built with HTML, CSS, JavaScript, Express.js, and SQLite for my CodeAlpha Full Stack Development Internship!', 'CodeAlpha', ''],
      [2, 'Tip of the day: Designing responsive layouts gets 10x cleaner when you combine CSS Grid for page structure with Flexbox for component alignment.', 'WebDev', ''],
      [3, 'Just finished structuring relational SQL tables for users, posts, comments, likes, and followers. Clean foreign keys and unique constraints save so many headaches later!', 'Backend', ''],
      [4, 'What is everyone building this weekend? Drop your current project or tech stack in the comments below!', 'Community', '']
    ];

    for (const p of seedPosts) {
      db.run('INSERT INTO posts (user_id, content, tag, image_url) VALUES (?, ?, ?, ?)', p);
    }

    db.run('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)', [1, 2, 'Awesome work, Debjani! The UI looks super clean and responsive.']);
    db.run('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)', [1, 3, 'Great job implementing the full backend + SQLite persistence!']);
    db.run('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)', [3, 1, 'Totally agree — unique constraints on likes and followers keep data rock solid.']);

    db.run('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [1, 2]);
    db.run('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [1, 3]);
    db.run('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [1, 4]);
    db.run('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [2, 1]);
    db.run('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [3, 1]);

    db.run('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', [1, 2]);
    db.run('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', [1, 3]);
    db.run('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', [2, 1]);
    db.run('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', [3, 1]);
    db.run('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', [4, 1]);
  }

  saveDatabase();
  console.log('SQLite database initialized at:', DB_PATH);
}

module.exports = { initDatabase, queryAll, queryOne, runQuery };
