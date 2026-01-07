
# Zentrais Auth Service

## Overview

Zentrais Auth Service is a NestJS-based, security-focused authentication and authorization backend that provides:

- Email + password signup & login
- Email verification via OTP
- Password reset via OTP (forgot password flow)
- Short-lived JWT access tokens (RS256)
- Long-lived refresh tokens with rotation and theft detection
- Secure session management, cookie-based refresh tokens
- Resource-ready design for integration with other Zentrais microservices (chat, debate, marketplace)

---

## Tech Stack

- **Runtime**: Node.js (ESM)
- **Framework**: NestJS
- **Language**: TypeScript
- **DB**: PostgreSQL + TypeORM
- **Auth**:
  - JWT (RS256), separate keys for access/refresh
  - Argon2id password hashing
  - OTP for email verification

---

## Features

### Authentication

- **Signup**: email + password
- **Login**: email + password, returns access + refresh tokens
- **Logout**: revokes refresh token session
- **Refresh**: rotates refresh token and issues new access token

### Email Verification

- **Generate OTP** on signup
- **Verify OTP** to mark email as verified
- **Resend OTP** with attempt + time limits

### Password Reset

- **Forgot Password**: Request password reset OTP via email
- **Reset Password**: Verify OTP and set new password
- **Session Revocation**: All user sessions are revoked on password reset (forces re-login)
- **Email Enumeration Protection**: Generic response prevents email discovery attacks

### Token Model

- **Access Tokens**
  - RS256-signed JWT
  - Payload: `sub` (userId), `iat`, `exp`, plus standard claims (`iss`, `aud`)
  - Short-lived (`JWT_ACCESS_TOKEN_EXPIRES_IN`, default 10m)
- **Refresh Tokens**
  - RS256-signed JWT with `sessionId` claim
  - Stored only as a **hash** in DB
  - Long-lived (`JWT_REFRESH_TOKEN_EXPIRES_IN`, default 30d)
  - Rotation on each refresh
  - Theft detection via sessionId + hash mismatch → revoke all user sessions

### Security

- Passwords stored with **Argon2id**
- Refresh tokens stored as **Argon2id hashes**
- OTPs stored as hashes and time-limited
- HTTP-only, Secure cookies for refresh tokens
- CORS configured for authenticated browser use
- Centralized exception handling with custom DB error mapping
- Race conditions addressed for OTP attempts and uniqueness constraints

---

## Project Structure (High Level)

```text
src/
  main.ts                # App bootstrap
  app.module.ts          # Root module
  app.controller.ts      # Basic health/info (optional)

  controllers/
    auth.controller.ts   # /auth endpoints

  services/
    auth.service.ts      # Signup/login/refresh/logout flows
    jwt.service.ts       # JWT signing & verification
    crypto.service.ts    # Argon2 hashing, random tokens
    otp.service.ts       # OTP generation/verification
    services.module.ts   # Aggregates services & providers

  entities/
    user.entity.ts       # Users table
    refresh-token.entity.ts  # Refresh token sessions
    email-otp.entity.ts      # Email OTPs
    entities.module.ts       # Entity registration

  dto/
    signup.dto.ts
    login.dto.ts
    verify-email.dto.ts
    resend-otp.dto.ts

  utils/
    constants.ts         # Expiry times, enums (e.g. EmailOtpPurpose)
    exception-handler.ts # Global exception filter

  migrations/
    <timestamp>-migration.ts # TypeORM migrations
```

---

## Getting Started (Local Development)

### 1. Prerequisites

- Node.js 18+
- npm or yarn
- PostgreSQL instance
- OpenSSL (for generating RSA keys)

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Variables

Use `.env.sample` as reference and create `.env`:

