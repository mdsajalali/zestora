# Zestora

**Find a restaurant, check free seats, and book your table online.**

Zestora is a full-stack restaurant discovery and table booking web app.
It has **3 separate portals** for **Diners**, **Restaurant Owners**, and **Admins**, all connected to one backend API.

> Note: Zestora is for **discovering restaurants and booking tables** (not food delivery).

![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088FF?logo=githubactions&logoColor=white)

---

## Live Links

| Portal | For | URL |
| --- | --- | --- |
| **Client** | Diners (Users) | https://zestora-web.vercel.app |
| **Owner** | Restaurant Owners | https://zestora-owner.vercel.app |
| **Admin** | Platform Admins | https://zestora-admin.vercel.app |
| **API** | Backend Server | https://zestora-api.vercel.app/api/v1 |

---

## Project Overview (For Recruiters)

- **What I built:** A complete full-stack platform with **4 deployed apps** (`client`, `owner`, `admin`, `server`).
- **My role:** Solo developer — built the frontend UI, backend API, database models, authentication, emails, Docker setup, and CI/CD pipeline.
- **What problem it solves:** Diners can see real-time free seats before booking, owners can manage daily tables without paper notes, and admins approve every venue so listings stay clean and trusted.
- **Quality & DevOps:** Includes automated backend tests, GitHub Actions CI/CD to Vercel, and 1-command Docker setup for local development.

---

## What Each Role Can Do

### 1. Diner (`client`)
- Search and filter restaurants by **cuisine, city, price range, and rating**.
- View restaurant details, photo gallery, chef, opening hours, and reviews.
- Check **live remaining seats** for each date and time slot (with a 30-minute booking cutoff and duplicate booking protection).
- Book a table and get an instant **confirmation email** with a booking code (`GR-XXXXXXXX`).
- View upcoming bookings, cancel if needed (sends a cancellation email), and see past visits in **Dining History**.
- Write **Verified Diner reviews** (1–5 stars) only after a booking is marked `Completed`.
- Update profile photo/phone, subscribe to the newsletter, and reset passwords using a 6-digit email code.

### 2. Restaurant Owner (`owner`)
- Register a restaurant and update its info, cover photo, gallery (up to 8 photos), seat count, and custom time slots.
- See quick daily numbers on top: **Today's Bookings**, **Confirmed**, **Completed**, and **Avg. Rating**.
- Filter reservations by date (`Today`, `Upcoming`, `Past`) and status (`Confirmed`, `Completed`, `Cancelled`), with guest phone, occasion, and special notes.
- Mark bookings **Completed** (emails the guest an invite to leave a verified review) or **Cancelled** (releases seats and notifies the guest).
- Read and filter guest reviews.

### 3. Admin (`admin`)
- **Approve, reject, suspend, or restore** restaurant listings.
- Create, edit, and delete any restaurant, assign owners, and mark venues as `Featured` or `Exclusive`.
- View platform totals (users, owners, venues, bookings) and search/filter all bookings across the site.
- Manage newsletter subscribers and send email campaigns with send history.

---

## How the System Connects

```mermaid
flowchart LR
    D["Diner"] --> C["Client App"]
    O["Owner"] --> OW["Owner App"]
    A["Admin"] --> AD["Admin App"]
    C --> API["Express 5 API"]
    OW --> API
    AD --> API
    API --> DB[("MongoDB")]
    API --> IMG["Cloudinary (Images)"]
    API --> MAIL["Gmail / Nodemailer (Emails)"]
```

---

## Tech Stack

| Part | Tools Used |
| --- | --- |
| **Frontend** | Angular 21 (standalone, signals), TypeScript, Tailwind CSS 4, Axios, RxJS, Lucide Icons, Keen Slider |
| **Backend** | Node.js 22, Express 5, TypeScript, `node:test` |
| **Database** | MongoDB + Mongoose |
| **Auth & Security** | JWT (HTTP-only cookies + Bearer), bcrypt, role guards, rate limiting, CORS |
| **Uploads & Email** | Multer + Cloudinary, Nodemailer (Gmail SMTP) |
| **Docker & Hosting** | Docker, Nginx, Docker Compose, GitHub Actions CI/CD, Vercel |

---

## Folder Structure

