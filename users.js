const express = require('express');
const { queryAll, queryOne, runQuery } = require('../db/database');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Discover / Suggested users list
router.get('/', optionalAuth, (req, res) => {
  try {
    const currentId = req.user ? req.user.id : -1;
    const users = queryAll(
      `SELECT u.id, u.name, u.username, u.bio, u.location, u.avatar_color,
        (SELECT COUNT(*) FROM followers f WHERE f.following_id = u.id) AS followers_count,
        (SELECT COUNT(*) FROM followers f WHERE f.follower_id = ? AND f.following_id = u.id) AS is_following
       FROM users u
       WHERE u.id != ?
       ORDER BY followers_count DESC`,
      [currentId, currentId]
    );
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

// Get profile by username
router.get('/:username', optionalAuth, (req, res) => {
  try {
    const currentId = req.user ? req.user.id : -1;
    const user = queryOne(
      `SELECT u.id, u.name, u.username, u.bio, u.location, u.avatar_color, u.created_at,
        (SELECT COUNT(*) FROM followers f WHERE f.following_id = u.id) AS followers_count,
        (SELECT COUNT(*) FROM followers f WHERE f.follower_id = u.id) AS following_count,
        (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS posts_count,
        (SELECT COUNT(*) FROM followers f WHERE f.follower_id = ? AND f.following_id = u.id) AS is_following
       FROM users u WHERE u.username = ?`,
      [currentId, req.params.username.toLowerCase()]
    );

    if (!user) return res.status(404).json({ error: 'User profile not found.' });

    const posts = queryAll(
      `SELECT p.*, u.name AS author_name, u.username AS author_username, u.avatar_color,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked_by_me
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`,
      [currentId, user.id]
    );

    res.json({ user, posts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

// Update own profile
router.put('/profile/update', authenticateToken, (req, res) => {
  try {
    const { name, bio, location } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Display name cannot be empty.' });
    }
    runQuery(
      'UPDATE users SET name = ?, bio = ?, location = ? WHERE id = ?',
      [name.trim(), (bio || '').trim(), (location || '').trim(), req.user.id]
    );
    const updated = queryOne(
      'SELECT id, name, username, email, bio, location, avatar_color FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ message: 'Profile updated!', user: updated });
  } catch (err) {
    res.status(500).json({ error: 'Could not update profile.' });
  }
});

// Toggle follow/unfollow a user
router.post('/:id/follow', authenticateToken, (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }

    const target = queryOne('SELECT id FROM users WHERE id = ?', [targetId]);
    if (!target) return res.status(404).json({ error: 'User not found.' });

    const existing = queryOne(
      'SELECT id FROM followers WHERE follower_id = ? AND following_id = ?',
      [req.user.id, targetId]
    );

    let following = false;
    if (existing) {
      runQuery('DELETE FROM followers WHERE id = ?', [existing.id]);
      following = false;
    } else {
      runQuery('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', [req.user.id, targetId]);
      following = true;
    }

    const countRow = queryOne('SELECT COUNT(*) AS count FROM followers WHERE following_id = ?', [targetId]);
    res.json({ following, followers_count: countRow.count });
  } catch (err) {
    res.status(500).json({ error: 'Follow action failed.' });
  }
});

module.exports = router;