```env
PORT=3000
NODE_ENV=development

FRONTEND_URL=http://localhost:8000

DATABASE_URL=postgresql://user:password@localhost:5432/zentrais_auth

DB_RETRY_ATTEMPTS=3
DB_RETRY_DELAY=2000

# JWT
JWT_ISSUER=https://auth.zentrais.com
JWT_AUDIENCE=zentrais-services
JWT_ACCESS_TOKEN_EXPIRES_IN=10m
JWT_REFRESH_TOKEN_EXPIRES_IN=30d

JWT_ACCESS_TOKEN_PRIVATE_KEY_PATH=./keys/access_token/private.pem
JWT_ACCESS_TOKEN_PUBLIC_KEY_PATH=./keys/access_token/public.pem
JWT_REFRESH_TOKEN_PRIVATE_KEY_PATH=./keys/refresh_token/private.pem
JWT_REFRESH_TOKEN_PUBLIC_KEY_PATH=./keys/refresh_token/public.pem

JWT_ACCESS_TOKEN_KEY_ID=key-2024-01
JWT_REFRESH_TOKEN_KEY_ID=key-2024-01

# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@zentrais.com
APP_NAME=Zentrais
```

> Adjust DB URL, frontend URL, Email App-password and paths as needed.

### 4. Generate RSA Keys

```bash
mkdir -p keys/access_token keys/refresh_token

# Access token keys
openssl genrsa -out keys/access_token/private.pem 2048
openssl rsa -in keys/access_token/private.pem -pubout -out keys/access_token/public.pem

# Refresh token keys
openssl genrsa -out keys/refresh_token/private.pem 2048
openssl rsa -in keys/refresh_token/private.pem -pubout -out keys/refresh_token/public.pem
```

### 5. Database Setup & Migrations

Make sure PostgreSQL is running and the database exists.

```bash
# Create database if needed (example for psql)
createdb zentrais_auth

# Run TypeORM migrations (local development)
npm run migration:run:local

# Or check migration status
npm run migration:show
```

**For Production:**

```bash
# 1. Build the project first
npm run build

# 2. Run migrations in production
npm run migration:run:prod

# 3. Verify migrations were applied
npm run migration:show:prod

# 4. If needed, revert last migration (use with caution!)
npm run migration:revert:prod
```

> **Important:** Always backup your database before running migrations in production. Run migrations during deployment, before starting the application service.

> Check `ormconfig.ts` / TypeORM config for CLI integration details.

### 6. Run the Service

```bash
# Development (watch mode)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

Service will listen on `http://localhost:3000` by default.

---

## API Endpoints

Base path: `http://localhost:3000`

### Health (optional)

- `GET /health` – Health check (if implemented in `app.controller.ts`)

### Auth

#### 1. POST `/auth/signup`

**Request:**

```json
{
  "email": "user@example.com",
  "password": "StrongPass123!"
}
```

**Response (201):**

```json
{
  "message": "User created successfully",
  "email": "user@example.com"
}
```

Behavior:
- Checks if email already exists
- Hashes password with Argon2id
- Creates user with `emailVerified = false`
- Generates email OTP (for VERIFY_EMAIL)

---

#### 2. POST `/auth/verify-email`

**Request:**

```json
{
  "email": "user@example.com",
  "otp": "123456"
}
```

**Response (200):**

```json
{
  "message": "Email verified successfully"
}
```

Behavior:
- Finds user by email
- Verifies OTP via `OtpService.verifyOtp`
- Marks `emailVerified = true` on success

---

#### 3. POST `/auth/resend-otp`

**Request:**

```json
{
  "email": "user@example.com"
}
```

**Response (200):**

```json
{
  "message": "OTP sent successfully",
  "email": "user@example.com"
}
```

Behavior:
- Ensures user exists and is not already verified
- Generates new OTP

---

#### 4. POST `/auth/login`

**Request:**

```json
{
  "email": "user@example.com",
  "password": "StrongPass123!"
}
```

**Response (200):**

```json
{
  "accessToken": "<JWT_ACCESS_TOKEN>"
}
```

- **Refresh token** is returned by the service and should be set by controller as HTTP-only cookie (`refreshToken`).

Behavior:
- Validates credentials
- Ensures `emailVerified = true`
- Issues:
  - Access token (short-lived)
  - Refresh token (JWT with sessionId)
- Persists hashed refresh token in `refresh_tokens` table

---

#### 5. POST `/auth/refresh`

**Request:**

- Requires `refreshToken` cookie (httpOnly)
- Empty body

**Response (200):**

