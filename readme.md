# 🍽️ Zestora

**Find a restaurant. Pick a time. Reserve your table.**

Zestora is a full-stack **restaurant discovery and table reservation platform**.
Diners can browse restaurants and book a table. Restaurant owners manage their
listings and reservations. Admins review and approve restaurants before they go live.

> Zestora is about **finding restaurants and booking tables**. It does **not** do food delivery or online ordering.

![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088FF?logo=githubactions&logoColor=white)

---

## 🔗 Live Demo

| App        | Who it's for            | Link                                  |
| ---------- | ----------------------- | ------------------------------------- |
| **Client** | Diners (customers)      | https://zestora-web.vercel.app        |
| **Owner**  | Restaurant owners       | https://zestora-owner.vercel.app      |
| **Admin**  | Platform administrators | https://zestora-admin.vercel.app      |
| **API**    | Backend REST API        | https://zestora-api.vercel.app/api/v1 |

---

## 📌 At a Glance (for recruiters)

- **What it is:** A real-world style booking platform with **3 user roles** and **4 deployed apps**.
- **My role:** Designed and built the whole project, frontend to backend to deployment.
- **Frontend:** 3 separate Angular 21 apps (standalone components, signals, lazy-loaded routes, Tailwind CSS).
- **Backend:** REST API with Node.js, Express 5, TypeScript and MongoDB.
- **Security:** JWT auth with HTTP-only cookies, role-based access, rate limiting, hashed one-time codes for password reset.
- **Cloud services:** Cloudinary for image uploads, Gmail SMTP for emails.
- **DevOps:** GitHub Actions builds all 4 apps and deploys to Vercel automatically.

---

## 🧩 The Problem It Solves

Picking a restaurant usually means checking several websites for location, menu style,
price, reviews and free tables. Zestora puts all of this in **one place**:

- **Diners** search, compare, and book in a few clicks.
- **Restaurants** get one listing with photos, cuisine, price range and time slots.
- **Admins** keep quality high by approving restaurants before they are published.

---

## ✨ Features

### 👤 Diner (Client app)

- Browse restaurants and filter by **cuisine, location, price range and rating**
- Sort by rating, price or availability
- View restaurant details, photo gallery, chef, opening hours and reviews
- See **live seat availability** for each time slot
- **Book a table**, then view or cancel bookings
- Write and edit reviews (1–5 stars)
- Edit profile and upload a profile photo
- Sign up, sign in, and **reset your password with an email code**

### 🧑‍🍳 Restaurant Owner (Owner app)

- Register a restaurant (sent to the admin for approval)
- Edit details, cover photo, gallery (up to 8 images), time slots and seat count
- View incoming reservations and mark them **completed** or **cancelled**
- Read guest reviews

### 🛡️ Admin (Admin app)

- **Approve or reject** new restaurant applications
- Create, edit and delete any restaurant, and assign owners
- View platform stats: users, owners, restaurants, bookings, latest reservations
- See how many restaurants each cuisine has

---

## 🔄 How It Works

```mermaid
flowchart LR
    D["Diner"] -->|"search and book"| C["Client App"]
    O["Owner"] -->|"manage listing"| OW["Owner App"]
    A["Admin"] -->|"approve and manage"| AD["Admin App"]
    C --> API["Express REST API"]
    OW --> API
    AD --> API
    API --> DB[("MongoDB")]
    API --> IMG["Cloudinary (images)"]
    API --> MAIL["Gmail (reset codes)"]
```

1. A **diner** signs up, searches restaurants and books an available time slot.
2. An **owner** submits a restaurant. It stays **pending** until approved.
3. An **admin** approves it, and the restaurant becomes visible and bookable.
4. The owner sees new bookings and guest reviews in their dashboard.

---

## 🛠️ Tech Stack

| Layer               | Technology                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| **Frontend**        | Angular 21 (standalone components, signals), TypeScript, Tailwind CSS 4, Axios, Lucide icons, Keen Slider |
| **Backend**         | Node.js, Express 5, TypeScript (run with `tsx`)                                                           |
| **Database**        | MongoDB with Mongoose                                                                                     |
| **Auth & Security** | JWT, HTTP-only cookies, bcrypt, role-based middleware, express-rate-limit, CORS allowlist                 |
| **File Uploads**    | Multer (in-memory) + Cloudinary                                                                           |
| **Email**           | Nodemailer + Gmail App Password                                                                           |
| **CI/CD & Hosting** | GitHub Actions + Vercel (4 projects)                                                                      |

---

## 🏗️ Project Structure

```text
zestora/
├── client/    # Angular app for diners: discover, book, review
├── owner/     # Angular app for restaurant owners
├── admin/     # Angular app for administrators
├── server/    # Express + MongoDB REST API
│   ├── config/        # DB, Cloudinary, email, file upload setup
│   ├── controllers/   # Business logic (auth, restaurants, bookings, owner, admin)
│   ├── middlewares/   # Auth and role checks
│   ├── models/        # Mongoose schemas (User, Restaurant, Booking, Review, PortalHandoff)
│   └── routes/        # API route definitions
└── .github/workflows/ # CI/CD pipeline
```

---

## 🔐 Roles & Access

| Role    | App    | Can do                                                    |
| ------- | ------ | --------------------------------------------------------- |
| `user`  | Client | Discover restaurants, book tables, review, manage profile |
| `owner` | Owner  | Manage own restaurant, bookings and reviews               |
| `admin` | Admin  | Approve restaurants, manage everything, view stats        |

Access is checked in **two places**: route guards in each Angular app and role
middleware on the API. The API check is the one that actually protects the data.

