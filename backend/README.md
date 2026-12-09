# DAALLO AIRLINE backend foundation

This directory contains the first NestJS backend foundation for the 12-phase implementation. It currently provides a versioned health endpoint at `GET /api/v1/health` and a normalized PostgreSQL foundation migration at `database/001_foundation.sql`.

The health response intentionally reports `database: not-configured` until an authorized PostgreSQL connection is provided. No flights, fares, passengers, payments, or airline operational records are seeded.

Phase 3 adds database-backed `/api/v1/auth/register`, `/login`, `/refresh`, `/logout`, and protected `/me` endpoints. Access tokens are signed JWTs, refresh tokens are stored only as SHA-256 hashes and rotated on use, passwords are bcrypt-hashed, and admin routes are protected by server-side roles and permissions. Set `JWT_SECRET` and `DATABASE_URL` before using authentication.

Run locally:

```bash
npm install
npm run build
npm test
PORT=3000 npm start
```
