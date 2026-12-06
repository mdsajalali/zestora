# Restaurant App

A MEAN stack (MongoDB, Express, Angular, Node.js) restaurant platform with separate apps for customers, restaurant owners, and admins.

## Project Structure

```
zestora/
├── server/   # Node + Express + MongoDB REST API
├── client/   # Angular app for customers
├── owner/    # Angular app for restaurant owners
└── admin/    # Angular app for administrators
```

## Tech Stack

- **MongoDB** with Mongoose
- **Express.js** and **Node.js**
- **Angular**
- **JWT** authentication with role-based access (`client`, `owner`, `admin`)

| App    | URL                     |
|--------|-------------------------|
| Server | http://localhost:5000   |
| Client | http://localhost:4200   |
| Owner  | http://localhost:4201   |
| Admin  | http://localhost:4202   |

## API Routes

| Route          | Access            |
|----------------|-------------------|
| `/api/auth/*`  | Public            |
| `/api/client/*`| Customers         |
| `/api/owner/*` | Restaurant owners |
| `/api/admin/*` | Admins            |

## Roles

- **Client:** browse restaurants, place orders, manage profile
- **Owner:** manage restaurant profile, menu, and incoming orders
- **Admin:** manage users, restaurants, and view reports

## Gmail password reset setup

1. Enable 2-Step Verification on the Gmail account used to send reset emails.
2. Create a Google App Password for the Zestora server. Do not use the normal Gmail password.
3. From the `server` directory, copy `.env.example` to `.env` and set `GMAIL_USER` and `GMAIL_APP_PASSWORD`. Keep the `.env` file private; it is ignored by Git.
4. Ensure `CLIENT_URL` is the browser origin (for local development, `http://localhost:4200`), then restart the server.

Password reset codes expire after 10 minutes and allow up to five verification attempts. After a successful code check, the reset authorization expires after 10 minutes and can be used once. Gmail SMTP is free for development and low-volume use, subject to Google's sending limits.
 