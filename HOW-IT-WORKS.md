# How This Project Works - A Complete Guide

This document explains **every part** of the Auth + Document Management System in detail, covering both the **Backend (BE)** and **Frontend (FE)** and how they connect.

---

## Table of Contents

1. [Big Picture - How FE & BE Talk](#1-big-picture---how-fe--be-talk)
2. [Backend Deep Dive](#2-backend-deep-dive)
   - [Clean Architecture (Layers)](#21-clean-architecture-layers)
   - [Request Lifecycle](#22-request-lifecycle)
   - [Database & Prisma ORM](#23-database--prisma-orm)
   - [Authentication (JWT)](#24-authentication-jwt)
   - [Middleware Chain](#25-middleware-chain)
   - [File Upload (Multer)](#26-file-upload-multer)
   - [Validation (Zod)](#27-validation-zod)
   - [Error Handling](#28-error-handling)
   - [Security Features](#29-security-features)
3. [Frontend Deep Dive](#3-frontend-deep-dive)
   - [Component Architecture](#31-component-architecture)
   - [Routing & Protection](#32-routing--protection)
   - [Auth State Management (Context)](#33-auth-state-management-context)
   - [Axios Interceptors (Auto Token Refresh)](#34-axios-interceptors-auto-token-refresh)
   - [Custom Hooks](#35-custom-hooks)
   - [Pages & UI Components](#36-pages--ui-components)
4. [Complete Flow Examples](#4-complete-flow-examples)
   - [Registration Flow](#41-registration-flow)
   - [Login Flow](#42-login-flow)
   - [Token Refresh Flow](#43-token-refresh-flow)
   - [File Upload Flow](#44-file-upload-flow)
   - [Document Search Flow](#45-document-search-flow)
5. [How FE & BE Connect - File by File Map](#5-how-fe--be-connect---file-by-file-map)
6. [Key Concepts for FE Developers Learning BE](#6-key-concepts-for-fe-developers-learning-be)

---

## 1. Big Picture - How FE & BE Talk

```
┌──────────────────────────────────────────┐       HTTP (JSON)       ┌──────────────────────────────────────────┐
│              FRONTEND (React)            │ ◄─────────────────────► │              BACKEND (Express)           │
│                                          │                         │                                          │
│  Browser: http://localhost:5173          │   Axios sends requests  │  Server: http://localhost:5000           │
│                                          │   to /api/v1/*          │                                          │
│  - React components render UI           │                         │  - Express receives HTTP requests        │
│  - User interactions trigger API calls   │                         │  - Processes through middleware chain    │
│  - Tokens stored in localStorage         │                         │  - Returns JSON responses               │
│  - Axios auto-attaches JWT token         │                         │  - Reads/writes to PostgreSQL           │
└──────────────────────────────────────────┘                         └──────────────────────────────────────────┘
                                                                                      │
                                                                                      ▼
                                                                     ┌──────────────────────────┐
                                                                     │   PostgreSQL Database     │
                                                                     │   - Users table           │
                                                                     │   - RefreshTokens table   │
                                                                     │   - Documents table       │
                                                                     └──────────────────────────┘
```

**Key point**: FE and BE are **completely separate apps**. They run on different ports. The FE doesn't know about Express, and the BE doesn't know about React. They only talk through **HTTP requests** (JSON data back and forth).

---

## 2. Backend Deep Dive

### 2.1 Clean Architecture (Layers)

The backend is split into **4 layers**, each with a single responsibility:

```
Request → Route → Controller → Service → Repository → Database
                                                         │
Response ← Controller ← Service ← Repository ← Database ┘
```

| Layer | File Location | What It Does | Analogy |
|-------|--------------|--------------|---------|
| **Route** | `src/routes/*.ts` | Maps URLs to controllers. Attaches middleware (auth, validate). | The **receptionist** - directs you to the right desk |
| **Controller** | `src/controllers/*.ts` | Reads `req`, calls service, sends `res`. No logic. | The **waiter** - takes your order, brings your food |
| **Service** | `src/services/*.ts` | Business logic. Makes decisions, applies rules. | The **chef** - actually does the cooking |
| **Repository** | `src/repositories/*.ts` | Database queries only. Prisma calls live here. | The **fridge** - stores and retrieves ingredients |

**Why separate them?**

```
BAD (everything in one file):
route.post('/register', async (req, res) => {
  // Validation here
  // DB query here
  // Password hashing here
  // JWT generation here
  // Error handling here
  // 200 lines of tangled code...
});

GOOD (clean architecture):
route.post('/register',
  validate(registerSchema),           // Middleware handles validation
  authController.register             // Controller calls service
);
// Controller → calls authService.register()
// Service → hashes password, calls userRepository.create()
// Repository → prisma.user.create()
```

**Rule**: Each layer only talks to its **immediate neighbor**. Controller never calls Repository directly. Service never touches `req` or `res`.

---

### 2.2 Request Lifecycle

When the frontend sends `POST /api/v1/auth/register`, here's **every step** that happens on the backend:

```
1. Express receives the HTTP request
        │
2. app.ts middleware chain runs (in order):
   ├─ helmet()           → Adds security headers (X-Frame-Options, etc.)
   ├─ cors()             → Checks if http://localhost:5173 is allowed origin
   ├─ generalLimiter     → Checks if this IP has < 100 requests in 15 min
   ├─ express.json()     → Parses the JSON body into req.body
   ├─ cookieParser()     → Parses any cookies
   ├─ request logger     → Logs "POST /api/v1/auth/register"
   └─ swagger UI         → Skipped (URL doesn't match /api-docs)
        │
3. Router matches URL:
   ├─ app.use('/api/v1', routes)       → strips /api/v1
   ├─ router.use('/auth', authRoutes)  → strips /auth
   └─ router.post('/register', ...)    → matches /register
        │
4. Route-level middleware:
   ├─ authLimiter                      → 10 requests/15min for auth routes
   └─ validate(registerSchema, 'body') → Zod validates name, email, password
        │
5. Controller: authController.register
   ├─ Reads validated req.body
   └─ Calls authService.register(req.body)
        │
6. Service: authService.register
   ├─ Checks if email exists (userRepository.findByEmail)
   ├─ Hashes password with bcrypt (12 salt rounds)
   ├─ Creates user (userRepository.create)
   ├─ Generates JWT access token (15 min) + refresh token (7 days)
   └─ Stores refresh token in DB (tokenRepository.create)
        │
7. Response: 201 Created
   {
     "success": true,
     "data": {
       "user": { "id": "...", "name": "...", "email": "...", "role": "USER" },
       "accessToken": "eyJhbGciOi...",
       "refreshToken": "eyJhbGciOi..."
     }
   }
```

If **anything goes wrong** at any step, the error is caught by the **global error handler** (`error.middleware.ts`) at the very end of the chain.

---

### 2.3 Database & Prisma ORM

**Prisma** is an ORM (Object-Relational Mapper) - it lets you talk to the database using TypeScript instead of raw SQL.

#### Schema (`prisma/schema.prisma`)

Three tables with relationships:

```
┌──────────────┐       ┌──────────────────┐       ┌──────────────────┐
│    User      │       │  RefreshToken    │       │    Document      │
├──────────────┤       ├──────────────────┤       ├──────────────────┤
│ id (UUID)    │──┐    │ id (UUID)        │       │ id (UUID)        │
│ name         │  │    │ token (unique)   │       │ fileName         │
│ email (uniq) │  ├───►│ userId (FK)      │       │ mimeType         │
│ password     │  │    │ expiresAt        │       │ fileSize         │
│ role (enum)  │  │    │ createdAt        │       │ filePath         │
│ createdAt    │  │    └──────────────────┘       │ userId (FK)      │◄──┘
└──────────────┘  │                               │ createdAt        │
                  └──────────────────────────────►└──────────────────┘
                     One-to-Many (1 user → many tokens/docs)
```

#### How Prisma Translates to SQL

```typescript
// What you write in the repository:
prisma.user.create({
  data: { name: 'John', email: 'john@example.com', password: 'hashed...' }
})

// What Prisma generates and sends to PostgreSQL:
// INSERT INTO "User" (id, name, email, password, role, "createdAt")
// VALUES (uuid_generate(), 'John', 'john@example.com', 'hashed...', 'USER', NOW())

// Querying with filter:
prisma.document.findMany({
  where: { userId: 'abc', fileName: { contains: 'report', mode: 'insensitive' } },
  skip: 0,
  take: 10,
  orderBy: { createdAt: 'desc' }
})

// Generates:
// SELECT * FROM "Document"
// WHERE "userId" = 'abc' AND "fileName" ILIKE '%report%'
// ORDER BY "createdAt" DESC
// LIMIT 10 OFFSET 0
```

#### Prisma Client Singleton (`src/prisma/prisma.ts`)

```typescript
// Why singleton? In development, hot-reload would create a new PrismaClient every time
// you save a file, eventually exhausting database connections.
// The singleton ensures only ONE connection pool exists.

const globalForPrisma = globalThis as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

---

### 2.4 Authentication (JWT)

#### What is JWT?

A JWT (JSON Web Token) is a **signed string** that contains user info. It looks like:

```
eyJhbGciOiJIUzI1NiJ9.eyJpZCI6ImFiYyIsImVtYWlsIjoiam9obkBleC5jb20iLCJyb2xlIjoiVVNFUiJ9.signature
|--- Header ---|.|----- Payload (your data) ------|.|- Signature -|
```

The server **signs** it with a secret key. When the client sends it back, the server **verifies** the signature - if anyone tampered with the payload, the signature won't match.

#### Two Token Strategy

| Token | Lifespan | Stored Where | Purpose |
|-------|----------|-------------|---------|
| **Access Token** | 15 minutes | localStorage (FE) | Proves "I am user X" for API calls |
| **Refresh Token** | 7 days | localStorage (FE) + Database (BE) | Gets a new access token when it expires |

**Why two tokens?**
- Access tokens are **short-lived** so if stolen, damage is limited (15 min window)
- Refresh tokens are **long-lived** but stored in DB, so we can **revoke** them (delete from DB on logout)
- This gives us both **security** (short access token) and **convenience** (user stays logged in for 7 days)

#### Token Rotation (Security Feature)

```
OLD REFRESH TOKEN ──► Server validates it ──► DELETES old token from DB
                                            ──► Creates NEW refresh + access tokens
                                            ──► Stores NEW refresh token in DB

Why? If an attacker stole the old refresh token, it's already deleted.
They can't use it because it no longer exists in the database.
```

#### Files Involved

| File | What It Does |
|------|-------------|
| `utils/jwt.ts` | `generateAccessToken()`, `generateRefreshToken()`, `verifyAccessToken()`, `verifyRefreshToken()` |
| `middleware/auth.middleware.ts` | Extracts token from `Authorization: Bearer <token>` header, verifies it, sets `req.user` |
| `middleware/role.middleware.ts` | Checks `req.user.role` against allowed roles (e.g., `authorize('ADMIN')`) |
| `services/auth.service.ts` | Register, login, refresh, logout business logic |
| `repositories/token.repository.ts` | CRUD operations for refresh tokens in DB |

---

### 2.5 Middleware Chain

Middleware are functions that run **between** receiving the request and sending the response. They run in **order** (the order you call `app.use()` matters!).

```
app.use(helmet);          // 1st: Security headers
app.use(cors);            // 2nd: CORS check
app.use(generalLimiter);  // 3rd: Rate limiting
app.use(express.json);    // 4th: Parse body
app.use(cookieParser);    // 5th: Parse cookies
app.use(requestLogger);   // 6th: Log request
app.use('/api/v1', routes); // 7th: Match routes
app.use(notFoundHandler); // 8th: 404 for unmatched routes
app.use(errorHandler);    // 9th: Catch all errors (MUST BE LAST)
```

#### Route-Level Middleware

Routes can add their own middleware. Example for `POST /documents`:

```typescript
router.post('/',
  authenticate,              // 1. Verify JWT → sets req.user
  upload.single('document'), // 2. Multer saves file to disk → sets req.file
  documentController.upload  // 3. Controller handles the rest
);
```

For `GET /admin/users`:

```typescript
router.get('/users',
  authenticate,           // 1. Verify JWT
  authorize('ADMIN'),     // 2. Check role is ADMIN
  userController.getAll   // 3. Return all users
);
```

---

### 2.6 File Upload (Multer)

Multer is middleware that handles `multipart/form-data` (file uploads).

```
Frontend                           Backend
   │                                  │
   │  POST /documents                 │
   │  Content-Type: multipart/form-data
   │  Body: [binary file data]        │
   │ ──────────────────────────────► │
   │                                  │
   │                    Multer middleware:
   │                    1. Reads binary stream
   │                    2. Generates UUID filename (prevents collisions)
   │                    3. Saves to ./uploads/abc-123.pdf
   │                    4. Sets req.file = { originalname, mimetype, size, path }
   │                                  │
   │                    Controller:
   │                    5. Reads req.file
   │                    6. Saves metadata to DB (fileName, mimeType, fileSize, filePath)
   │                                  │
   │  ◄────────────────────────────  │
   │  201: { data: { id, fileName, ...} }
```

**Download works in reverse:**
1. Controller looks up document by ID in DB
2. Gets the `filePath` from the record
3. Streams the file back to the client with proper `Content-Type` header

---

### 2.7 Validation (Zod)

Zod validates incoming data **before** it reaches the controller. If validation fails, it returns 400 Bad Request immediately.

```typescript
// Schema definition (validators/auth.validator.ts):
const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

// Middleware usage (routes/auth.routes.ts):
router.post('/register', validate(registerSchema, 'body'), authController.register);

// What happens:
// 1. Request body: { name: "J", email: "not-an-email", password: "12" }
// 2. Zod checks each field against the schema
// 3. Returns 400: { errors: ["Name must be at least 2 characters", ...] }
// 4. Controller NEVER runs (bad data stopped at the gate)
```

**Why validate on the backend too (not just frontend)?**
- Frontend validation can be **bypassed** (open browser DevTools, call API directly with curl)
- Backend validation is the **last line of defense**
- Never trust client data

---

### 2.8 Error Handling

#### Custom Error Class (`ApiError`)

```typescript
class ApiError extends Error {
  statusCode: number;
  isOperational: boolean;  // true = expected error, false = bug

  // Factory methods for common HTTP errors:
  static badRequest(msg)    → 400
  static unauthorized(msg)  → 401
  static forbidden(msg)     → 403
  static notFound(msg)      → 404
  static conflict(msg)      → 409
  static internal(msg)      → 500
}
```

#### Global Error Handler (`error.middleware.ts`)

```
Any error thrown anywhere in the chain → caught here

if (error instanceof ApiError):
  → Send the error's statusCode + message (operational, expected error)

else:
  → Send 500 Internal Server Error (unexpected bug, don't leak details)
  → Log the full error for developers
```

---

### 2.9 Security Features

| Feature | How | File |
|---------|-----|------|
| **Helmet** | Sets security headers (X-Frame-Options, CSP, etc.) | `app.ts` |
| **CORS** | Only allows requests from `http://localhost:5173` | `app.ts` |
| **Rate Limiting** | General: 100 req/15min. Auth: 10 req/15min | `rateLimiter.middleware.ts` |
| **Password Hashing** | bcrypt with 12 salt rounds (never store plain text) | `auth.service.ts` |
| **JWT Signed Tokens** | Tokens are signed with a secret key, can't be forged | `utils/jwt.ts` |
| **Token Rotation** | Old refresh token deleted on refresh (stolen tokens become useless) | `auth.service.ts` |
| **Input Validation** | All input validated with Zod before processing | `validate.middleware.ts` |
| **File Type Filter** | Only PDF, PNG, JPG, GIF, DOC, DOCX allowed | `upload.middleware.ts` |
| **UUID Filenames** | Uploaded files renamed to UUID (prevents path traversal) | `upload.middleware.ts` |
| **Generic Error Messages** | "Invalid email or password" (doesn't reveal which was wrong) | `auth.service.ts` |
| **Ownership Checks** | Users can only access/delete their own documents | `document.service.ts` |

---

## 3. Frontend Deep Dive

### 3.1 Component Architecture

```
App.tsx
├── AuthProvider (global auth state)
│   └── BrowserRouter
│       └── Routes
│           ├── /login → LoginPage
│           ├── /register → RegisterPage
│           │
│           └── ProtectedRoute (must be logged in)
│               └── AppLayout
│                   ├── Navbar (top: user info, logout)
│                   ├── Sidebar (left: navigation links)
│                   └── <Outlet> (content area)
│                       ├── / → DashboardPage
│                       │      ├── Search input
│                       │      ├── DocumentTable
│                       │      ├── Pagination
│                       │      └── FileUploadModal
│                       │
│                       └── ProtectedRoute (ADMIN only)
│                           ├── /admin/users → AdminUsersPage
│                           └── /admin/documents → AdminDocumentsPage
```

### 3.2 Routing & Protection

#### Public vs Protected Routes

```typescript
// App.tsx
<Routes>
  {/* PUBLIC: Anyone can access */}
  <Route path="/login" element={<LoginPage />} />
  <Route path="/register" element={<RegisterPage />} />

  {/* PROTECTED: Must be logged in */}
  <Route element={<ProtectedRoute />}>
    <Route element={<AppLayout />}>
      <Route path="/" element={<DashboardPage />} />

      {/* ADMIN ONLY: Must be logged in AND have ADMIN role */}
      <Route element={<ProtectedRoute role="ADMIN" />}>
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/documents" element={<AdminDocumentsPage />} />
      </Route>
    </Route>
  </Route>
</Routes>
```

#### How ProtectedRoute Works

```
User visits /admin/users
        │
ProtectedRoute checks:
├── isLoading? → Show <Spinner /> (checking auth...)
├── Not authenticated? → <Navigate to="/login" />
├── role="ADMIN" but user.role !== "ADMIN"? → <Navigate to="/" />
└── All good? → <Outlet /> (render the child route)
```

---

### 3.3 Auth State Management (Context)

React Context acts as **global state** - any component can access the logged-in user without prop drilling.

```
                    AuthProvider
                   /     |      \
                  /      |       \
           Navbar    Sidebar    DashboardPage
           │         │          │
           │         │          │
      useAuth()  useAuth()  useAuth()
      gets user  checks     gets user
      for name   role for   for API calls
                 admin links
```

#### AuthContext provides:

| Value | Type | Description |
|-------|------|-------------|
| `user` | `User \| null` | Current logged-in user object, or null |
| `isLoading` | `boolean` | True while checking auth on app load |
| `isAuthenticated` | `boolean` | `!!user` - shortcut for "is logged in?" |
| `login(data)` | `function` | Calls login API, stores tokens, sets user |
| `register(data)` | `function` | Calls register API, stores tokens, sets user |
| `logout()` | `function` | Calls logout API, clears tokens, sets user to null |

#### On App Load (Page Refresh):

```
1. AuthProvider mounts → isLoading = true
2. Check: Does localStorage have an access token?
   ├── NO  → isLoading = false (show login page)
   └── YES → Call GET /auth/me with the token
             ├── Success → setUser(response.data) → isLoading = false
             └── 401 Error → Axios interceptor tries refresh
                             ├── Refresh works → retry GET /me → setUser
                             └── Refresh fails → clearTokens → redirect to /login
```

---

### 3.4 Axios Interceptors (Auto Token Refresh)

This is the **smartest part** of the frontend. It makes authentication invisible to the rest of the app.

#### Request Interceptor (runs before every request)

```
Every API call (documentsApi.list(), authApi.getMe(), etc.)
        │
Request Interceptor:
├── Gets access token from localStorage
├── Attaches it: headers.Authorization = "Bearer eyJ..."
└── Sends the request
```

#### Response Interceptor (runs after every response)

```
API Response received
        │
├── Status 200-299? → Return response normally
│
└── Status 401 (Unauthorized)?
    │
    ├── Is a refresh already in progress?
    │   └── YES → Add this request to the QUEUE (wait for refresh)
    │
    └── NO → Start refreshing:
        1. Set isRefreshing = true
        2. Call POST /auth/refresh-token with the refresh token
        │
        ├── Refresh SUCCESS:
        │   ├── Store new tokens in localStorage
        │   ├── Retry ALL queued requests with new token
        │   └── Retry the original request with new token
        │
        └── Refresh FAILED:
            ├── Clear all tokens
            ├── Reject all queued requests
            └── Redirect to /login
```

**Why the queue?** Imagine the dashboard loads and makes 3 API calls at once. All 3 get 401 (token expired). Without the queue, we'd make 3 refresh requests. With the queue, only the **first** one refreshes, and the other 2 wait and retry.

---

### 3.5 Custom Hooks

| Hook | File | Purpose |
|------|------|---------|
| `useAuth()` | `hooks/useAuth.ts` | Shortcut for `useContext(AuthContext)` - access user, login, logout |
| `useDocuments()` | `hooks/useDocuments.ts` | Fetch documents (paginated), delete, download |
| `useFileUpload()` | `hooks/useFileUpload.ts` | Upload file with progress tracking |

#### useDocuments - Fetch, Delete, Download

```typescript
const {
  documents,       // Document[] - the current page of documents
  pagination,      // { page, limit, total, totalPages }
  isLoading,       // boolean - true while fetching
  fetchDocuments,  // (page, limit, search?) => fetch from API
  deleteDocument,  // (id) => delete + refresh list
  downloadDocument // (id, fileName) => download as blob → trigger browser download
} = useDocuments();
```

#### How Download Works (Blob Pattern)

```
1. Call GET /documents/:id with responseType: 'blob'
2. Backend streams the file bytes
3. Axios receives binary data as a Blob
4. Create a temporary URL: URL.createObjectURL(blob)
5. Create a hidden <a> element with href = tempURL, download = fileName
6. Programmatically click it → browser's download dialog opens
7. Clean up: remove <a>, revoke the URL
```

---

### 3.6 Pages & UI Components

#### Pages

| Page | Route | What It Does |
|------|-------|-------------|
| `LoginPage` | `/login` | Email + password form. Uses React Hook Form + Zod. On submit → `login()` from AuthContext |
| `RegisterPage` | `/register` | Name + email + password + confirm password. Cross-field validation (passwords must match) |
| `DashboardPage` | `/` | Document list with search (debounced, 400ms), pagination, upload button. Main page for users |
| `AdminUsersPage` | `/admin/users` | Table of all registered users. ADMIN only |
| `AdminDocumentsPage` | `/admin/documents` | Table of ALL documents from ALL users. Shows uploader name |

#### Reusable UI Components

| Component | Purpose |
|-----------|---------|
| `Button` | Primary, danger, ghost variants with loading spinner |
| `Input` | Form input with label + error message (works with React Hook Form via `forwardRef`) |
| `Modal` | Generic overlay with backdrop click to close |
| `Spinner` | Animated loading indicator (small, medium, large) |
| `EmptyState` | "No documents found" placeholder |
| `DocumentTable` | Table rendering documents with download/delete actions |
| `FileUploadModal` | Drag-and-drop file upload with progress bar |
| `Pagination` | Page navigation with smart page number display |

---

## 4. Complete Flow Examples

### 4.1 Registration Flow

```
User fills form on RegisterPage
        │
        ▼
[FRONTEND] RegisterPage
├── React Hook Form validates (name, email, password, confirmPassword)
├── Zod schema checks: passwords match? email valid? name min 2 chars?
├── Calls register() from AuthContext
│
├── [FRONTEND] AuthContext.register()
│   ├── Calls authApi.register({ name, email, password })
│   │
│   ├── [FRONTEND] Axios Request Interceptor
│   │   └── No token yet (first request), sends without Authorization header
│   │
│   ├── ────── HTTP POST /api/v1/auth/register ──────►
│   │
│   ├── [BACKEND] Express middleware chain
│   │   ├── helmet, cors, rateLimiter, json parser
│   │   ├── authLimiter (10 req/15min for auth routes)
│   │   └── validate(registerSchema) → checks name, email, password
│   │
│   ├── [BACKEND] authController.register
│   │   └── Calls authService.register(req.body)
│   │
│   ├── [BACKEND] authService.register
│   │   ├── Check: email already exists? → 409 Conflict
│   │   ├── Hash password with bcrypt (12 rounds)
│   │   ├── Create user in DB (userRepository.create)
│   │   ├── Generate access token (JWT, 15 min)
│   │   ├── Generate refresh token (JWT, 7 days)
│   │   └── Store refresh token in DB (tokenRepository.create)
│   │
│   ├── ◄────── 201: { user, accessToken, refreshToken } ──────
│   │
│   ├── [FRONTEND] AuthContext receives response
│   │   ├── setTokens(accessToken, refreshToken) → saved to localStorage
│   │   ├── setUser(userData) → React state updated
│   │   └── toast.success('Registration successful!')
│   │
│   └── [FRONTEND] ProtectedRoute re-evaluates
│       └── isAuthenticated = true → renders DashboardPage
```

### 4.2 Login Flow

Same as registration but:
- Backend checks: does email exist? does password match the hash?
- Uses generic "Invalid email or password" error (security: don't reveal which is wrong)

### 4.3 Token Refresh Flow

```
User's access token expires after 15 min. They click "Next Page" on documents.
        │
        ▼
[FRONTEND] fetchDocuments(2, 10)
├── Axios sends GET /documents?page=2&limit=10
├── Request Interceptor attaches the EXPIRED access token
│
├── ────── HTTP GET /api/v1/documents?page=2&limit=10 ──────►
│
├── [BACKEND] auth.middleware verifies token → EXPIRED → 401
│
├── ◄────── 401 Unauthorized ──────
│
├── [FRONTEND] Response Interceptor catches 401
│   ├── isRefreshing = false → start refresh
│   ├── Gets refresh token from localStorage
│   │
│   ├── ────── HTTP POST /api/v1/auth/refresh-token ──────►
│   │
│   ├── [BACKEND] authService.refreshToken
│   │   ├── Find refresh token in DB → exists
│   │   ├── Verify JWT signature → valid
│   │   ├── DELETE old refresh token (rotation!)
│   │   ├── Generate NEW access + refresh tokens
│   │   └── Store NEW refresh token in DB
│   │
│   ├── ◄────── 200: { accessToken, refreshToken } ──────
│   │
│   ├── Store new tokens in localStorage
│   ├── Retry original request with new access token
│   │
│   ├── ────── GET /documents?page=2&limit=10 (with NEW token) ──────►
│   │
│   └── ◄────── 200: { documents, pagination } ──────
│
└── User sees page 2 of documents. They never knew the token expired!
```

### 4.4 File Upload Flow

```
User drags a file into FileUploadModal
        │
        ▼
[FRONTEND] FileUploadModal
├── Validates: file type allowed? size < 10MB?
├── Creates FormData, appends file as 'document'
├── Calls documentsApi.upload(file, onProgress)
│   ├── onUploadProgress callback updates progress bar (0% → 100%)
│
├── ────── POST /api/v1/documents (multipart/form-data) ──────►
│
├── [BACKEND] authenticate middleware → verifies JWT
├── [BACKEND] upload.single('document') → Multer middleware
│   ├── Reads the file stream from the request
│   ├── Generates UUID filename: "a1b2c3d4-e5f6.pdf"
│   ├── Saves to ./uploads/a1b2c3d4-e5f6.pdf
│   └── Sets req.file = { originalname, mimetype, size, path }
│
├── [BACKEND] documentController.upload
│   └── Calls documentService.upload(req.file, req.user.id)
│       └── documentRepository.create({ fileName, mimeType, fileSize, filePath, userId })
│
├── ◄────── 201: { data: { id, fileName, mimeType, fileSize, ...} } ──────
│
└── [FRONTEND] Modal closes, document list refreshes, shows new file
```

### 4.5 Document Search Flow

```
User types "report" in the search box
        │
        ▼
[FRONTEND] DashboardPage
├── searchTerm state updates on every keystroke: "r", "re", "rep", ...
├── useEffect with 400ms debounce timer
│   ├── User types "r" → starts 400ms timer
│   ├── User types "re" (100ms later) → cancels old timer, starts new 400ms
│   ├── User types "rep" (100ms later) → cancels, restarts
│   ├── User stops typing... 400ms passes
│   └── Timer fires → fetchDocuments(1, 10, "report")
│
├── ────── GET /api/v1/documents?page=1&limit=10&search=report ──────►
│
├── [BACKEND] validate(documentQuerySchema, 'query')
│   └── Validates & coerces: page=1, limit=10, search="report"
│
├── [BACKEND] documentService.getAll({ page: 1, limit: 10, search: "report" }, userId)
│   ├── Builds Prisma WHERE: { userId, fileName: { contains: "report", mode: "insensitive" } }
│   ├── Runs findMany + count in parallel (Promise.all)
│   └── Returns paginated results
│
├── ◄────── 200: { data: [matching docs], pagination: { total: 3 } } ──────
│
└── [FRONTEND] Table updates to show only documents matching "report"
```

---

## 5. How FE & BE Connect - File by File Map

This shows which frontend file talks to which backend file:

```
FRONTEND                              BACKEND
────────                              ───────

api/axios.ts ─────────────────────►  middleware/auth.middleware.ts
(attaches Bearer token)               (reads Authorization header)

api/auth.api.ts ──────────────────►  routes/auth.routes.ts
├── register()                        ├── POST /register
├── login()                           ├── POST /login
├── logout()                          ├── POST /logout
└── getMe()                           └── GET /me (user.routes.ts)
                                           │
                                           ▼
                                      controllers/auth.controller.ts
                                           │
                                           ▼
                                      services/auth.service.ts
                                           │
                                           ▼
                                      repositories/user.repository.ts
                                      repositories/token.repository.ts

api/documents.api.ts ─────────────►  routes/document.routes.ts
├── list(page, limit, search)         ├── GET /
├── upload(file)                      ├── POST /
├── download(id)                      ├── GET /:id
└── delete(id)                        └── DELETE /:id
                                           │
                                           ▼
                                      controllers/document.controller.ts
                                           │
                                           ▼
                                      services/document.service.ts
                                           │
                                           ▼
                                      repositories/document.repository.ts

api/admin.api.ts ─────────────────►  routes/admin.routes.ts
├── getUsers()                        ├── GET /users
└── getAllDocuments()                  └── GET /documents/admin/all (document.routes.ts)

contexts/AuthContext.tsx               (uses api/auth.api.ts)
hooks/useDocuments.ts                  (uses api/documents.api.ts)
hooks/useFileUpload.ts                 (uses api/documents.api.ts)

types/auth.types.ts ◄───matches───►  types/auth.types.ts
types/document.types.ts ◄──matches──► types/document.types.ts
(FE and BE define the same shapes so data flows correctly)
```

---

## 6. Key Concepts for FE Developers Learning BE

### Things That Are Similar (FE vs BE)

| Concept | Frontend (React) | Backend (Express) |
|---------|-----------------|-------------------|
| Entry point | `main.tsx` | `server.ts` |
| Config | `vite.config.ts` | `config/env.ts` |
| Routing | React Router (`<Route>`) | Express Router (`router.get()`) |
| Middleware | React Context, HOCs | Express middleware (`app.use()`) |
| Validation | Zod + React Hook Form | Zod + validate middleware |
| State | `useState`, Context | Database (PostgreSQL) |
| Error boundary | Error Boundary component | Global error handler middleware |
| Types | `types/*.ts` | `types/*.ts` |

### Things That Are Different

| Frontend | Backend |
|----------|---------|
| Runs in the **browser** | Runs on the **server** (Node.js) |
| State lives in **memory** (re-renders, gone on refresh) | State lives in a **database** (permanent) |
| Handles **UI** and user interaction | Handles **data** and business rules |
| Trusts nothing from the server (shows errors) | Trusts nothing from the client (validates everything) |
| One user at a time | Many users simultaneously |
| `npm run dev` → Vite dev server (HMR) | `npm run dev` → nodemon + tsx (auto-restart) |

### Think of the Backend Like a Restaurant

```
FRONTEND = The customer
  - Looks at the menu (UI)
  - Places an order (API request)
  - Gets the food (API response)
  - Doesn't go into the kitchen

BACKEND = The restaurant

  Route        = The menu (what you can order: GET /dishes, POST /order)
  Controller   = The waiter (takes your order, brings your food)
  Service      = The chef (decides HOW to cook, applies recipes/rules)
  Repository   = The fridge/pantry (stores and retrieves raw ingredients)
  Database     = The actual storage (freezer, shelves, containers)
  Middleware   = The host/security (checks your reservation, ID, dress code)
  Validation   = The waiter double-checking ("You want WHAT on your pizza?")
```

### The Most Important BE Concept: Middleware

In React, you think in **components** (UI building blocks).
In Express, you think in **middleware** (request processing pipeline).

```
// React: Components wrap other components
<AuthProvider>          ← Provides auth state
  <ProtectedRoute>      ← Checks if logged in
    <AppLayout>          ← Provides layout
      <DashboardPage />  ← The actual page
    </AppLayout>
  </ProtectedRoute>
</AuthProvider>

// Express: Middleware runs in sequence on every request
app.use(helmet);          // ← Adds security headers
app.use(cors);            // ← Checks if origin is allowed
app.use(rateLimiter);     // ← Checks request count
app.use(authenticate);    // ← Checks JWT token
app.use(authorize);       // ← Checks user role
// → Controller runs
```

Both are **layers** that wrap your core logic. The difference is:
- React layers are **nested** (parent → child)
- Express layers are **sequential** (runs one after another, top to bottom)

---

## Quick Reference: All Backend API Responses

Every API response follows this format:

```json
// Success:
{
  "success": true,
  "data": { ... }       // The actual data
}

// Error:
{
  "success": false,
  "message": "What went wrong"
}
```

| Status Code | Meaning | When |
|------------|---------|------|
| 200 | OK | Successful GET, PUT, DELETE |
| 201 | Created | Successful POST (new resource created) |
| 400 | Bad Request | Validation failed (invalid input) |
| 401 | Unauthorized | Missing or invalid JWT token |
| 403 | Forbidden | Valid token but insufficient role (USER trying ADMIN route) |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate (e.g., email already registered) |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected bug (check logs) |
