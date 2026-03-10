# Health Tracker System

Full-stack starter for:
- Login/registration with password (JWT)
- Patient dashboard (vitals, reports, medications)
- Medicine-time reminders (browser notifications)
- Multi-language UI (English/Hindi/Telugu)
- API endpoint to receive heart/breath readings from a light-sensor device/app

## Run locally

### 1) Install

From `app/`:

```bash
npm install
```

### 2) Configure env

- Copy `backend/.env.example` to `backend/.env`
- Copy `frontend/.env.example` to `frontend/.env`

### 3) Start

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000/api/health`

## API quick reference

- `POST /api/auth/register` { email, password, displayName? }
- `POST /api/auth/login` { email, password }
- `GET /api/me` (Bearer token)
- `GET/POST /api/reports` (Bearer token)
- `GET/POST /api/medications` (Bearer token)
- `GET /api/vitals?limit=50` (Bearer token)
- `POST /api/vitals` (Bearer token) { heartBpm?, breathRpm?, rawLight?, recordedAt? }

