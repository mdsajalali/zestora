import { Router } from "express"; 
import { protect } from "../middlewares/auth.middleware.js";
import { cancelBooking, createBooking, getBookingStatus, getMyBookings } from "../controllers/booking.controller.js";

const bookingRouter = Router();

bookingRouter.post("/", protect, createBooking);
bookingRouter.get("/my", protect, getMyBookings);
bookingRouter.get("/:id/status", protect, getBookingStatus);
bookingRouter.put("/:id/cancel", protect, cancelBooking);

export default bookingRouter;