```json
{
  "accessToken": "<NEW_JWT_ACCESS_TOKEN>"
}
```

- Also sets **new** `refreshToken` cookie (rotation).

Behavior:
- Verifies refresh token JWT
- Looks up session by `sessionId` & `userId`
- Checks:
  - Session exists
  - Not revoked
  - Not expired
  - Token hash matches (theft detection)
- On theft (hash mismatch with valid sessionId):
  - Revokes all sessions for the user
  - Returns 403 with security violation message
- On success:
  - Rotates refresh token (new JWT & hash)
  - Returns new access token

---

#### 6. POST `/auth/logout`

**Request:**

- Requires `refreshToken` cookie (if present, but handled gracefully if missing/invalid)

**Response (200):**

```json
{
  "message": "Logged out successfully"
}
```

Behavior:
- Verifies refresh token (if valid)
- Marks that session as revoked
- Controller should clear `refreshToken` cookie

---

#### 7. POST `/auth/forgot-password`

**Request:**

```json
{
  "email": "user@example.com"
}
```

**Response (200):**

```json
{
  "message": "If an account with that email exists, a password reset code has been sent."
}
```

Behavior:
- Finds user by email (if exists)
- Generates OTP for password reset (`RESET_PASSWORD` purpose)
- Sends OTP via email
- Returns generic message regardless of whether user exists (prevents email enumeration)
- OTP expires in 5 minutes

**Security Note:** The response message is intentionally generic to prevent attackers from discovering which emails are registered in the system.

---

#### 8. POST `/auth/reset-password`

**Request:**

```json
{
  "email": "user@example.com",
  "otp": "123456",
  "newPassword": "NewSecurePass123!"
}
```

**Response (200):**

```json
{
  "message": "Password reset successfully. Please login with your new password."
}
```

Behavior:
- Finds user by email
- Verifies OTP for `RESET_PASSWORD` purpose
- Hashes new password with Argon2id
- Updates user password
- **Revokes all refresh token sessions** (forces re-login on all devices)
- Returns success message
---

## Data Model

### `users`

- `id` (uuid, PK)
- `email` (unique)
- `password` (hashed via Argon2id)
- `emailVerified` (boolean)
- Timestamps (`createdAt`, `updatedAt`, etc.)

### `refresh_tokens`

- `id` (uuid, PK)
- `userId` (FK → users.id)
- `sessionId` (string, part of composite unique index with userId)
- `hashedToken` (Argon2id hash of refresh token JWT)
- `createdAt` / `lastUsedAt`
- `expriesAt`
- `isRevoked`
- `deviceInfo`

Composite uniqueness:
- `@Index('IDX_UNIQUE_SESSION_USER', ['sessionId', 'userId'], { unique: true })`

### `email_otps`

- `id` (uuid, PK)
- `userId` (FK → users.id)
- `purpose` (enum: `VERIFY_EMAIL` or `RESET_PASSWORD`)
- `otpHash` (hash of OTP)
- `expiresAt`
- `attempts` / `maxAttempts`
- `usedAt` (nullable)
- `createdAt` / `updatedAt`

**OTP Purposes:**
- `VERIFY_EMAIL`: Used for email verification during signup
- `RESET_PASSWORD`: Used for password reset flow

---

## Error Handling

- Global exception filter: `AllExceptionsFilter`
  - Catches all exceptions (`@Catch()`)
  - Maps `HttpException` to HTTP responses
  - Maps `QueryFailedError` (TypeORM) to user-friendly DB errors:
    - Unique violations (duplicate entries)
    - Foreign key violations
    - NOT NULL violations
    - Check constraints
    - Connection/syntax errors
  - Logs errors with NestJS `Logger`
  - Returns structured JSON with:
    - `statusCode`, `timestamp`, `path`, `method`, `message`, (optional) `details` in dev

---

## Frontend Integration Best Practices

### Token Handling

- **Access Token**
  - Store **in memory** only (e.g., React state, context)
  - Send with every request:
    ```http
    Authorization: Bearer <accessToken>
    ```
