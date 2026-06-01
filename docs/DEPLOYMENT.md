# Deployment checklist (INTE 21323 TMS)

Use this before final submission (**deadline: 2026-06-06**).

## 1. Pre-deploy verification

- [ ] `docker-compose up --build` works locally
- [ ] Create task flow works (title sent to API)
- [ ] Login, password reset, admin user create
- [ ] WebSocket notifications appear in the top bar
- [ ] Swagger loads at `/api-docs`

## 2. Environment variables

### Backend

| Variable | Example |
|----------|---------|
| `PORT` | `5000` |
| `DATABASE_URL` | `file:./prisma/dev.db` or hosted DB URL |
| `JWT_SECRET` | Long random string (never commit) |
| `CLIENT_URL` | `https://your-frontend.vercel.app` |

### Frontend (build time)

| Variable | Example |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com` |
| `NEXT_PUBLIC_WS_URL` | `wss://api.yourdomain.com` |

> Next.js bakes `NEXT_PUBLIC_*` at **build** time. Rebuild after changing them.

## 3. Suggested hosting layout

| Component | Options |
|-----------|---------|
| **Frontend** | Vercel, Netlify, Azure Static Web Apps |
| **Backend** | Railway, Render, Fly.io, Azure App Service |
| **Database** | Keep SQLite for demo **or** migrate Prisma to PostgreSQL for production |

### CORS

Set backend `CLIENT_URL` to your exact frontend origin (including `https`).

### WebSockets

- Use **WSS** (`wss://`) when the site is served over HTTPS.
- Ensure your host supports WebSocket upgrades (not all serverless edge configs do).

## 4. Example: Render (API) + Vercel (UI)

1. Deploy backend with root `backend/`, start command `npm start`, build `npm run build && npx prisma db push`.
2. Note public API URL, e.g. `https://auratask-api.onrender.com`.
3. Deploy frontend with:
   - `NEXT_PUBLIC_API_URL=https://auratask-api.onrender.com`
   - `NEXT_PUBLIC_WS_URL=wss://auratask-api.onrender.com`
4. Set backend `CLIENT_URL` to your Vercel URL.

## 5. GitHub deliverables

- [ ] Public repository link in README
- [ ] Feature branches + pull requests (course requirement)
- [ ] CI badge optional: `.github/workflows/ci.yml` runs on push/PR

## 6. Documentation deliverables

Add to `docs/` (or README links):

- [ ] ER diagram (User, Task, Comment, Attachment, Notification)
- [ ] Deployment diagram (browser → frontend → API → DB + WebSocket)
- [ ] Team member contributions (real names & tasks)

## 7. Demo URLs (fill in before submission)

| Service | URL |
|---------|-----|
| Frontend | _https://_____________ |
| Backend API | _https://_____________ |
| Swagger | _https://_____________/api-docs |

## 8. Security reminders for production

- Change default admin password after first login
- Use strong `JWT_SECRET`
- Enable HTTPS on both frontend and API
- Do not commit `.env` files
