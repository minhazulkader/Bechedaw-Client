# Bechedaw — Community Buy & Sell Marketplace

Bechedaw is a community-based multi-vendor marketplace where users can discover products, buy items, and manage their own product listings.

**Live Website:** https://bechedaw-marketplace.vercel.app

**Repositories:** [Client](https://github.com/minhazulkader/Bechedaw-Client) · [Server](https://github.com/minhazulkader/Bechedaw-Server)

## Features

- **Marketplace:** Browse products with search, category filters, condition filters, sorting, and pagination.
- **Authentication:** Email/password registration and Google sign-in.
- **Buyer Dashboard:** Manage orders, wishlist, reviews, and profile.
- **Seller Dashboard:** Create and manage listings, handle customer orders, and view sales information.
- **Admin Dashboard:** Manage users, products, and marketplace activities.
- **Payments:** Stripe Checkout integration with server-side payment verification.
- **Real-time Updates:** Live order and dashboard synchronization using Server-Sent Events (SSE).
- **AI Assistant:** Gemini-powered shopping assistance.
- **Responsive Design:** Optimized for mobile, tablet, and desktop.

## Technology Stack

- Next.js (App Router)
- React & TypeScript
- Tailwind CSS
- Better Auth
- MongoDB
- Stripe
- Google OAuth
- ImgBB
- Google Gemini API
- Server-Sent Events

## Project Structure

```text
web/
├── public/
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   ├── listings/
│   │   └── ...
│   ├── components/
│   ├── hooks/
│   └── lib/
├── package.json
└── README.md
```

## Installation

**Requirements:** Node.js and npm.

```bash
git clone https://github.com/minhazulkader/Bechedaw-Client.git
cd Bechedaw-Client
npm install
```

Create a `.env.local` file in the project root:

```env
MONGODB_URI=
MONGODB_DATABASE=

BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_API_BASE_URL=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

Use the actual environment values provided for your deployment. Never commit secret credentials.

## Run Locally

```bash
npm run dev
```

Open `http://localhost:3000`.

Production build:

```bash
npm run build
npm run start
```

## Authentication & User Roles

Authentication is managed by Better Auth in the Next.js application.

The platform supports three roles:

| Role | Access |
|---|---|
| Buyer | Browse products, purchase items, manage orders |
| Seller | Manage listings and customer orders |
| Admin | Manage users, products, and marketplace operations |

Protected operations are authorized by the backend, not by frontend role information alone.

## Backend API

The client communicates with the Express backend for:

- User profiles and account information
- Product listings and marketplace search
- Orders and order status management
- Wishlist and reviews
- Seller and admin operations
- Dashboard statistics
- Payment verification
- Image uploads
- Notifications and real-time events

**Backend Repository:** [Bechedaw-Server](https://github.com/minhazulkader/Bechedaw-Server)

## Stripe Payment Flow

1. The client requests a Checkout Session from the backend.
2. The backend creates the Stripe Checkout Session.
3. The buyer completes payment through Stripe.
4. Stripe redirects the buyer to the payment success page.
5. The backend verifies the Checkout Session directly with Stripe.
6. Verified payment and associated order information are updated in MongoDB.

Payment verification is handled server-side without Stripe webhooks.

## Deployment

The frontend is intended for Vercel deployment.

Before deployment:

- Configure production environment variables.
- Set the correct backend API URL.
- Configure Better Auth production URL.
- Configure Google OAuth callback URLs.
- Verify production routes and authentication.
- Test Stripe Checkout redirects.

**Live Website:** [Add Live Website URL]

## Test Accounts

Add dedicated evaluator accounts before submission.

| Role | Email | Password |
|---|---|---|
| Admin | [Admin Email] | [Admin Password] |
| Buyer | [Buyer Email] | [Buyer Password] |
| Approved Seller | [Seller Email] | [Seller Password] |

Use dedicated test accounts, not personal accounts. Provide evaluator credentials securely according to the assignment submission instructions.

---

**Bechedaw** — Community Buy & Sell Marketplace.
