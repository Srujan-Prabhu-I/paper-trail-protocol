# Paper-Trail Protocol

Offline-first cryptographic chain-of-custody for high-stakes exam papers.

## Architecture

| Layer | Modules |
|-------|---------|
| **Presentation** | Next.js PWA, Official Dashboard, Admin Console |
| **Business Logic** | custody-enforcer, anomaly-detector, qr-handover, sync-manager |
| **Security Core** | ECDSA P-256, hash chain, time-lock policies |
| **Data** | IndexedDB (offline), `/api/sync` cloud store, Supabase schema |

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

- **/** — Landing & architecture overview
- **/dashboard** — Official demo (time-lock, QR handover, sync)
- **/admin** — Admin console (timeline, anomalies, Groq AI)

## Project Structure

```
src/
  app/
    api/sync/          # Sync offline events to cloud store
    api/anomalies/     # Anomaly analysis + Groq AI
    api/admin/         # Admin dashboard data
    dashboard/         # Official PWA demo
    admin/             # Admin console
  components/          # UI components
  hooks/               # usePaperTrail hook
  lib/
    crypto.ts          # ECDSA + hash chain
    offline-storage.ts # IndexedDB (Dexie)
    sync-manager.ts    # Offline → cloud sync
    qr-handover.ts     # QR custody transfer
    custody-enforcer.ts
    anomaly-detector.ts
    server/            # Server-side store + Groq
supabase/schema.sql    # PostgreSQL schema for Supabase
data/                  # Local cloud store (dev)
```

## Environment Variables

Copy `.env.example` to `.env.local`:

```bash
GROQ_API_KEY=           # Optional — AI custody analysis
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## Demo Flow

1. Go to `/dashboard`
2. Create a time-locked asset (opens 8:45 AM)
3. Try transfer before 8:45 — **denied** with anomaly alert
4. Add witness, transfer after window — **approved**
5. Generate QR for offline handover
6. Force sync — events push to cloud via `/api/sync`
7. Open `/admin` to see timeline and run Groq analysis

## Team APEX — Module Ownership

- **Frontend** — PWA, dashboard UI, admin console
- **Backend** — API routes, cloud store, sync pipeline
- **Security** — crypto core, QR handover, custody enforcer
- **AI** — anomaly detection, Groq integration

## Presentations

- `round1_pitch.html` — Round 1 idea pitch
- `round2.html` — Round 2 architecture pitch