- **Refresh Token**
  - Never store in JS-accessible storage
  - Sent as `httpOnly`, `secure`, `sameSite=strict` cookie named `refreshToken`
  - Browser automatically sends it for `POST /auth/refresh` & `POST /auth/logout`

### CORS & Cookies

- Frontend must:
  - Use `withCredentials: true` in fetch/XHR/Axios for refresh/logout
  - Be hosted at the domain in `FRONTEND_URL`
- Backend:
  - `app.enableCors({ origin: FRONTEND_URL, credentials: true })`
  - Refresh endpoint should be CSRF-safe (strict SameSite + POST + custom header if needed)

### Suggested Frontend Flow

1. **Login**
   - Call `POST /auth/login` with email/password
   - Store `accessToken` in memory
   - `refreshToken` cookie is set automatically by browser

2. **Authenticated API Calls**
   - Attach `Authorization: Bearer <accessToken>` header
   - If API returns `401`:
     - Call `POST /auth/refresh` with `withCredentials: true`
     - On success, retry original request with new `accessToken`
     - On refresh failure, redirect to login

3. **Logout**
   - Call `POST /auth/logout` with `withCredentials: true`
   - Clear in-memory `accessToken`
   - Redirect to login

4. **App Bootstrapping**
   - On app load, optionally call `POST /auth/refresh` once:
     - If success: set `accessToken` in memory
     - If fail: remain unauthenticated

5. **Password Reset Flow**
   - User clicks "Forgot Password" → Call `POST /auth/forgot-password` with email
   - User receives OTP via email
   - User enters OTP + new password → Call `POST /auth/reset-password`
   - On success: Clear any stored tokens, redirect to login
   - User logs in with new password

---

## Microservice Integration (Backend)

Other services (chat, debate, marketplace) should:

1. **Validate Access Tokens**
   - Use `@nestjs/jwt` or `jose` to verify RS256 JWTs with Auth Service public key
   - Check:
     - `iss` matches `JWT_ISSUER`
     - `aud` matches expected audience (e.g. `zentrais-services`)
     - `exp` not expired

2. **Attach User Context**
   - Decode token and set `req.user = { userId: sub, roles? }`
   - Use `userId` in resource checks (e.g. DB joins, ownership)

3. **Service-to-Service Calls**
   - When acting on behalf of user: forward `Authorization: Bearer <accessToken>`
   - For internal-only calls (future): support service-level tokens (Phase-2)

### Example: JWT Verification Middleware for NestJS

Here's a complete example of how to verify JWT tokens in other microservices:

**1. Install dependencies:**

```bash
npm install @nestjs/jwt jose
npm install --save-dev @types/jsonwebtoken
```

**2. Create JWT verification service:**

```typescript
  constructor(private jwtService: JwtService) {
    // Load public key from Auth Service
    this.publicKey = readFileSync(
      process.env.AUTH_PUBLIC_KEY_PATH || './keys/auth-public.pem'
    );
    this.issuer = process.env.JWT_ISSUER || 'https://auth.zentrais.com';
    this.audience = process.env.JWT_AUDIENCE || 'zentrais-services';
  }

  async verifyToken(token: string): Promise<{ userId: string; iat: number; exp: number }> {
    try {
      const decoded = this.jwtService.verify(token, {
        publicKey: this.publicKey,
        algorithms: ['RS256'],
        issuer: this.issuer,
        audience: this.audience,
      }) as { sub: string; iat: number; exp: number };

      return {
        userId: decoded.sub,
        iat: decoded.iat,
        exp: decoded.exp,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
```

**3. Create authentication middleware:**

```typescript
  async use(req: Request, res: Response, next: NextFunction) {
    const [type, tok] = req.headers.authorization?.split(' ') ?? [];
    const token = type === 'Bearer' ? tok : undefined;
    
    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      const decoded = await this.jwtVerificationService.verifyToken(token);
      
      // Attach user to request object
      (req as any).user = {
        userId: decoded.userId,
        iat: decoded.iat,
        exp: decoded.exp,
      };
      
      next();
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

```

**4. Apply middleware in your module:**

