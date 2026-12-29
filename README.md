# Bechedaw — Frontend (`Bechedaw-Client`)

Next.js 15 App Router frontend for **Bechedaw**, a community buy-and-sell marketplace built with TypeScript, Tailwind CSS, Better Auth, Framer Motion, and Lucide icons.

- **Client repository**: https://github.com/minhazulkader/Bechedaw-Client
- **Server repository**: https://github.com/minhazulkader/Bechedaw-Server

## Features

### Public Marketplace
- **Homepage** (`/`): Emerald-branded hero, live popular categories, featured listings, latest arrivals, trust highlights, and How It Works.
- **Browse & Search** (`/listings`): URL-synced search, category, condition (`new`, `like-new`, `used`, `refurbished`), location, min/max BDT price range, sorting, active-filter chips, collapsible mobile filters, and pagination.
- **Listing Details** (`/listings/[id]`): Canonical SEO-friendly slug URLs with backward-compatible MongoDB ID redirect, image gallery with crossfade transitions, stock/sold-out state, seller info, wishlist toggle, reviews with star ratings, and Stripe Checkout initiation.
- **Categories & Onboarding**: `/categories`, `/become-a-seller`, `/register?role=seller` (preselected Seller role), `/about`, `/contact`, `/terms`.
- **AI Shopping Assistant**: Floating dialog grounded in live approved, in-stock listings via `/api/assistant` (Gemini server-side route with safe fallback).
- **SEO & Accessibility**: `Plus Jakarta Sans` font, `icon.svg`, dynamic `sitemap.xml`, `robots.txt` disallowing private routes, Open Graph / Twitter metadata, `aria-live` toast notifications, accessible `ConfirmDialog`, keyboard focus rings, and `prefers-reduced-motion` support.

### Role-Based Dashboards
- **Buyer** (`/dashboard/user`): Overview stats, orders with 4-step progress timeline, order details (`/orders/[id]`), printable HTML invoices (escaped output), mark delivered, refund request, delivered-order reviews, wishlist, seller application status, profile with ImgBB avatar upload, and notifications.
- **Seller** (`/dashboard/seller`): Approved-seller hub with inventory & paid revenue metrics, monthly sales trend, listings CRUD with stock & ImgBB multi-image upload, sales fulfillment (paid-only shipping guard), buyer purchases view, business profile, and notifications.
- **Admin** (`/dashboard/admin`): Platform analytics, user management (search, ban/unban, role changes), seller application review, listing moderation & featuring, category CRUD, order filtering (status + date range) & refund handling, transactions table, review moderation, and notifications.

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript 5
- **Styling & UI**: Tailwind CSS 3.4, Framer Motion 12, Lucide React
- **Authentication**: Better Auth (MongoDB adapter, JWT plugin, optional Google OAuth)
- **Integrations**: Express API (`NEXT_PUBLIC_API_URL`), Google Gemini (server route), ImgBB image uploads (`/api/upload`)

## Project Structure

```text
web/
├── src/
│   ├── app/
│   │   ├── api/            # assistant, auth/[...all], upload routes
│   │   ├── auth/callback/  # OAuth role-routing callback
│   │   ├── become-a-seller/
│   │   ├── categories/
│   │   ├── dashboard/      # user/, seller/, admin/, notifications/
│   │   ├── listings/       # browse and [id] detail/slug view
│   │   ├── login/, register/, about/, contact/, terms/, unauthorized/
│   │   ├── icon.svg, robots.ts, sitemap.ts, layout.tsx, globals.css
│   ├── components/         # Navbar, Footer, DashboardShell, ListingForm,
│   │                       # AvatarUpload, ProfileAvatar, ConfirmDialog,
│   │                       # Assistant, toast, motion, ui
│   └── lib/                # api.ts, auth.ts, auth-client.ts
├── .env.example
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template and fill in values (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
3. Start the backend server (`Bechedaw-Server`) on port `5000`, then run:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Environment Variables

Configure these in `.env.local` locally and in **Vercel → Project Settings → Environment Variables** for production:

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Public | Backend API base URL (e.g. `https://<api-host>/api`) |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical frontend URL used for metadata, sitemap, robots, and trusted origins |
| `BETTER_AUTH_URL` | Server | Better Auth base URL (match production frontend origin) |
| `BETTER_AUTH_SECRET` | Server | Shared secret matching `Bechedaw-Server` (`min 32 chars`) |
| `MONGODB_URI` | Server | MongoDB connection string (same `bechedaw` database as backend) |
| `GOOGLE_CLIENT_ID` | Server | Optional — enables Google OAuth sign-in when paired with secret |
| `GOOGLE_CLIENT_SECRET` | Server | Optional — Google OAuth client secret |
| `GEMINI_API_KEY` | Server | Optional — powers Gemini replies in `/api/assistant` (falls back to listing list if unset) |
| `GEMINI_MODEL` | Server | Optional — defaults to `gemini-3.8-flash` |
| `IMGBB_API_KEY` | Server | Required for profile photo and listing image uploads via `/api/upload` |

For Google OAuth, register `<FRONTEND_URL>/api/auth/callback/google` in Google Cloud Console (`http://localhost:3000/api/auth/callback/google` for local development).

## Verification Commands

Run TypeScript and production build sequentially:

```bash
npx tsc --noEmit --incremental false
npm run build
npm run start
```

## Deployment Notes (Vercel)

- Import the `Bechedaw-Client` repository (framework preset: **Next.js**).
- Build command: `npm run build` (default); Node.js 20+.
- Set all required environment variables above using HTTPS production URLs (no `localhost`).
- Keep `BETTER_AUTH_SECRET` and `MONGODB_URI` identical to the backend deployment.
