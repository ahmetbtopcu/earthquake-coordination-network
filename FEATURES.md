# Features

## Overview

Earthquake Coordination Network is a disaster response platform for coordinating aid between donors and recipients. Register as donor or recipient, post aid requests, track trucks, share real-time updates. Offline-first PWA.

## Core Features

### Authentication
- ID + password (scrypt hash)
- Persistent session (30 days)
- Account types: **Donor** (sends aid) / **Recipient** (receives aid)

### Aid Requests
- 9 categories: Shelter, Food, Medicine, Clothing, Equipment, Transport, Psychological Support, Search & Rescue, Other
- Recipients can create one open request at a time
- Triage view: Red / Orange / Yellow urgency bands

### Truck Tracking
- Register trucks with plate, color, content summary, location, ETA
- Status flow: en route → at hub → delivered
- QR cargo logging
- Driver Mode: one-tap status updates (En Route / Obstacle / Delivered)

### Community Timeline
- Real-time posts from members
- Phone numbers auto-detected and forwarded to coordination centers

### Admin (Crisis Desk)
- Summary stats: open requests, fulfilled, trucks en route
- Heat map: need density by category and location
- Blacklist management
- CSV export (needs, trucks)

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS, TypeScript
- **Backend:** Go, net/http
- **Database:** PostgreSQL (docker-compose)

## Quick Start

```bash
# Database
docker-compose up -d db

# Frontend
cd frontend && npm run dev
# → http://localhost:3000

# Backend (optional, frontend has mock API)
cd backend && go run ./cmd
# → http://localhost:8080
```

**Demo accounts** — Password for all: `123456`

| ID | Role |
|----|------|
| 22222222222 | Admin (Crisis Desk, Blacklist) |
| 33333333333 | Donor (trucks, fulfillment) |
| 55555555555 | Driver |
| 11111111111 | Recipient |