```typescript
@Module({
  imports: [
    JwtModule.register({}), // Required for JwtService
    // ... other imports
  ],
  providers: [JwtVerificationService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(JwtAuthMiddleware)
      .forRoutes('*'); // Apply to all routes, or specify: .forRoutes
  }
}
```

**5. Use in your controllers:**

```typescript
@Controller('chats')
export class ChatController {
  @Get()
  async getChats(@Req() req: Request) {
    // Access authenticated user
    const userId = (req as any).user.userId;
    
    // Use userId for resource-based authorization
    return this.chatService.getUserChats(userId);
  }
}
```

**6. Environment variables for your service:**

```env
# JWT Verification
AUTH_PUBLIC_KEY_PATH=./keys/auth-public.pem
JWT_ISSUER=https://auth.zentrais.com
JWT_AUDIENCE=zentrais-services
```

**Note:** Copy the public key file (`public.pem`) from Auth Service's `keys/access_token/` directory to your service's keys directory, or fetch it from the JWKS endpoint when available.

---

## CI/CD & Deployment Notes

### Build

- ESM + TypeScript build via Nest CLI (`nest build`)
- Output in `dist/` as ESM
- Ensure Node 18+ in runtime

```bash
npm run build
```

### Database Migrations (Production)

**Before starting the service in production, run migrations:**

```bash
# Build the project
npm run build

# Run migrations
npm run migration:run:prod

# Verify migrations
npm run migration:show:prod
```

**Deployment Pipeline Example:**

```yaml
# Example CI/CD step (GitHub Actions, GitLab CI, etc.)
- name: Build application
  run: npm run build

- name: Run database migrations
  run: npm run migration:run:prod
  env:
    DATABASE_URL: ${{ secrets.DATABASE_URL }}

- name: Start application
  run: npm run start:prod
  env:
    DATABASE_URL: ${{ secrets.DATABASE_URL }}
    SMTP_USER: ${{ secrets.SMTP_USER }}
    SMTP_PASS: ${{ secrets.SMTP_PASS }}  # App password for email
    JWT_ACCESS_TOKEN_PRIVATE_KEY_PATH: ${{ secrets.JWT_ACCESS_TOKEN_PRIVATE_KEY_PATH }}
    JWT_REFRESH_TOKEN_PRIVATE_KEY_PATH: ${{ secrets.JWT_REFRESH_TOKEN_PRIVATE_KEY_PATH }}
    # ... other secrets
```

**Required Secrets for CI/CD:**
- `DATABASE_URL`: PostgreSQL connection string
- `SMTP_USER`: Email account for sending OTPs
- `SMTP_PASS`: **App Password** (generate from email provider, not regular password)
- JWT key paths (or key contents as secrets)
- `FRONTEND_URL`: Frontend domain for CORS
- Other environment variables as needed

> **Best Practice:** Run migrations as a separate deployment step before starting the application. This ensures the database schema is up-to-date before the service starts accepting requests.

### Environment for Production

- `NODE_ENV=production`
- Secure TLS termination (HTTPS)
- Keys stored securely (e.g. mounted secrets, KMS)
- Proper `FRONTEND_URL`, CORS origin must be exact
- `SMTP_USER`: Email account for sending OTPs
- `SMTP_PASS`: **App Password** (not regular password) for Gmail/email provider


### Health Checks

- Configure load balancer to hit `/health` for readiness/liveness

---

## Testing

### Unit Tests

```bash
npm test
```

- Uses Jest
- `src/test/*.spec.ts`

### E2E Tests

```bash
npm run test:e2e
```

- Uses `test/app.e2e-spec.ts` + `test/jest-e2e.json`
- Bootstraps Nest app and hits HTTP endpoints

---

## Logging & Monitoring

- Global `AllExceptionsFilter` logs errors
- For production:
  - Pipe logs to central logging (e.g., CloudWatch, ELK)
  - Add metrics (e.g., Prometheus endpoint) for auth events

---

## Future Improvements (Phase 2+)

- JWKS endpoint for public key distribution (`/.well-known/jwks.json`)
- Rate limiting (login, signup, OTP, refresh)
- Full audit logging (who did what, when)
- Service-to-service auth (service tokens)
- OAuth support
- Multi-factor auth (MFA) support

---
