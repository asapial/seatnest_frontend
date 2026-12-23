# SeatNest Frontend

The Next.js 16 frontend for **SeatNest** — a hostel seat discovery and booking platform for students, hostel managers and platform admins.

It covers the full product surface: public landing and room search, email/Google/TOTP authentication, password reset, student bookings and payments, manager hostel/room/seat management and application review, admin users/hostels/payments consoles, and account profile/security settings.

---

## Tech stack

- **Next.js 16.5.3** (App Router, Turbopack, `cacheComponents`, `partialPrefetching`, `reactCompiler`)
- **React 19.3**
- **Tailwind CSS 4** with a custom pine / paper / marigold / brick design system
- **Zod 4** for client-side form validation
- **lucide-react** icons
- **@fontsource-variable** fonts: Bricolage Grotesque (display), Instrument Sans (body), JetBrains Mono (data)
- TypeScript, ESLint 10

No data-fetching or form library is used. Server state lives behind the small API layer in `src/lib/api/` and the `useApiData` hook; forms use local state + Zod.

---

## Getting started

Requirements: Node.js 20.9+ and a running SeatNest backend (defaults to `http://localhost:5000`).

```powershell
cd seatnest_frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

| Variable      | Default                 | Purpose                                                        |
| ------------- | ----------------------- | -------------------------------------------------------------- |
| `BACKEND_URL` | `http://localhost:5000` | Origin that `/api/*` requests are rewritten to (server-side). |

Create a `.env.local` if your backend runs elsewhere:

```env
BACKEND_URL=http://localhost:5000
```

All browser requests go to the frontend origin (`/api/...`). `next.config.ts` rewrites them to `${BACKEND_URL}/api/...`, so the backend's httpOnly auth cookies are stored on the frontend origin and are visible to `src/proxy.ts`.

### Scripts

| Command                | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Start the development server                  |
| `npm run build`        | Production build (prerenders static routes)   |
| `npm run start`        | Serve the production build                    |
| `npm run lint`         | ESLint (`eslint-config-next` + React Compiler)|
| `npx tsc --noEmit`     | Type-check without emitting                   |

---

## Route map

### Public

| Route                     | Description                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| `/`                       | Landing page: hero search → `/rooms?q=`, live numbers, featured rooms, areas, how it works, why SeatNest, for managers, FAQ + CTA. |
| `/rooms`                  | Searchable/filterable room directory. URL state: `q`, `gender`, `rent`, `ac=1`, `sort`, `page`.    |
| `/rooms/[id]`             | Room detail: photos, hostel info, facilities, seat grid, start date, months, total and apply flow. |
| `/auth/error`             | Readable OAuth/gateway failure page with retry and a login link.                                  |
| `/403`                    | Forbidden page (wrong role for a dashboard workspace).                                            |
| not-found                 | Custom 404 page.                                                                                  |
| `/dashboard` (signed in)  | Redirects to the signed-in user's role workspace.                                                 |

### Guest-only (signed-in visitors are sent to `/dashboard`)

| Route                 | Description                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------- |
| `/login`              | Email/password sign-in, Google sign-in, and one-click demo accounts (Student / Manager / Admin). Honors a validated `next` path. |
| `/register`           | Account creation → `/verify-email?email=`.                                                               |
| `/verify-email`       | Email verification + resend with a 60-second cooldown. Missing `email` → `/register`.                    |
| `/verify-totp`        | Second-factor challenge after login when the API returns `twoFactorRequired`.                            |
| `/forgot-password`    | Requests a reset OTP. Shows the same message whether or not the account exists.                          |
| `/verify-reset-otp`   | Verifies the OTP stored in the in-memory reset context. Reloading without context → `/forgot-password`. |
| `/reset-password`     | Sets a new password → `/login` with a success flash.                                                     |

Email addresses and OTP codes are never placed in URL query strings for the reset flow — they live in the `ResetPasswordProvider` React context only. The reset flow returns to `/forgot-password` if that context is lost on reload.

### Protected (`/dashboard/*`, guarded by `src/proxy.ts` + `AuthProvider` + `DashboardShell`)

