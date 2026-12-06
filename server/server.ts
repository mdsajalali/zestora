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

const app = express();
const clientOrigin = process.env.CLIENT_URL?.replace(/\/+$/, "");

if (!clientOrigin) {
  throw new Error("CLIENT_URL must be configured with the frontend origin.");
}

// Connect to MongoDB
await connectDB();

// Middleware
app.use(
  cors({
    origin: clientOrigin,
    methods: ["GET", "POST", "DELETE", "PUT", "PATCH"],
    credentials: true,
  })
);

app.use(express.json());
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
