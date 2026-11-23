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
import paymentRouter from "./routes/payment.route.js";
import { stripeWebhook } from "./controllers/payment.controller.js";
import { expireFinishedBookings } from "./controllers/booking.controller.js";

const app = express();

// Connect to MongoDB
await connectDB();

// Middleware
app.use(cors());
app.post("/api/payments/webhook", express.raw({ type: "application/json" }), stripeWebhook);
app.use(express.json());
app.use("/uploads", express.static(uploadsDirectory));

const port = process.env.PORT || 5000;

app.get("/", (req: Request, res: Response) => {
  res.send("Server is Live!");
});

// api handlers
app.use("/api/auth", authRouter);
app.use("/api/restaurants", restaurantRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/admin", adminRouter);
app.use("/api/payments", paymentRouter);

await expireFinishedBookings();
setInterval(() => {
    void expireFinishedBookings();
}, 60 * 1000);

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
  console.log(`Server is running at http://localhost:${port}`);
});