| Route                                              | Role    | Description                                                                                       |
| -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `/dashboard/profile`                               | Any     | Edit name, photo URL, gender, phone. Never submits `role`. Gender is locked while a booking is active. |
| `/dashboard/security`                              | Any     | Change password and enable/disable TOTP 2FA.                                                       |
| `/dashboard/student`                               | Student | Overview stats (`GET /api/stats`), next steps, active booking hints.                                |
| `/dashboard/student/bookings`                      | Student | Paginated bookings with status filters; pay/edit/cancel/delete actions depending on booking state. |
| `/dashboard/student/bookings/[id]`                 | Student | Booking detail with timeline, seat/room info, manager note, edit/cancel/delete/pay actions.        |
| `/dashboard/student/bookings/[id]/pay`             | Student | Payment summary + hold countdown and `POST /api/payments/initiate`.                                 |
| `/dashboard/student/payments`                      | Student | Payment history with status filter and pagination.                                                  |
| `/dashboard/student/payments/success\|fail\|cancel`| Student | Payment result pages driven by the real booking status; retry stays available while the hold lasts. |
| `/dashboard/manager`                               | Manager | Occupancy chart, pending approvals, revenue summary.                                                |
| `/dashboard/manager/hostels`                       | Manager | Hostels list with pagination, create/edit entry points.                                             |
| `/dashboard/manager/hostels/new`                   | Manager | Create a hostel.                                                                                    |
| `/dashboard/manager/hostels/[id]/edit`             | Manager | Edit hostel details plus inline management of its rooms and seats (create, edit, delete).           |
| `/dashboard/manager/applications`                  | Manager | Pending / Approved / History tabs, approve or reject with a validated note, mark a booking complete. |
| `/dashboard/admin`                                 | Admin   | Users by role, bookings by status, revenue by month charts.                                          |
| `/dashboard/admin/users`                           | Admin   | Debounced search + role/status filters; change role, block/unblock (never on your own account).     |
| `/dashboard/admin/hostels`                         | Admin   | Paginated hostels with activate/deactivate confirmation.                                             |
| `/dashboard/admin/payments`                        | Admin   | Payments with status filter; mark manual refunds as done.                                             |

### Route protection

- `src/proxy.ts` matches `/dashboard/:path*`. With no session cookie it redirects to `/login?next=<path+query>`.
- It only checks for the **presence** of a session cookie (`refreshToken`, `accessToken`, or Better Auth session cookies). An expired 15-minute access token does **not** sign the user out while the refresh/session cookie remains.
- `src/lib/api/core.ts` refreshes the access token once via `POST /api/v1/auth/refresh-token` on a 401, retries the original request, and only emits a session-expired event when refresh fails. The provider then clears client state and navigates to `/login?next=<current path>`.
- `next` is validated by `src/lib/next-path.ts` to be a same-origin path starting with a single `/` (rejecting `//host`, absolute URLs, backslash tricks, etc.).
- The dashboard layout calls `GET /api/v1/auth/me`; a signed-in user whose role does not match the workspace is sent to `/403`. Signed-in users opening a guest-only page are sent to `/dashboard`.
- Sign-in, TOTP verification, demo login and logout use a hard navigation (`window.location.assign`) to reset all client state and avoid guard/provider races with the newly set cookies.

---

## API integration

Every API module lives in `src/lib/api/`. The client expects the standard backend envelope:

```json
{ "success": true, "message": "OK", "data": {}, "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 1 } }
```

Normalizers in each module are tolerant of common backend variations (`_id`/`id`, nested entities under `booking`/`room`/`hostel`/…, string or number prices, alternate list keys). All requests send `credentials: "include"`.

### Auth (`/api/v1/auth`)

`register`, `login`, `demo-login`, `verify-login-totp`, `verify-email`, `resend-verification-email`, `forgetPassword`, `verifyResetOtp`, `resetPassword`, `me`, `updateProfile`, `changePassword`, `logout`, `refresh-token`, `enable-totp`, `confirm-totp`, `disable-totp`. Google sign-in is a full browser navigation to `GET /login/google?next=<safe path>`.

### Public, student, manager, admin

