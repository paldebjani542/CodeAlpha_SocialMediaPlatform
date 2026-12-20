const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { queryOne, runQuery } = require('../db/database');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const AVATAR_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

router.post('/register', (req, res) => {
  try {
    const { name, username, email, password, bio, location } = req.body;
    if (!name || !username || !email || !password) {
      return res.status(400).json({ error: 'Name, username, email, and password are required.' });
    }
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanUsername.length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 alphanumeric characters.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = queryOne('SELECT id FROM users WHERE email = ? OR username = ?', [cleanEmail, cleanUsername]);
    if (existing) {
      return res.status(409).json({ error: 'Email or username is already taken.' });
    }

    const hash = bcrypt.hashSync(password, 10);
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const result = runQuery(
      `INSERT INTO users (name, username, email, password_hash, bio, location, avatar_color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        cleanUsername,
        cleanEmail,
        hash,
        (bio || 'Exploring PulseConnect!').trim(),
        (location || 'India').trim(),
        color
      ]
    );

    const user = {
      id: result.lastInsertRowid,
      name: name.trim(),
      username: cleanUsername,
      email: cleanEmail,
      avatar_color: color
    };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ message: 'Account created!', token, user });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed.' });
  }
});

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const row = queryOne('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: row.id,
      name: row.name,
      username: row.username,
      email: row.email,
      avatar_color: row.avatar_color
    };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    res.json({ message: 'Signed in!', token, user });
  } catch (err) {
    res.status(500).json({ error: 'Sign in failed.' });
  }
});

router.get('/me', authenticateToken, (req, res) => {
  const user = queryOne(
    'SELECT id, name, username, email, bio, location, avatar_color, created_at FROM users WHERE id = ?',
    [req.user.id]
  );
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ user });
});

module.exports = router;
