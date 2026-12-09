# DAALLO AIRLINE backend foundation

This directory contains the first NestJS backend foundation for the 12-phase implementation. It currently provides a versioned health endpoint at `GET /api/v1/health` and a normalized PostgreSQL foundation migration at `database/001_foundation.sql`.

The health response intentionally reports `database: not-configured` until an authorized PostgreSQL connection is provided. No flights, fares, passengers, payments, or airline operational records are seeded.

Run locally:

```bash
npm install
npm run build
PORT=3000 npm start
```