| Area    | Endpoints used                                                                                                   |
| ------- | ---------------------------------------------------------------------------------------------------------------- |
| Public  | `GET /api/public/summary`, `GET /api/rooms`, `GET /api/rooms/:id`                                                 |
| Student | `GET /api/stats`, `GET/POST /api/bookings`, `GET/PATCH/DELETE /api/bookings/:id`, `POST /api/bookings/:id/cancel`, `POST /api/payments/initiate`, `GET /api/payments` |
| Manager | `GET /api/stats`, `GET/POST /api/manager/hostels`, `GET/PATCH/DELETE /api/hostels/:id`, `POST/PATCH/DELETE /api/rooms[/:id]`, `GET/POST /api/seats`, `PATCH/DELETE /api/seats/:id`, `GET /api/manager/bookings`, `PATCH /api/manager/bookings/:id/status` |
| Admin   | `GET /api/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `GET /api/admin/hostels`, `PATCH /api/admin/hostels/:id`, `GET /api/admin/payments`, `PATCH /api/admin/payments/:id/refund` |

> The manager and admin endpoints are implemented against the contracts above using tolerant normalizers; if the backend names/shapes differ, adjust the corresponding module in `src/lib/api/`.

### Backend gaps and graceful degradation

The backend in `seatnest_backend/` is currently a partial scaffold (auth + demo modules only). Most product endpoints listed above — including the TOTP management endpoints (`enable-totp`, `confirm-totp`, `disable-totp`) — are missing or incomplete.

The frontend is built to **fail gracefully** rather than crash:

- Every data view has a loading skeleton, an empty state with a next action, and an error state with **Retry**.
- Failed mutations show inline `Alert`s and/or toasts with the server message when one is available, and fall back to a readable generic message.
- Missing endpoints surface as those error states instead of unhandled rejections.

### Demo accounts

The login page exposes Student / Manager / Admin demo buttons backed by `POST /api/v1/auth/demo-login { role }`. The **demo admin is read-only**: profile/security forms and admin mutation buttons are disabled, and the shell plus each admin console display a read-only notice.

---

## UX and engineering conventions

- **Design system**: warm paper surfaces, deep pine ink, marigold highlights, brick danger. Design tokens live in `src/app/globals.css`; shared primitives in `src/components/ui/`.
- **Every public section** (navbar, footer, all 8 landing sections) centers content with `mx-auto w-full max-w-5xl px-4`; only backgrounds span full width.
- **Forms**: Zod validation on the client with errors shown under fields, submit disabled while sending, API field errors mapped back to inputs via `applyFormError`. Destructive actions (delete/cancel/block/deactivate/reject/refund) always go through `ConfirmDialog`.
- **Responsive from 360px**: dashboard sidebar becomes a drawer, tables become stacked cards below `md`, charts and grids collapse cleanly.
- **URL-driven listings**: `/rooms` debounces search by 400 ms, keeps filters/sort/page in the URL, and resets to page 1 whenever a filter changes. Bookings/payments use `status` + `page` query params.
- **State hook**: `useApiData(key, loader)` in `src/lib/hooks.ts` — a key change shows the skeleton and drops stale data; refetches keep existing data on screen; stale responses are ignored; `key = null` pauses loading. Pages render skeleton when `loading && !data`, error state when `error && !data`.
- **Hold countdown**: payment views use the server's `holdExpiresAt` and update the total for the chosen start date + months before submitting.
- **Rendering constraints**: client components that read `useSearchParams`/`usePathname` or dynamic `params` are wrapped in `<Suspense>` to satisfy Next 16 Cache Components / Partial Prefetching. The footer year is a static constant for the same reason.

---

## Project structure

```
seatnest_frontend/
├─ next.config.ts            # /api rewrite, cacheComponents, partialPrefetching, reactCompiler
├─ src/
│  ├─ proxy.ts               # session-cookie check for /dashboard/:path*
│  ├─ app/
│  │  ├─ (public)/           # /, /rooms, /rooms/[id], /403, /auth/error
│  │  ├─ (auth)/             # login, register, verify-*, forgot/reset password
│  │  ├─ dashboard/          # profile, security, student/*, manager/*, admin/*
│  │  ├─ layout.tsx          # fonts, metadata, providers
│  │  ├─ error.tsx           # route error boundary
│  │  └─ not-found.tsx
│  ├─ components/
│  │  ├─ ui/                 # buttons, fields, dialogs, alerts, charts, states, pagination…
│  │  ├─ site/               # navbar, footer, logo
│  │  ├─ landing/            # landing-page sections
│  │  ├─ rooms/              # room-card, rooms-explorer, room-detail
│  │  ├─ auth/               # AuthShell, auth forms, error mapping
│  │  ├─ account/            # profile-view, security-view
│  │  ├─ student/            # overview, bookings, booking detail, pay, payments, result
│  │  ├─ manager/            # overview, hostels, hostel-form + rooms/seats manager, applications
│  │  ├─ admin/              # overview, users, hostels, payments
│  │  ├─ dashboard/          # shell, page parts, booking/status badges
│  │  └─ providers.tsx       # Toast, Auth, ResetPassword contexts
│  └─ lib/
│     ├─ api/                # core fetch/refresh + auth, public, bookings, payments, hostels, stats, admin
│     ├─ types.ts, utils.ts, normalize.ts, validation.ts, status.ts
│     ├─ hooks.ts, identity.ts, next-path.ts, flash.ts
│     └─ …
```

---

## Verification

```powershell
npx tsc --noEmit
npm run lint
npm run build
```

All three pass cleanly. In this environment the backend has no product endpoints yet, so live data views show their built-in error states; once the backend implements the endpoints above, the views populate without frontend changes.
