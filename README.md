# EcoCycle

A smart waste collection and recycling platform: customers book a doorstep pickup, an admin approves it and assigns an operator, the operator records the real weight, and the customer pays online before the waste is recycled. Three roles (Admin, Operator, Customer), Stripe payments and a Gemini recycling assistant.

1. Live frontend URL
https://frontend-fawn-zeta-97.vercel.app

2. Live backend URL
https://ecocycle-yepz.onrender.com

3. GitHub repository URL
https://github.com/Mahbubenvit/ecocycle

4. Admin demo credentials
Email: admin@ecocycle.test
Password: Admin@12345

5. Operator demo credentials
Email: operator@ecocycle.test
Password: Operator@12345

6. Customer demo credentials
Email: customer@ecocycle.test
Password: Customer@12345

Notes:
- Login page: https://frontend-fawn-zeta-97.vercel.app/login (demo buttons fill the logins)
-Stripe test card: 4242 4242 4242 4242, expiry 12/30, CVC 123 (any future date and any 3-digit CVC also work)
- The backend runs on a free plan, so the first request may take about a minute.
> The API runs on a free plan and sleeps when idle, so the first request can take about a minute.

## Demo accounts

Open the [login page](https://frontend-fawn-zeta-97.vercel.app/login), click a role under **Try a demo account**, then press **Login**.

| Role | Email | Password | What you can do |
|---|---|---|---|
| **Admin** | `admin@ecocycle.test` | `Admin@12345` | Manage categories, areas and operators; approve and assign requests; view statistics |
| **Operator** | `operator@ecocycle.test` | `Operator@12345` | Schedule pickups, record collected weight, confirm fees, record recycling |
| **Customer** | `customer@ecocycle.test` | `Customer@12345` | Request pickups, track status, pay online, view history |

**Test payment (Stripe test mode):** card `4242 4242 4242 4242`, any future expiry date, any 3-digit CVC.

**Stack:** Next.js (App Router) + Better Auth + Express + MongoDB (Mongoose) + Stripe + Cloudinary + Gemini.

```
ecocycle/
├─ frontend/   Next.js 15, Tailwind 4 + DaisyUI, Framer Motion, Recharts, Better Auth (JWT plugin)
└─ backend/    Express 5, Mongoose, Stripe, Cloudinary, Gemini, jose (JWKS verification)
```

## How authentication works
1. **Better Auth** (in the Next.js app, MongoDB adapter) handles register / login / Google / sessions.
2. Its **JWT plugin** publishes a JWKS at `/api/auth/jwks` and issues short-lived (15 min) tokens containing `id, email, name, role`.
3. The browser sends `Authorization: Bearer <token>` to Express (`lib/api.js`).
4. Express (`middleware/auth.js`) verifies signature + issuer + audience against the JWKS, then **re-loads the user from MongoDB** so role and `isActive` can never be stale or spoofed. `requireRole()` guards every private route; all queries are additionally scoped by owner (`customer` / `operator` id).
5. `role` is a Better Auth additional field with `input:false`, so it cannot be supplied on sign-up or profile update. Public sign-up always creates a **customer**. Admin comes from the seed script; Operators can only be created by an Admin (`POST /api/admin/operators`).


## Run locally
Prerequisites: Node 20+, a MongoDB (local or Atlas).

```bash
# 1. backend
cd backend && cp .env.example .env      # fill MONGODB_URI, BETTER_AUTH_SECRET, Stripe, Cloudinary, Gemini
npm install
npm run seed            # categories, areas, recycling centers + Admin / Operator / Customer accounts
npm run seed:demo       # (optional) 12 demo requests + payments so the charts are populated
npm run dev             # http://localhost:5000

# 2. frontend (new terminal)
cd frontend && cp .env.example .env.local   # same MONGODB_URI + BETTER_AUTH_SECRET as the backend
npm install
npm run dev             # http://localhost:3000
```
`BETTER_AUTH_SECRET` and `MONGODB_URI` (including the database name) **must be identical** in both apps.

### Demo credentials (created by `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@ecocycle.test | Admin@12345 |
| Operator | operator@ecocycle.test | Operator@12345 |
| Customer | customer@ecocycle.test | Customer@12345 |

Override them with `ADMIN_EMAIL / ADMIN_PASSWORD / …` in `backend/.env` before seeding. **Change them for any public deployment.**

### Stripe
* Use test keys. Cards: `4242 4242 4242 4242` (success), `4000 0000 0000 9995` (declined).
* Webhook (recommended, in addition to the verify-on-return flow):
  `stripe listen --forward-to localhost:5000/api/payments/webhook` → put the `whsec_…` in `STRIPE_WEBHOOK_SECRET`.
* Currency defaults to USD (`PAYMENT_CURRENCY`).

### Google login
Create an OAuth client, redirect URI `http://localhost:3000/api/auth/callback/google`, set `GOOGLE_CLIENT_ID/SECRET` and `NEXT_PUBLIC_GOOGLE_ENABLED=true` in `frontend/.env.local`.

### Cloudinary / Gemini
Without Cloudinary keys uploads fall back to local disk (development only; blocked when `NODE_ENV=production`). Without `GEMINI_API_KEY` the chatbot returns a friendly "not configured" message.

## Deployment
* **Frontend → Vercel**: root `frontend`, env: `BETTER_AUTH_URL` (your Vercel URL), `BETTER_AUTH_SECRET`, `MONGODB_URI`, `NEXT_PUBLIC_API_URL`, `API_URL`, Google vars.
* **Backend → Render / Railway**: root `backend`, build `npm install`, start `npm start`, env from `.env.example` with `NODE_ENV=production`, `FRONTEND_URL`/`BETTER_AUTH_URL` = the Vercel URL, `PUBLIC_API_URL` = the backend URL. Add the Stripe webhook endpoint `https://<backend>/api/payments/webhook`.
* **MongoDB Atlas**: allow the backend + Vercel IPs, run `npm run seed` once against the production URI.

## Workflow & rules implemented
`REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED` (+ `REJECTED`, `CANCELLED`); payment status is a separate field (`UNPAID / PENDING / PAID / FAILED`).
* Fee = Σ(actual weight × **saved** price per kg), computed only on the server (`computeFee`).
* Payments become `PAID` only inside `settleSession()` after Stripe is queried server-side (amount, currency, metadata, request fee must match). Atomic `findOneAndUpdate` + two partial unique indexes (`one_paid_per_request`, `unique_txn`) prevent duplicate/double processing; a duplicate charge is auto-refunded. Failed/cancelled payments can be retried.
* Recycling: `recyclable + non-recyclable = collected weight` (±0.001 kg) is validated per category; request can be completed only when all categories are `PROCESSED`.
* Categories / areas / operators with history are **deactivated, not deleted**; requests keep their saved category name and price.
* Challenge 3 aggregations (`backend/src/lib/stats.js`): weight by category, recyclable vs non-recyclable, monthly requests / revenue / weight, area-wise, recycling-center performance, status distribution.

## Project map
Backend routes: `routes/public.js`, `common.js` (profile, notifications, upload), `customer.js`, `operator.js`, `admin.js`, `ai.js`; payments logic in `lib/payments.js`.
Frontend: `app/(public)` site, `app/(auth)` login/register, `app/dashboard|operator|admin` role areas (guarded in each `layout.js` + `middleware.js`), `components/` UI kit.
