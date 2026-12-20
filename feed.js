let activeFeed = 'all';

function renderComposer() {
  const container = document.getElementById('composer-body');
  const user = getUser();
  if (!user) {
    container.innerHTML = `
      <p style="color:#64748b;font-size:0.92rem;margin-bottom:12px;">
        Sign in to publish posts, comment on discussions, like updates, and follow creators.
      </p>
      <a href="/auth.html" class="btn btn-primary">Sign In / Create Account</a>
    `;
    return;
  }

  container.innerHTML = `
    <form id="post-form">
      <div class="form-group">
        <textarea id="post-content" rows="3" placeholder="What's on your mind, ${escapeHtml(user.name)}?" required></textarea>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1.6fr auto;gap:10px;align-items:center;">
        <select id="post-tag">
          <option value="General">#General</option>
          <option value="CodeAlpha">#CodeAlpha</option>
          <option value="WebDev">#WebDev</option>
          <option value="Backend">#Backend</option>
          <option value="Community">#Community</option>
        </select>
        <input type="url" id="post-image" placeholder="Optional image URL (https://...)" />
        <button type="submit" class="btn btn-primary">Publish</button>
      </div>
    </form>
  `;

  document.getElementById('post-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/posts', {
        method: 'POST',
        body: JSON.stringify({
          content: document.getElementById('post-content').value,
          tag: document.getElementById('post-tag').value,
          imageUrl: document.getElementById('post-image').value
        })
      });
      e.target.reset();
      showToast('Post published!');
      loadFeed();
    } catch (err) {
      showToast(err.message);
    }
  });
}

async function loadFeed() {
  const feedEl = document.getElementById('feed-container');
  feedEl.innerHTML = '<p style="color:#64748b;">Loading feed...</p>';

  if (activeFeed === 'following' && !getToken()) {
    feedEl.innerHTML = '<div class="card"><p style="color:#64748b;">Please <a href="/auth.html" style="color:#4f46e5;font-weight:700;">sign in</a> to view posts from people you follow.</p></div>';
    return;
  }

  try {
    const { posts } = await apiRequest(`/posts?feed=${activeFeed}`);
    if (posts.length === 0) {
      feedEl.innerHTML = '<div class="card"><p style="color:#64748b;">No posts found yet. Follow people or create the first post!</p></div>';
      return;
    }
    feedEl.innerHTML = posts.map(renderPostHTML).join('');
  } catch (err) {
    feedEl.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

async function loadSuggestedUsers() {
  const el = document.getElementById('users-sidebar');
  try {
    const { users } = await apiRequest('/users');
    if (users.length === 0) {
      el.innerHTML = '<p style="color:#64748b;font-size:0.88rem;">No other users yet.</p>';
      return;
    }
    el.innerHTML = users
      .map(
        (u) => `
      <div class="user-row">
        <a href="/profile.html?username=${u.username}" class="avatar" style="width:38px;height:38px;font-size:0.86rem;background:${u.avatar_color};">
          ${initials(u.name)}
        </a>
        <div style="flex:1;min-width:0;">
          <a href="/profile.html?username=${u.username}" style="font-weight:700;font-size:0.92rem;display:block;">${escapeHtml(u.name)}</a>
          <div style="font-size:0.78rem;color:#64748b;">@${escapeHtml(u.username)} &bull; <span id="sidebar-fc-${u.id}">${u.followers_count}</span> followers</div>
        </div>
        <button class="btn ${u.is_following ? 'btn-following' : 'btn-outline'}" style="padding:6px 12px;font-size:0.8rem;" id="follow-btn-${u.id}" onclick="handleSidebarFollow(${u.id})">
          ${u.is_following ? 'Following' : 'Follow'}
        </button>
      </div>`
      )
      .join('');
  } catch (err) {
    el.innerHTML = `<p style="color:#dc2626;font-size:0.85rem;">${err.message}</p>`;
  }
}

window.handleSidebarFollow = async function (userId) {
  if (!getToken()) {
    showToast('Please sign in to follow users');
    return;
  }
  try {
    const res = await apiRequest(`/users/${userId}/follow`, { method: 'POST' });
    const btn = document.getElementById(`follow-btn-${userId}`);
    const fc = document.getElementById(`sidebar-fc-${userId}`);
    btn.textContent = res.following ? 'Following' : 'Follow';
    btn.className = `btn ${res.following ? 'btn-following' : 'btn-outline'}`;
    fc.textContent = res.followers_count;
    if (activeFeed === 'following') loadFeed();
  } catch (err) {
    showToast(err.message);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  renderComposer();
  loadFeed();
  loadSuggestedUsers();

  document.querySelectorAll('.tab-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFeed = btn.dataset.feed;
      loadFeed();
    });
  });
});
