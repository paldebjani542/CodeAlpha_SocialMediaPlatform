const API_BASE = '/api';

function getToken() { return localStorage.getItem('pulse_token'); }

function getUser() {
  try { return JSON.parse(localStorage.getItem('pulse_user') || 'null'); }
  catch { return null; }
}

function setSession(token, user) {
  localStorage.setItem('pulse_token', token);
  localStorage.setItem('pulse_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('pulse_token');
  localStorage.removeItem('pulse_user');
}

function initials(name) {
  return (name || 'U').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
}

function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr + 'Z').getTime()) / 1000);
  if (isNaN(diff) || diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2400);
}

async function apiRequest(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function renderNavbar() {
  const slot = document.getElementById('nav-auth-slot');
  if (!slot) return;
  const user = getUser();
  if (user) {
    slot.innerHTML = `
      <a href="/profile.html?username=${user.username}">My Profile (@${user.username})</a>
      <button class="nav-btn" id="logout-btn">Logout</button>
    `;
    document.getElementById('logout-btn').addEventListener('click', () => {
      clearSession();
      showToast('Signed out');
      setTimeout(() => (window.location.href = '/'), 500);
    });
  } else {
    slot.innerHTML = `<a href="/auth.html" class="btn btn-primary" style="color:#fff;">Sign In / Join</a>`;
  }
}

function renderPostHTML(post) {
  const me = getUser();
  const isOwner = me && me.id === post.user_id;
  return `
    <article class="card" id="post-${post.id}">
      <div class="post-header">
        <a href="/profile.html?username=${post.author_username}" class="avatar" style="background:${post.avatar_color};">
          ${initials(post.author_name)}
        </a>
        <div>
          <a href="/profile.html?username=${post.author_username}" class="post-author">${escapeHtml(post.author_name)}</a>
          <div class="post-meta">@${escapeHtml(post.author_username)} &bull; ${timeAgo(post.created_at)}</div>
        </div>
        <span class="tag-chip">#${escapeHtml(post.tag || 'General')}</span>
      </div>
      <div class="post-content">${escapeHtml(post.content)}</div>
      ${post.image_url ? `<img class="post-img" src="${escapeHtml(post.image_url)}" alt="Post attachment" />` : ''}
      <div class="post-actions">
        <button class="action-btn ${post.liked_by_me ? 'liked' : ''}" id="like-btn-${post.id}" onclick="toggleLike(${post.id})">
          ♥ <span id="like-count-${post.id}">${post.likes_count}</span>
        </button>
        <button class="action-btn" onclick="toggleComments(${post.id})">
          💬 <span id="comment-count-${post.id}">${post.comments_count}</span> Comments
        </button>
        ${isOwner ? `<button class="btn btn-danger-ghost" style="margin-left:auto;" onclick="deletePost(${post.id})">Delete</button>` : ''}
      </div>
      <div class="comments-box" id="comments-box-${post.id}" style="display:none;"></div>
    </article>
  `;
}

window.toggleLike = async function (postId) {
  if (!getToken()) {
    showToast('Please sign in to like posts');
    return;
  }
  try {
    const res = await apiRequest(`/posts/${postId}/like`, { method: 'POST' });
    const btn = document.getElementById(`like-btn-${postId}`);
    const count = document.getElementById(`like-count-${postId}`);
    btn.classList.toggle('liked', res.liked);
    count.textContent = res.likes_count;
  } catch (err) {
    showToast(err.message);
  }
};

window.toggleComments = async function (postId) {
  const box = document.getElementById(`comments-box-${postId}`);
  if (box.style.display === 'block') {
    box.style.display = 'none';
    return;
  }
  box.style.display = 'block';
  await loadComments(postId);
};

async function loadComments(postId) {
  const box = document.getElementById(`comments-box-${postId}`);
  box.innerHTML = '<p style="font-size:0.86rem;color:#64748b;">Loading comments...</p>';
  try {
    const { comments } = await apiRequest(`/posts/${postId}/comments`);
    const listHtml = comments.length
      ? comments
          .map(
            (c) => `
          <div class="comment-item">
            <a href="/profile.html?username=${c.author_username}" class="avatar" style="width:32px;height:32px;font-size:0.78rem;background:${c.avatar_color};">
              ${initials(c.author_name)}
            </a>
            <div style="flex:1;">
              <div style="font-size:0.86rem;">
                <a href="/profile.html?username=${c.author_username}" style="font-weight:700;">${escapeHtml(c.author_name)}</a>
                <span style="color:#64748b;margin-left:6px;font-size:0.78rem;">${timeAgo(c.created_at)}</span>
              </div>
              <div style="font-size:0.9rem;">${escapeHtml(c.content)}</div>
            </div>
          </div>`
          )
          .join('')
      : '<p style="font-size:0.86rem;color:#64748b;margin-bottom:8px;">No comments yet. Start the conversation!</p>';

    const formHtml = getToken()
      ? `<form class="comment-form" onsubmit="submitComment(event, ${postId})">
           <input type="text" id="comment-input-${postId}" placeholder="Write a comment..." required />
           <button type="submit" class="btn btn-primary">Post</button>
         </form>`
      : `<p style="font-size:0.84rem;color:#64748b;"><a href="/auth.html" style="color:#4f46e5;font-weight:600;">Sign in</a> to write a comment.</p>`;

    box.innerHTML = listHtml + formHtml;
  } catch (err) {
    box.innerHTML = `<p style="color:#dc2626;font-size:0.86rem;">${err.message}</p>`;
  }
}

window.submitComment = async function (event, postId) {
  event.preventDefault();
  const input = document.getElementById(`comment-input-${postId}`);
  const content = input.value.trim();
  if (!content) return;
  try {
    await apiRequest(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content })
    });
    const countEl = document.getElementById(`comment-count-${postId}`);
    countEl.textContent = Number(countEl.textContent) + 1;
    await loadComments(postId);
  } catch (err) {
    showToast(err.message);
  }
};

window.deletePost = async function (postId) {
  if (!confirm('Delete this post?')) return;
  try {
    await apiRequest(`/posts/${postId}`, { method: 'DELETE' });
    const card = document.getElementById(`post-${postId}`);
    if (card) card.remove();
    showToast('Post deleted');
  } catch (err) {
    showToast(err.message);
  }
};

document.addEventListener('DOMContentLoaded', renderNavbar);
