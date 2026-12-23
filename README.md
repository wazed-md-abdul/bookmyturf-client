# BookMyTurf Client

Next.js (App Router), TypeScript, and Tailwind CSS frontend for BookMyTurf.

## Why `/api/*` is rewritten to Express
Next.js rewrites `/api/:path*` to `BACKEND_URL` (default `http://localhost:5000`) in `next.config.ts`.
That keeps the Express server's `httpOnly` JWT cookie **first-party** so page JavaScript cannot read the token and browsers send it reliably on authenticated requests.

Payment gateway callbacks (`/payments/success`, `/payments/fail`, `/payments/ipn`) still go directly to the Express server's `SERVER_URL`.

## Pages
- `/` — Landing page (unchanged)
- `/turfs` — Search, filter, sort, and paginated turf listing
- `/turfs/[id]` — Turf details, date picker, hourly slot grid, booking + Stripe test checkout start
- `/login` & `/register` — Auth pages supporting safe internal `?next=...` redirects
- `/dashboard/player` — Player bookings, Pay Now, Cancel, payment status banner
- `/dashboard/owner` — Owner stats, create/edit/delete turfs, approve/complete bookings
- `/dashboard/admin` — Admin stats, manage user roles & block status, view all payments

## Local setup
1. Copy `.env.example` to `.env.local` (set `BACKEND_URL=http://localhost:5000`).
2. `npm install`
3. `npm run dev`

## Deploy (Vercel)
Set `BACKEND_URL` to your deployed Express server URL (e.g. `https://bookmyturf-server.onrender.com`).