```text
zestora/
├── client/                  # Diner Angular app (+ Dockerfile, nginx.conf)
├── owner/                   # Owner Angular app (+ Dockerfile, nginx.conf)
├── admin/                   # Admin Angular app (+ Dockerfile, nginx.conf)
├── server/                  # Express + MongoDB API (+ Dockerfile)
│   ├── config/              # Database, Cloudinary, Email, Multer
│   ├── controllers/         # App logic for auth, restaurants, bookings, owner, admin, newsletter
│   ├── middlewares/         # Login & role checks
│   ├── models/              # Mongoose schemas
│   ├── routes/              # API routes
│   └── tests/               # Automated backend tests
├── docker-compose.yml       # Production Docker setup (Nginx + compiled API + MongoDB)
├── docker-compose.dev.yml   # Local dev Docker setup (live reload on save)
├── .env.example             # Sample environment file (copy to server/.env)
├── DOCKER_COMMANDS.txt      # Helpful Docker commands list
└── .github/workflows/       # GitHub Actions CI/CD file
```

---

## Security Notes

- **Two-layer role protection:** Checked in Angular route guards and enforced again in Express API middleware.
- **Cross-portal login:** Owners and admins signing in from the Client app receive a short-lived one-time code (60s, SHA-256 hashed) to open their separate portal securely.
- **Safe password reset:** 6-digit email OTP (expires in 10 minutes, max 5 tries, rate-limited).

---

## How to Run Locally

### Option 1: With Docker (Easiest — 1 Command)

1. Install and open [Docker Desktop](https://www.docker.com/products/docker-desktop/).
2. Clone the repo and create `server/.env`:

```bash
git clone https://github.com/mdsajalali/zestora.git
cd zestora
cp .env.example server/.env
```

3. Start all 5 services (MongoDB, API, Client, Owner, Admin):

**Development mode (auto-reloads when you edit code):**
```bash
docker compose -f docker-compose.dev.yml up
```

**Production build mode (Nginx + built API):**
```bash
docker compose up --build
```

Open in your browser:
- Client: http://localhost:4200
- Owner: http://localhost:4201
- Admin: http://localhost:4202
- API: http://localhost:5000/api/v1

> More commands (stop, restart, logs) are in `DOCKER_COMMANDS.txt`.

---

### Option 2: Without Docker (Manual)

**Needs:** Node.js 22+, MongoDB (local or Atlas), and optional Cloudinary + Gmail App Password.

```bash
git clone https://github.com/mdsajalali/zestora.git
cd zestora
cp .env.example server/.env
```

Update `server/.env`, then run each app in its own terminal:

| App | Command | Local URL |
| --- | --- | --- |
| **API** | `cd server && npm install && npm run dev` | http://localhost:5000 |
| **Client** | `cd client && npm install && npm start` | http://localhost:4200 |
| **Owner** | `cd owner && npm install && npm start` | http://localhost:4201 |
| **Admin** | `cd admin && npm install && npm start` | http://localhost:4202 |

Run backend tests:
```bash
cd server && npm test
```

---

## Main API Routes

| Route | What It Does |
| --- | --- |
| `/api/auth/*` | Sign up, login, logout, profile, OTP password reset, portal handoff |
| `/api/restaurants/*` | Search, filters, cuisines, details, live seat availability, verified reviews |
| `/api/bookings/*` | Create booking, view upcoming/history, cancel booking |
| `/api/owner/*` | Owner's restaurant, bookings + KPIs, status updates, reviews |
| `/api/admin/*` | Restaurant approvals, full CRUD, platform stats, bookings, newsletters |
| `/api/newsletter/*` | Newsletter sign-up |

---

## CI/CD & Deployment

```mermaid
flowchart LR
    P["Push or PR to master"] --> B["GitHub Actions: Build 4 Apps + Run API Tests"]
    B -->|"Push to master + all pass"| V["Auto-Deploy to Vercel"]
    B -->|"Pull Request"| S["Checks only"]
```

- Workflow file: `.github/workflows/ci-cd.yml`
- Each folder (`client`, `owner`, `admin`, `server`) deploys to its own Vercel project.
- GitHub Secrets used: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_CLIENT`, `VERCEL_PROJECT_ID_OWNER`, `VERCEL_PROJECT_ID_ADMIN`, `VERCEL_PROJECT_ID_SERVER`.

---

## Author

<a href="https://github.com/mdsajalali" target="_blank" rel="noopener noreferrer"><strong>Md Sajal Ali</strong></a> · <a href="https://sajalali.vercel.app/" target="_blank" rel="noopener noreferrer">Portfolio</a> · <a href="https://linkedin.com/in/mdsajalali" target="_blank" rel="noopener noreferrer">LinkedIn</a> · <a href="mailto:mdsajalali2020@gmail.com">Email</a>

If you like this project, feel free to give it a star on GitHub!
