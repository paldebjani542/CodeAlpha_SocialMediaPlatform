let currentProfile = null;

async function loadProfile() {
  const params = new URLSearchParams(window.location.search);
  const me = getUser();
  const username = params.get('username') || (me ? me.username : 'paldebjani542');

  const headerEl = document.getElementById('profile-header');
  const postsEl = document.getElementById('profile-posts');

  try {
    const { user, posts } = await apiRequest(`/users/${username}`);
    currentProfile = user;
    const isMe = me && me.id === user.id;

    headerEl.innerHTML = `
      <div class="card" style="padding:0;overflow:hidden;">
        <div class="profile-banner"></div>
        <div class="profile-body">
          <div class="profile-top">
            <div class="avatar avatar-lg" style="background:${user.avatar_color};">${initials(user.name)}</div>
            <div>
              ${
                isMe
                  ? `<button class="btn btn-outline" id="toggle-edit-btn">Edit Profile</button>`
                  : `<button class="btn ${user.is_following ? 'btn-following' : 'btn-primary'}" id="profile-follow-btn">
                       ${user.is_following ? 'Following' : 'Follow'}
                     </button>`
              }
            </div>
          </div>
          <h1 style="font-size:1.5rem;">${escapeHtml(user.name)}</h1>
          <div style="color:#64748b;font-size:0.92rem;margin-bottom:10px;">@${escapeHtml(user.username)} &bull; 📍 ${escapeHtml(user.location || 'India')}</div>
          <p style="font-size:0.95rem;">${escapeHtml(user.bio || '')}</p>
          <div class="stats-row">
            <span><strong>${user.posts_count}</strong> Posts</span>
            <span><strong id="profile-followers">${user.followers_count}</strong> Followers</span>
            <span><strong>${user.following_count}</strong> Following</span>
          </div>
        </div>
      </div>
    `;

    if (isMe) {
      document.getElementById('toggle-edit-btn').addEventListener('click', toggleEditForm);
    } else {
      document.getElementById('profile-follow-btn').addEventListener('click', async () => {
        if (!getToken()) {
          showToast('Please sign in to follow users');
          return;
        }
        try {
          const res = await apiRequest(`/users/${user.id}/follow`, { method: 'POST' });
          const btn = document.getElementById('profile-follow-btn');
          btn.textContent = res.following ? 'Following' : 'Follow';
          btn.className = `btn ${res.following ? 'btn-following' : 'btn-primary'}`;
          document.getElementById('profile-followers').textContent = res.followers_count;
        } catch (err) {
          showToast(err.message);
        }
      });
    }

    postsEl.innerHTML = posts.length
      ? posts.map(renderPostHTML).join('')
      : '<div class="card"><p style="color:#64748b;">No posts published yet.</p></div>';
  } catch (err) {
    headerEl.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

function toggleEditForm() {
  const box = document.getElementById('edit-profile-box');
  if (box.style.display === 'block') {
    box.style.display = 'none';
    return;
  }
  box.style.display = 'block';
  box.innerHTML = `
    <h3 style="margin-bottom:12px;">Edit Your Profile</h3>
    <form id="edit-profile-form">
      <div class="form-group">
        <label>Display Name</label>
        <input type="text" id="edit-name" value="${escapeHtml(currentProfile.name)}" required />
      </div>
      <div class="form-group">
        <label>Bio</label>
        <textarea id="edit-bio" rows="2">${escapeHtml(currentProfile.bio || '')}</textarea>
      </div>
      <div class="form-group">
        <label>Location</label>
        <input type="text" id="edit-location" value="${escapeHtml(currentProfile.location || '')}" />
      </div>
      <button type="submit" class="btn btn-primary">Save Changes</button>
    </form>
  `;

  document.getElementById('edit-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/users/profile/update', {
        method: 'PUT',
        body: JSON.stringify({
          name: document.getElementById('edit-name').value,
          bio: document.getElementById('edit-bio').value,
          location: document.getElementById('edit-location').value
        })
      });
      setSession(getToken(), res.user);
      box.style.display = 'none';
      showToast('Profile updated!');
      loadProfile();
    } catch (err) {
      showToast(err.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', loadProfile);
