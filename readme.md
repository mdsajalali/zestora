# Zestora

Zestora is a restaurant discovery and reservation website. It helps diners
find a place to eat, understand what each restaurant offers, and reserve an
available time. Restaurant owners manage their listings and reservations, while
administrators review partner applications and oversee the platform.

Zestora focuses on restaurant discovery and reservations. It is not a food
delivery or online food-ordering service.

## The problem Zestora solves

Choosing a restaurant and arranging a visit can mean searching across different
sources for location, cuisine, price range, reviews, and availability. Zestora
brings that information and the reservation flow together:

- Diners can browse and filter restaurant listings, review details and ratings,
  and check available reservation slots.
- Restaurants can present their details, photos, cuisine, price range, and
  availability in one listing.
- Owners can manage their restaurant information and view bookings and reviews.
- Administrators can review restaurant applications and manage published
  listings.

## How it works

1. A diner creates an account or signs in, then browses restaurants by details
   such as cuisine, location, and price range.
2. The diner opens a restaurant listing, checks its information and available
   times, and makes a table reservation.
3. The diner can return to the customer portal to manage their bookings and
   profile.
4. A restaurant owner registers or updates a restaurant listing and manages its
   details and availability. New or changed listings may require administrator
   approval before they are published.
5. Administrators review restaurant applications, approve or reject listings,
   manage restaurants, and view platform statistics.

## User portals

| Role | Portal | Main capabilities |
|---|---|---|
| Diner (`user`) | Client | Discover restaurants, view details and ratings, reserve tables, manage bookings and profile |
| Restaurant owner (`owner`) | Owner | Manage restaurant listing, images and availability; review bookings and guest feedback |
| Administrator (`admin`) | Admin | Review partner applications, manage restaurants and cuisines, view analytics |

Access to owner and admin features is role-protected in both the Angular
applications and the API. Owner applications may require administrator approval
before the restaurant can accept bookings.

## Project structure

```text
zestora/
├── client/   # Angular customer discovery and reservation portal
├── owner/    # Angular restaurant-owner portal
├── admin/    # Angular administrator portal
└── server/   # Express REST API and MongoDB models
```

The three portals are separate Angular applications. Moving between their
different origins performs a browser navigation; within each portal, Angular
routes handle navigation between sections.

## Technology

- **Frontend:** Angular
- **Backend:** Node.js and Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT-based authentication, HTTP-only cookies, and
  server-side role checks

## Run locally

Install dependencies in each app directory, then run each application in its
own terminal:

| App | Commands | Local URL |
|---|---|---|
| API | `cd server`, `npm install`, `npm run dev` | `http://localhost:5000` |
| Client | `cd client`, `npm install`, `npm start` | `http://localhost:4200` |
| Owner | `cd owner`, `npm install`, `npm start` | `http://localhost:4201` |
| Admin | `cd admin`, `npm install`, `npm start` | `http://localhost:4202` |

Configure the server's private `server/.env` with its database, JWT, and any
other required service settings. Do not commit credentials or `.env` files.
The development frontend environments point to
`http://localhost:5000/api`; the API allows the three localhost portal origins.

Password reset email requires `GMAIL_USER` and `GMAIL_APP_PASSWORD` in the
server environment. Use a Gmail App Password rather than the account password.
Reset codes expire after 10 minutes.

## Production deployment

The production portal and API URLs are:

| App | URL |
|---|---|
| Client | `https://zestora-web.vercel.app` |
| Owner | `https://zestora-owner.vercel.app` |
| Admin | `https://zestora-admin.vercel.app` |
| API | `https://zestora-api.vercel.app` |

The production Angular environments use the API at
`https://zestora-api.vercel.app/api`. The server's CORS allowlist includes the
three portal origins. Set these environment variables in the API deployment to
keep its origin configuration explicit:

```env
CLIENT_URL=https://zestora-web.vercel.app
OWNER_CLIENT_URL=https://zestora-owner.vercel.app
ADMIN_CLIENT_URL=https://zestora-admin.vercel.app
```

Leave `AUTH_COOKIE_DOMAIN` unset when using the default `vercel.app` hostnames.
The portals have separate browser storage. In production, the client therefore
creates a short-lived handoff code for owner/admin redirects; the destination
exchanges it with the API and stores its own access token. The code travels in
the URL fragment, not in the HTTP request. Exchanges are idempotent until the
code expires, so a reload or overlapping navigation during sign-in can safely
retry and receive the same token. The destination removes the code from the URL
and local storage after exchange; later route changes use the stored access
token. Locally, all portals use `localhost`, so the API session cookie works
across their different ports and the role-based redirect does not need a
handoff code.

Each frontend directory has its own `vercel.json`. Configure each Vercel
frontend project to use its matching directory as the project root.

## CI/CD with GitHub Actions and Vercel

The workflow in `.github/workflows/ci-cd.yml` runs for pull requests targeting
`master` and for pushes to any branch. It installs dependencies from each
directory's lockfile and runs `npm run build` for all four applications. A push
to `master` deploys all four Vercel projects only after every build passes.
Pull requests run build checks only; they do not deploy. Unit tests are not
currently part of this workflow.

To enable deployment:

1. In Vercel, keep four separate projects and set each project's root directory
   to its matching repository folder: `client`, `owner`, `admin`, or `server`.
   The frontend projects use their folder's `vercel.json`; the API project uses
   `server/vercel.json`. The deployment workflow links each project from the
   repository root so Vercel resolves that configured subdirectory only once.
2. In GitHub, open **Settings → Secrets and variables → Actions → New repository
   secret** and add:
   - `VERCEL_TOKEN`: a Vercel access token.
   - `VERCEL_ORG_ID`: the Vercel team/account ID for these projects.
   - `VERCEL_PROJECT_ID_CLIENT`, `VERCEL_PROJECT_ID_OWNER`,
     `VERCEL_PROJECT_ID_ADMIN`, and `VERCEL_PROJECT_ID_SERVER`: the matching
     project IDs. Find these in each Vercel project's **Settings → General**,
     or in `.vercel/project.json` after running `vercel link` in that project
     directory. Do not commit `.vercel` credentials or tokens.
3. Ensure the Vercel projects' production branch is `master`. Because Vercel's
   Git integration may also deploy commits automatically, disable its automatic
   Git deployments for these projects if GitHub Actions should be the sole
   production deploy path.

Vercel still needs its own environment variables configured for the API
project (for example database, authentication, and email settings). The
workflow only triggers deployments; it does not transfer `.env` files or
secrets from GitHub to Vercel.

## API route groups

| Route prefix | Purpose |
|---|---|
| `/api/auth/*` | Registration, sign-in, account profile, and password recovery |
| `/api/restaurants/*` | Restaurant discovery, details, and cuisine summaries |
| `/api/bookings/*` | Diner reservations and booking management |
| `/api/owner/*` | Owner restaurant, booking, and review features |
| `/api/admin/*` | Restaurant administration, approvals, and platform statistics |
