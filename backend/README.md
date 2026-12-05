# Hospital Queue Backend Starter

Express + MongoDB REST API starter for the Hospital Patient Queue Optimisation and Appointment Scheduling System.

## Setup
1. Install Node.js 20+ and MongoDB (local or Atlas).
2. `cd backend && npm install`
3. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
4. `npm run dev`

Health check: `GET http://localhost:5000/api/health`

## Initial API routes
- `POST /api/auth/register` — public patient registration only
- `POST /api/auth/login`
- `GET /api/departments`
- `GET /api/departments/doctors`
- `POST /api/appointments`
- `GET /api/appointments`
- `PATCH /api/appointments/:id/status`
- `POST /api/queue/check-in/:appointmentId`
- `GET /api/queue?doctor=<id>&date=YYYY-MM-DD`
- `PATCH /api/queue/:id`

All protected routes use `Authorization: Bearer <token>`.

## Important notes
- Create staff accounts (DOCTOR, RECEPTIONIST, ADMIN) through a secure admin-only provisioning workflow before deployment. Public signup cannot assign staff roles.
- Priority is assigned/updated by authorised clinical staff. This is queue ordering support, not automated diagnosis or clinical triage.
- Queue ordering is configurable (`QUEUE_STRATEGY`): `FCFS`, `STATIC_PRIORITY`, or `AGING_PRIORITY` (default). Aging stops low-priority patients waiting indefinitely; EMERGENCY patients are never overtaken. Production deployment needs atomic queue-number allocation, audit logs, input validation, automated tests, stronger access controls and a reviewed clinical workflow.

## Scheduling strategies and simulation
- Strategies live in `src/services/scheduling.service.js` (pure functions, unit-tested).
- `npm run simulate` compares all three strategies on identical simulated patient arrivals and writes `simulation-results.json` / `.csv`.
  Options: `npm run simulate -- --doctors=2 --arrivals=8.4 --hours=8 --runs=500 --aging=0.2`
- `npm test` runs the unit tests (validation, error handling, scheduling, simulation).
- Estimated waiting time for patients uses each doctor's real average consultation time (last 30 days), falling back to 15 minutes.