<details>
<summary><b>💡 Technical highlight: signing in across separate apps</b></summary>

<br/>

The three apps run on **different domains**, so they cannot share browser storage.
When an owner or admin signs in on the client app:

1. The client asks the API for a **one-time handoff code**. It is valid for 60 seconds, and the database stores only a hash of it.
2. The user is redirected to the owner or admin app with the code in the **URL fragment** (`#...`), which is never sent to a server.
3. The destination app exchanges the code with the API for its own session, then removes the code from the URL.

The exchange is safe to retry: a page reload during sign-in gets the same session
instead of an error. Locally, all apps run on `localhost`, so the session cookie works across ports and no code is needed.

</details>

<details>
<summary><b>💡 Technical highlight: password reset</b></summary>

<br/>

- The user receives a **6-digit code** by email. It expires in 10 minutes.
- Only an HMAC hash of the code is stored, and wrong attempts are limited to 5.
- A valid code is exchanged for a **single-use reset token**.
- Responses never reveal whether an email is registered.
- The reset endpoints are rate-limited.
</details>

---

## 🚀 Run Locally

### Option A: Run everything with Docker (1 command)

Make sure [Docker Desktop](https://www.docker.com/products/docker-desktop/) is installed, then choose a mode:

**1. Development mode (with live hot-reload when editing code):**

```bash
docker compose -f docker-compose.dev.yml up
```

**2. Production build mode (Nginx + compiled API):**

```bash
docker compose up --build
```

Both modes start MongoDB, the Express API, and all 3 Angular portals automatically:

| Service | URL |
| ------- | --- |
| **Client** | http://localhost:4200 |
| **Owner** | http://localhost:4201 |
| **Admin** | http://localhost:4202 |
| **API** | http://localhost:5000/api/v1 |
| **MongoDB** | `localhost:27017` |

> To stop containers: `docker compose -f docker-compose.dev.yml down` (dev) or `docker compose down` (prod). Before running, copy `.env.example` to `server/.env` (`cp .env.example server/.env`) and set your MongoDB / email / Cloudinary values.

### Option B: Run manually without Docker

### Prerequisites

- **Node.js 22+** and npm
- A **MongoDB** database (local or MongoDB Atlas)
- A **Cloudinary** account (for image uploads)
- A **Gmail App Password** (only needed for password reset emails)

### 1. Clone the repository

```bash
git clone https://github.com/mdsajalali/zestora.git
cd zestora
```

### 2. Configure the API

Copy `.env.example` to `server/.env` and fill in your values:

```bash
cp .env.example server/.env
```

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_secret

CLIENT_URL=http://localhost:4200
OWNER_CLIENT_URL=http://localhost:4201
ADMIN_CLIENT_URL=http://localhost:4202

CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>

GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=your_gmail_app_password
```

> ⚠️ Never commit `.env` files or real credentials.

### 3. Install and start each app (one terminal each)

| App    | Commands                                  | URL                   |
| ------ | ----------------------------------------- | --------------------- |
| API    | `cd server && npm install && npm run dev` | http://localhost:5000 |
| Client | `cd client && npm install && npm start`   | http://localhost:4200 |
| Owner  | `cd owner && npm install && npm start`    | http://localhost:4201 |
| Admin  | `cd admin && npm install && npm start`    | http://localhost:4202 |

The frontends use `http://localhost:5000/api` in development.

---

## 📡 API Overview

| Route                | Purpose                                                             |
| -------------------- | ------------------------------------------------------------------- |
| `/api/auth/*`        | Register, login, logout, profile, password reset, portal handoff    |
| `/api/restaurants/*` | Search, filters, featured, cuisines, details, availability, reviews |
| `/api/bookings/*`    | Create, list and cancel your bookings                               |
| `/api/owner/*`       | Owner's restaurant, bookings and reviews                            |
| `/api/admin/*`       | Approvals, restaurant management, owners, stats                     |

---

## ⚙️ CI/CD & Deployment

```mermaid
flowchart LR
    P["Push or Pull Request to master"] --> B["GitHub Actions: build all 4 apps"]
    B -->|"all builds pass + push to master"| V["Deploy to Vercel (client, owner, admin, API)"]
    B -->|"pull request"| S["Build check only"]
```

- The workflow lives in `.github/workflows/ci-cd.yml`.
- Each app is a **separate Vercel project**, with its folder (`client`, `owner`, `admin` or `server`) as the root directory.
- Required GitHub secrets:
  - `VERCEL_TOKEN`
  - `VERCEL_ORG_ID`
  - `VERCEL_PROJECT_ID_CLIENT`
  - `VERCEL_PROJECT_ID_OWNER`
  - `VERCEL_PROJECT_ID_ADMIN`
  - `VERCEL_PROJECT_ID_SERVER`
- The API's environment variables (database, JWT, Cloudinary, email) are set in Vercel, not GitHub.
- For production, set `CLIENT_URL`, `OWNER_CLIENT_URL` and `ADMIN_CLIENT_URL` to the live URLs above. Leave `AUTH_COOKIE_DOMAIN` unset on default `vercel.app` domains.

---

## 👨‍💻 Author

<a href="https://github.com/mdsajalali" target="_blank" rel="noopener noreferrer"><strong>Md Sajal Ali</strong></a> · <a href="https://sajalali.vercel.app/" target="_blank" rel="noopener noreferrer">Portfolio</a> · <a href="https://linkedin.com/in/mdsajalali" target="_blank" rel="noopener noreferrer">LinkedIn</a> · <a href="mailto:mdsajalali2020@gmail.com">Email</a>

If you like this project, please ⭐ the repository!
