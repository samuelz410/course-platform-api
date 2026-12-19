Modular NestJS learning platform backend built for security, clean architecture, and live API demos.

## Features
- **Auth & RBAC:** JWT authentication, bcrypt password hashing, `JwtAuthGuard`, `RolesGuard` (`STUDENT`, `INSTRUCTOR`, `ADMIN`).
- **Courses:** Full CRUD, search & pagination, instructor ownership checks.
- **Thumbnail Uploads:** `multer` + `sharp` resizing to `800x450` WebP with magic-byte file-type validation.
- **Lessons & AI Summarizer:** Lesson CRUD with timeout-safe OpenAI summarization and deterministic fallback.
- **Enrollments & Progress:** Course enrollment, duplicate prevention, lesson completion & automatic progress percentage calculation.
- **Background Jobs:** BullMQ queue & Redis worker processor (`NotificationsModule`).
- **Security & Observability:** Helmet, Throttler rate limiting, global `ValidationPipe`, request logger middleware, uniform response transformer, and exception filter.
- **Interactive API Docs:** Swagger UI available at `http://localhost:3000/api/docs`.

## Quick Start
```bash
npm install
npm run start:dev