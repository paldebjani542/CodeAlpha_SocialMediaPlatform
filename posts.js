const express = require('express');
const { queryAll, queryOne, runQuery } = require('../db/database');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Get feed posts (?feed=all|following&tag=...)
router.get('/', optionalAuth, (req, res) => {
  try {
    const currentId = req.user ? req.user.id : -1;
    const { feed, tag } = req.query;

    let sql = `
      SELECT p.*, u.name AS author_name, u.username AS author_username, u.avatar_color,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked_by_me
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE 1=1
    `;
    const params = [currentId];

    if (feed === 'following' && req.user) {
      sql += ` AND (p.user_id = ? OR p.user_id IN (SELECT following_id FROM followers WHERE follower_id = ?))`;
      params.push(req.user.id, req.user.id);
    }

    if (tag && tag !== 'All') {
      sql += ' AND p.tag = ?';
      params.push(tag);
    }

    sql += ' ORDER BY p.created_at DESC, p.id DESC';

    const posts = queryAll(sql, params);
    res.json({ posts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load feed.' });
  }
});

// Create a new post
router.post('/', authenticateToken, (req, res) => {
  try {
    const { content, tag, imageUrl } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Post content cannot be empty.' });
    }
    const result = runQuery(
      'INSERT INTO posts (user_id, content, tag, image_url) VALUES (?, ?, ?, ?)',
      [req.user.id, content.trim(), (tag || 'General').trim(), (imageUrl || '').trim()]
    );
    const post = queryOne(
      `SELECT p.*, u.name AS author_name, u.username AS author_username, u.avatar_color,
        0 AS likes_count, 0 AS comments_count, 0 AS liked_by_me
       FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?`,
      [result.lastInsertRowid]
    );
    res.status(201).json({ message: 'Post published!', post });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create post.' });
  }
});

// Delete own post
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const postId = Number(req.params.id);
    const post = queryOne('SELECT * FROM posts WHERE id = ?', [postId]);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (post.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own posts.' });
    }
    runQuery('DELETE FROM comments WHERE post_id = ?', [postId]);
    runQuery('DELETE FROM likes WHERE post_id = ?', [postId]);
    runQuery('DELETE FROM posts WHERE id = ?', [postId]);
    res.json({ message: 'Post deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post.' });
  }
});

// Toggle like on a post
router.post('/:id/like', authenticateToken, (req, res) => {
  try {
    const postId = Number(req.params.id);
    const post = queryOne('SELECT id FROM posts WHERE id = ?', [postId]);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const existing = queryOne(
      'SELECT id FROM likes WHERE post_id = ? AND user_id = ?',
      [postId, req.user.id]
    );

    let liked = false;
    if (existing) {
      runQuery('DELETE FROM likes WHERE id = ?', [existing.id]);
      liked = false;
    } else {
      runQuery('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [postId, req.user.id]);
      liked = true;
    }

    const countRow = queryOne('SELECT COUNT(*) AS count FROM likes WHERE post_id = ?', [postId]);
    res.json({ liked, likes_count: countRow.count });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update like.' });
  }
});

// Get comments for a post
router.get('/:id/comments', (req, res) => {
  try {
    const comments = queryAll(
      `SELECT c.*, u.name AS author_name, u.username AS author_username, u.avatar_color
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`,
      [Number(req.params.id)]
    );
    res.json({ comments });
  } catch (err) {
    res.status(500).json({ error: 'Could not load comments.' });
  }
});

// Add comment to a post
router.post('/:id/comments', authenticateToken, (req, res) => {
  try {
    const postId = Number(req.params.id);
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }
    const post = queryOne('SELECT id FROM posts WHERE id = ?', [postId]);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const result = runQuery(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [postId, req.user.id, content.trim()]
    );
    const comment = queryOne(
      `SELECT c.*, u.name AS author_name, u.username AS author_username, u.avatar_color
       FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?`,
      [result.lastInsertRowid]
    );
    res.status(201).json({ comment });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add comment.' });
  }
});

module.exports = router;
