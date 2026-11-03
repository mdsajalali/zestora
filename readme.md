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
 