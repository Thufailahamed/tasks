# AuraTask - Task Management System (TMS)

AuraTask is a secure, full-stack, real-time Task Management System designed to help teams plan, organize, assign, and track tasks collaboratively. It features a Next.js frontend styled with a premium Glassmorphism Dark Mode theme, and a modular Node.js/Express API with WebSocket integration and a SQLite database.

## Key Features

1. **User Authentication & Session Management**: Secure JWT token generation, expiration tracking, and storage.
2. **Role-Based Access Control (RBAC)**:
   - **Administrator (Admin)**: Full control over user accounts (creating, updating, activating/deactivating, role editing).
   - **Project Manager (PM)**: Create, assign, edit, and delete tasks, set deadlines, and monitor work.
   - **Collaborator**: View assigned tasks, update their status, submit comments, and upload file attachments.
3. **Mandatory User Onboarding**: Freshly provisioned accounts are given a temporary password and are locked out of all protected routes (except verification) until they complete a first-time password reset conforming to strict complexity policies.
4. **Real-time Notifications**: WebSockets connection pushes live updates for task assignments, comment feeds, status transitions, and administrative updates.
5. **Offline Delivery**: System buffers and stores notifications for offline users, delivering them instantly upon reconnection.
6. **Robust Validation & Security**: Backend parameterized queries (via Prisma) to prevent SQL injection, password hashing with bcrypt, sanitization, and strict field edit checking based on roles.
7. **Swagger API Docs**: Fully compliant Swagger UI integrated at `/api-docs`.

---

## Technologies Used

* **Frontend**: Next.js (App Router, React 18, TypeScript, Lucide Icons, Custom Vanilla CSS Modules)
* **Backend**: Node.js, Express, TypeScript, SQLite, Prisma ORM, WebSockets (`ws` library), Multer, Swagger UI
* **DevOps**: Docker, Docker Compose, GitHub Actions CI

---

## Environment configuration

Copy example env files and adjust for your environment:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

| Variable | Where | Purpose |
|----------|-------|---------|
| `NEXT_PUBLIC_API_URL` | Frontend | REST API origin (e.g. `http://localhost:5000`) |
| `NEXT_PUBLIC_WS_URL` | Frontend | WebSocket origin (e.g. `wss://api.example.com`; optional) |
| `CLIENT_URL` | Backend | CORS allowed origin (your frontend URL) |
| `JWT_SECRET` | Backend | JWT signing secret |

**Production deployment:** see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher) and [npm](https://www.npmjs.com/)
- OR [Docker Desktop](https://www.docker.com/products/docker-desktop/)

---

### Option 1: Run with Docker Compose (Recommended)

1. Launch both the backend API and Next.js client together in a unified network using:
   ```bash
   docker-compose up --build
   ```
2. The database will automatically initialize, seed the default admin account, and make the services available:
   - **Frontend App**: `http://localhost:3000`
   - **Backend API**: `http://localhost:5000`
   - **API Docs (Swagger UI)**: `http://localhost:5000/api-docs`

---

### Option 2: Run Manually (Local Development)

#### 1. Setup the Backend API

1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install the node packages:
   ```bash
   npm install
   ```
3. Initialize the SQLite database and generate the Prisma Client:
   ```bash
   npm run db:push
   ```
4. Start the backend development server:
   ```bash
   npm run dev
   ```
   The backend will seed a default Admin account on startup and run on `http://localhost:5000`.

#### 2. Setup the Frontend Client

1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   The application will start on `http://localhost:3000`.

---

## Seed Credentials (Initial Testing)

Upon first database synchronization, the system automatically seeds the following primary administrator account:

- **Email**: `admin@tms.com`
- **Password**: `AdminPassword1!`
- **Role**: `Admin`

---

## Folder Structure

```
task-management/
├── backend/
│   ├── prisma/             # SQLite DB configurations & Schema definitions
│   ├── src/
│   │   ├── controllers/    # Express controllers (auth, users, tasks)
│   │   ├── db/             # Prisma client singleton
│   │   ├── middleware/     # JWT authentication, RBAC, error handlers
│   │   ├── routes/         # Express endpoint routers
│   │   ├── services/       # WebSockets connection services
│   │   ├── server.ts       # Express app initialization & server listener
│   │   └── swagger.json    # OpenAPI 3.0 specs definitions
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js App Router (Layouts, CSS, login, admin, dashboard)
│   │   └── context/        # React Contexts (Auth state, WebSocket handlers)
│   ├── package.json
│   └── tsconfig.json
└── docker-compose.yml
```

---

## API Documentation

The REST endpoints are fully documented using Swagger. To view and execute requests directly from the UI:
1. Ensure the backend server is running.
2. Visit `http://localhost:5000/api-docs` in your browser.

### Notification API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/notifications` | List notifications for the current user |
| `PATCH` | `/api/notifications/:id/read` | Mark one notification read |
| `PATCH` | `/api/notifications/read-all` | Mark all read |

---

## CI

GitHub Actions workflow (`.github/workflows/ci.yml`) builds the backend and frontend on push/PR.

---

## Live demo (update before submission)

| Service | URL |
|---------|-----|
| Frontend | _TBD_ |
| Backend | _TBD_ |
| Swagger | _TBD_/api-docs |
| GitHub | _TBD_ |

---

## Team Contributions

- **Lead Full-Stack Developer**: Implemented Next.js app pages, Glassmorphic CSS styling system, Express controllers, real-time WebSocket connection services, and Prisma database structures.
- **Security & Quality Engineer**: Developed JWT RBAC token structures, onboarding password policy validation checks, and error middleware schemas.
- **DevOps Integrator**: Configured multi-stage Docker builds, Docker Compose orchestrations, persistent volume structures, and Swagger API document specifications.
