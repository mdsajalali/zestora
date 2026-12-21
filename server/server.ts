import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import { uploadsDirectory } from "./config/imageStorage.js";
import authRouter from "./routes/auth.route.js";
import restaurantRouter from "./routes/restaurant.route.js";
import bookingRouter from "./routes/booking.route.js";
import ownerRouter from "./routes/owner.route.js";
import adminRouter from "./routes/admin.route.js";
import newsletterRouter from "./routes/newsletter.route.js";

const app = express();
const normalizeOrigin = (origin: string): string => origin.trim().replace(/\/+$/, "");
const productionOrigins =
  process.env.NODE_ENV === "production"
    ? [
        "https://zestora-web.vercel.app",
        "https://zestora-owner.vercel.app",
        "https://zestora-admin.vercel.app",
      ]
    : [];
const configuredOrigins = [
  ...(process.env.CLIENT_URL ?? "").split(","),
  process.env.OWNER_CLIENT_URL ?? "",
  process.env.ADMIN_CLIENT_URL ?? "",
  ...productionOrigins,
]
  .map(normalizeOrigin)
  .filter(Boolean);
const allowedOrigins = new Set(configuredOrigins);

if (process.env.NODE_ENV !== "production") {
  [
    "http://localhost:4200",
    "http://localhost:4201",
    "http://localhost:4202",
  ].forEach((origin) => allowedOrigins.add(origin));
}

if (allowedOrigins.size === 0) {
  throw new Error("Configure CLIENT_URL with at least one frontend origin.");
}

// Connect to MongoDB
await connectDB();

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || allowedOrigins.has(normalizeOrigin(origin)));
    },
    methods: ["GET", "POST", "DELETE", "PUT", "PATCH"],
    credentials: true,
  })
);

app.use(express.json());
app.use((req: Request, res: Response, next: NextFunction) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }

  const hasCookieToken = req.headers.cookie
    ?.split(";")
    .some((part) => part.trim().startsWith("accessToken="));
  if (!hasCookieToken) {
    next();
    return;
  }

  const origin = req.get("origin");
  if (origin && allowedOrigins.has(normalizeOrigin(origin))) {
    next();
    return;
  }

  res.status(403).json({ message: "Request origin is not allowed." });
});
app.use("/uploads", express.static(uploadsDirectory));

const port = process.env.PORT;

app.get("/api/v1", (req: Request, res: Response) => {
  res.send(`Zestora API is running on port ${port}`);
});

// api handlers
app.use("/api/auth", authRouter);
app.use("/api/restaurants", restaurantRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/admin", adminRouter);
app.use("/api/newsletter", newsletterRouter);

// global error handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Unhandled Error: ", err);
  res
    .status(500)
    .json({
      message: err.message || "Internal Server Error",
      stack: err.stack,
    });
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}/api/v1`);
});
