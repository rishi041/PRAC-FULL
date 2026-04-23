# Auth + Document Management System (Full Stack)

A production-ready full-stack application with JWT authentication, role-based authorization, and document management.

## Tech Stack

### Backend
- **Runtime**: Node.js + Express
- **Language**: TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: JWT (access + refresh tokens) + bcrypt
- **File Upload**: Multer
- **Validation**: Zod
- **Logging**: Winston
- **Security**: Helmet + Rate Limiting
- **API Docs**: Swagger

### Frontend
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **HTTP Client**: Axios (with auto token refresh)
- **Forms**: React Hook Form + Zod
- **Notifications**: react-hot-toast
- **Icons**: lucide-react

---

## Architecture

### Backend (Clean Architecture)
```
Request → Route → Controller → Service → Repository → Database
```

| Layer | Responsibility |
|-------|---------------|
| **Route** | URL path + middleware chain |
| **Controller** | Handle req/res, call service |
| **Service** | Business logic |
| **Repository** | Database queries (Prisma) |

### Frontend
```
App → AuthProvider → Router → ProtectedRoute → Layout → Page
```

API calls flow: `Component → Hook → API function → Axios instance → Backend`

---

## Prerequisites

### 1. Install Node.js (v18+)
```bash
node --version  # Should be 18+
```

### 2. Install PostgreSQL
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 3. Create Database
```bash
sudo -u postgres psql
```

In the psql shell:
```sql
CREATE USER docuser WITH PASSWORD 'docpass123';
CREATE DATABASE docmanager OWNER docuser;
GRANT ALL PRIVILEGES ON DATABASE docmanager TO docuser;
\q
```

---

## Quick Start

### Backend Setup

```bash
# 1. Go to backend directory
cd backend

# 2. Install dependencies
npm install

# 3. Run database migration (creates tables)
npx prisma migrate dev --name init

# 4. Start the development server
npm run dev
```

The backend will start on **http://localhost:5000**

API Docs: **http://localhost:5000/api-docs**

### Frontend Setup

```bash
# 1. Go to frontend directory (in a new terminal)
cd frontend

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The frontend will start on **http://localhost:5173**

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/auth/register` | No | Register new user |
| POST | `/api/v1/auth/login` | No | Login, get tokens |
| POST | `/api/v1/auth/refresh-token` | No | Refresh access token |
| POST | `/api/v1/auth/logout` | Yes | Invalidate refresh token |
| GET | `/api/v1/auth/me` | Yes | Get current user |
| POST | `/api/v1/documents` | Yes | Upload document |
| GET | `/api/v1/documents` | Yes | List user's documents |
| GET | `/api/v1/documents/:id` | Yes | Download document |
| DELETE | `/api/v1/documents/:id` | Yes | Delete document |
| GET | `/api/v1/admin/users` | ADMIN | List all users |
| GET | `/api/v1/documents/admin/all` | ADMIN | List all documents |

---

## Example API Requests (curl)

### Register
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com", "password": "password123"}'
```

### Login
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "password": "password123"}'
```

### Get Current User (use token from login response)
```bash
curl http://localhost:5000/api/v1/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Upload Document
```bash
curl -X POST http://localhost:5000/api/v1/documents \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "document=@/path/to/file.pdf"
```

### List Documents (paginated)
```bash
curl "http://localhost:5000/api/v1/documents?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Environment Variables

### Backend (.env)
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://docuser:docpass123@localhost:5432/docmanager
JWT_SECRET=your-access-token-secret-change-in-production
JWT_REFRESH_SECRET=your-refresh-token-secret-change-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
CORS_ORIGIN=http://localhost:5173
```

---

## How It Works

### Authentication Flow
1. User registers/logs in → Backend creates JWT access token (15 min) + refresh token (7 days)
2. Frontend stores both tokens in localStorage
3. Every API request automatically includes the access token (via Axios interceptor)
4. When access token expires → Axios interceptor catches the 401 → calls refresh endpoint → retries with new token
5. On logout → refresh token is deleted from the database

### Authorization (Role-Based)
- **USER**: Can manage their own documents only
- **ADMIN**: Can view all users and all documents
- Role is stored in the JWT token and checked by the `authorize` middleware

### File Upload Flow
1. Frontend sends file as FormData via multipart/form-data
2. Multer middleware saves file to `uploads/` folder with UUID filename
3. Controller saves metadata (name, type, size, path) to PostgreSQL
4. Download streams the file from disk with proper Content-Type header

### Request Flow (Backend)
```
Client Request
  → Helmet (security headers)
  → CORS (check origin)
  → Rate Limiter (prevent abuse)
  → Body Parser (parse JSON/multipart)
  → Logger (log request)
  → Router (match URL)
  → Auth Middleware (verify JWT)
  → Role Middleware (check permission)
  → Validate Middleware (Zod schema)
  → Controller (handle req/res)
  → Service (business logic)
  → Repository (Prisma query)
  → Database (PostgreSQL)
  → Response
```

---

## Project Structure

```
FULL STACK/
├── backend/
│   ├── prisma/schema.prisma          # Database models
│   ├── src/
│   │   ├── config/                   # Env validation, Swagger config
│   │   ├── prisma/                   # Prisma client singleton
│   │   ├── types/                    # TypeScript type definitions
│   │   ├── utils/                    # ApiError, Logger, JWT helpers
│   │   ├── validators/               # Zod validation schemas
│   │   ├── middleware/               # Auth, role, validate, error, upload, rate limit
│   │   ├── repositories/            # Database queries (Prisma)
│   │   ├── services/                # Business logic
│   │   ├── controllers/             # HTTP request handlers
│   │   ├── routes/                  # Express route definitions
│   │   ├── app.ts                   # Express app setup
│   │   └── server.ts               # Entry point
│   ├── uploads/                     # Uploaded files
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/                     # Axios instance + API functions
│   │   ├── types/                   # TypeScript types
│   │   ├── contexts/                # Auth context (global state)
│   │   ├── hooks/                   # Custom React hooks
│   │   ├── components/
│   │   │   ├── layout/             # Navbar, Sidebar, AppLayout
│   │   │   ├── auth/               # ProtectedRoute
│   │   │   ├── documents/          # DocumentTable, Upload, Pagination
│   │   │   └── ui/                 # Button, Input, Modal, Spinner
│   │   ├── pages/                  # Page components
│   │   ├── utils/                  # Token storage, formatters
│   │   ├── App.tsx                 # Router + providers
│   │   └── main.tsx               # Entry point
│   └── package.json
│
└── README.md                       # This file
```

---

## Creating an Admin User

By default, all new users have the `USER` role. To create an admin:

```bash
# Open Prisma Studio (visual database editor)
cd backend
npx prisma studio
```

Then change a user's role from `USER` to `ADMIN` in the browser UI.

Or use psql:
```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'admin@example.com';
```
# PRAC-FULL
