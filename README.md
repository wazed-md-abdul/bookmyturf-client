<div align="center">

# BOOKMY<span style="color:#c8ff4d;">TURF</span> — Client

**Match night under floodlights — a modern football turf booking frontend.**

[![Live Demo](https://img.shields.io/badge/Live_App-client--kappa--ebon.vercel.app-c8ff4d?style=for-the-badge&labelColor=050b09)](https://client-kappa-ebon.vercel.app/)
[![Backend API](https://img.shields.io/badge/API-server--six--sigma--91.vercel.app-0c1713?style=for-the-badge&labelColor=050b09)](https://server-six-sigma-91.vercel.app/)

![Next.js](https://img.shields.io/badge/Next.js_16-050b09?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-050b09?style=flat-square&logo=react&logoColor=c8ff4d)
![TypeScript](https://img.shields.io/badge/TypeScript-050b09?style=flat-square&logo=typescript&logoColor=3178c6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-050b09?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-050b09?style=flat-square&logo=reactquery&logoColor=ff4154)
![GSAP](https://img.shields.io/badge/GSAP-050b09?style=flat-square&logo=greensock&logoColor=88ce02)

</div>

---

## Test Credentials

Use any of the accounts below to explore all three role dashboards right away:

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@bookmyturf.local` | `Admin123456` | Manage users, flags, roles, feature requests, homepage featured turfs & owners, payments |
| **Owner** | `wazedjiad@gmail.com` | `Asdfg123` | Add/edit/delete turfs, Cloudinary WebP gallery, map coordinates, bookings, feature requests & chat |
| **Player** | `wazedmdabdul007@gmail.com` | `Asdfg123` | Search turfs, book hourly slots, Stripe Checkout, PDF invoices, manage bookings |

> **Security note:** If this repository is public, avoid reusing these passwords on any personal accounts.

---

## Highlights

- **Match-Night Stadium UI** — Night (`#050b09`), turf panel (`#0c1713`), chalk (`#eef5ef`), and lime (`#c8ff4d`) design with `Anton` + `Inter` typography, 3D floodlit hero pitch, animated football cursor, GSAP scroll reveals, and Lenis smooth scrolling.
- **Role-Based Dashboards** — Separate **Player**, **Owner**, and **Admin** dashboards with a shared live-highlighting team-sheet sidebar and consistent **Edit Profile** view.
- **Multi-Image Cloudinary Galleries** — Owners upload multiple turf photos (auto-converted to **WebP**), reorder sequence (`#1 Cover`, drag-and-drop or quick buttons), and delete images; turf detail pages auto-cycle smoothly when 2+ images are present.
- **Interactive Maps (No Paid API Keys)** — Owners enter an address, paste a Google Maps link / `lat, lng`, or tap **Use my current location**. Details pages render an embedded OpenStreetMap pin and direct Google Maps link.
- **Safe Payments & PDF Invoices** — Stripe Checkout (test mode), instant PDF invoice download after payment, and automatic email notifications for bookings, approvals, cancellations, messages, and account updates.
- **First-Party Auth Cookies** — Next.js rewrites `/api/*` directly to the Express server so the `httpOnly` JWT cookie stays first-party and secure.

---

## Architecture: Why `/api/*` Is Rewritten

```mermaid
flowchart LR
  Browser["Browser (Next.js App)"] -->|"Same-origin /api/* + httpOnly Cookie"| Rewrite["Next.js rewrite proxy"]
  Rewrite -->|"BACKEND_URL"| API["Express + TypeScript API"]
  API --> DB["PostgreSQL (pg)"]
  Browser -->|"Checkout redirect"| Stripe["Stripe Checkout"]
  Stripe -->|"GET /payments/success"| API
```

Keeping API calls under `/api/*` in [`next.config.ts`](./next.config.ts) makes authentication cookies **first-party**, protecting JWTs from XSS (`httpOnly: true`) while avoiding cross-domain cookie issues on Vercel. Payment gateway callbacks (`/payments/success`, `/payments/fail`, `/payments/ipn`) go directly to the backend `SERVER_URL`.

---

## Pages

| Route | Description |
| :--- | :--- |
| `/` | Hero pitch under floodlights, quick search, live slot picker, pitch size guide, price split calculator, tactical formation board, admin-featured turfs & owners, FAQ |
| `/turfs` | URL-synced search, area filter, pitch size filter, sort, and pagination |
| `/turfs/[id]` | Auto-cycling WebP gallery, OpenStreetMap embed, hourly slot picker, booking confirmation (profile-completion gated), similar turfs |
| `/login` & `/register` | Email/password + Google Sign-In with safe `?next=` redirects (new Google users go straight to `/profile?welcome=1`) |
| `/profile` | Role-aware profile editor with Cloudinary WebP avatar upload, phone, city/area, bio, and role extras |
| `/checkout/result` | Match-ticket payment confirmation screen with instant **Download Invoice (PDF)** |
| `/dashboard/player` | Upcoming/past bookings, **Pay Now**, **Invoice PDF**, **Cancel**, profile/flag notices |
| `/dashboard/owner` | Stats, Add/Edit turf with Cloudinary multi-upload & coordinates, manage photos dialog, approve/complete bookings, **Get Featured** requests & admin messaging |
| `/dashboard/admin` | Stats, **Owner Feature Requests** (approve/reject/reply), manual homepage featured turfs & owners, user avatars/roles/flag/block, payments ledger & PDF invoices |

---

## Local Setup

```bash
# 1. Copy environment template
cp .env.example .env.local

# 2. Set backend URL (no trailing slash)
# BACKEND_URL=http://localhost:5000

# 3. Install dependencies & run dev server
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `BACKEND_URL` | **Yes** | Deployed Express server origin used by `/api/*` rewrites (no trailing slash) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Optional | Google OAuth Client ID (also fetched automatically from backend `/api/auth/config`) |

---

## Deploy on Vercel

1. Import this `client` folder as a Vercel project (Framework Preset: **Next.js**).
2. Add `BACKEND_URL` pointing to your deployed backend URL (e.g. `https://server-six-sigma-91.vercel.app`).
3. Deploy — and make sure your backend's `CLIENT_URL` matches your frontend Vercel URL, plus add the frontend origin to Google Cloud Console's **Authorized JavaScript origins**.

<div align="center">
  <sub>Built with Next.js 16 · TypeScript · Tailwind CSS v4 · TanStack Query · GSAP · Lenis</sub>
</div>
