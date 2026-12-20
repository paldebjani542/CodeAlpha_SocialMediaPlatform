# PulseConnect — Mini Social Media Platform (`CodeAlpha_SocialMediaPlatform`)

Full-stack mini social media web application built by **Debjani Pal** ([@Paldebjani542](https://github.com/Paldebjani542)) as **Task 2** for the **CodeAlpha Full Stack Development Internship**.

## Features
- **User Profiles:** Personalized profiles with bio, location, follower/following/post counters, profile editing, and user timelines.
- **Posts & Comments:** Create posts with topic tags and optional image URLs, delete own posts, and post/view threaded comments in real time.
- **Like & Follow System:** Toggle likes on posts and follow/unfollow users from the feed sidebar or profile pages, backed by relational unique constraints.
- **Feed Filtering:** Switch seamlessly between the **Explore All** global feed and the personalized **Following** feed.
- **Authentication:** Secure sign-up and login with `bcryptjs` password hashing and `JWT` token authentication.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** SQLite (`sql.js` with persistent `db/socialmedia.sqlite` file)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`

## Project Structure
```text
CodeAlpha_SocialMediaPlatform/
├── db/
│   └── database.js          # SQLite schema (users, posts, comments, likes, followers) & seed data
├── middleware/
│   └── auth.js              # JWT authentication & optional auth middleware
├── routes/
│   ├── auth.js              # Register, Login, Current User endpoints
│   ├── users.js             # User discovery, Profile view/edit, Follow/Unfollow endpoints
│   └── posts.js             # Feed, Create/Delete Post, Likes, Comments endpoints
├── public/
│   ├── css/style.css        # Responsive social UI styles
│   ├── js/                  # Modular frontend scripts (api, feed, profile, auth)
│   ├── index.html           # Home feed & post composer
│   ├── profile.html         # User profile page
│   └── auth.html            # Login & sign-up page
├── package.json
└── server.js                # Express server entry point (Port 3001)
```

## API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create a new account |
| `POST` | `/api/auth/login` | Authenticate user and issue JWT |
| `GET` | `/api/users` | Get suggested users to follow |
| `GET` | `/api/users/:username` | Fetch user profile, stats, and posts |
| `PUT` | `/api/users/profile/update` | Update logged-in user's profile |
| `POST` | `/api/users/:id/follow` | Toggle follow/unfollow on a user |
| `GET` | `/api/posts` | Fetch global or following feed (`?feed=all\|following`) |
| `POST` | `/api/posts` | Publish a new post (Protected) |
| `DELETE` | `/api/posts/:id` | Delete own post (Protected) |
| `POST` | `/api/posts/:id/like` | Toggle like/unlike on a post (Protected) |
| `GET` | `/api/posts/:id/comments` | Fetch comments on a post |
| `POST` | `/api/posts/:id/comments` | Add a comment to a post (Protected) |

## Getting Started
1. Clone the repository:
   ```bash
   git clone https://github.com/Paldebjani542/CodeAlpha_SocialMediaPlatform.git
   cd CodeAlpha_SocialMediaPlatform
   ```
2. Install dependencies (Node.js v18+ recommended):
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3001` in your browser.
5. **Demo Credentials:** `debjani@example.com` / `password123` (`@paldebjani542`) — or sign up with a new account.

## Author
**Debjani Pal** — Full Stack Development Intern at **CodeAlpha**  
GitHub: [@Paldebjani542](https://github.com/Paldebjani542)
