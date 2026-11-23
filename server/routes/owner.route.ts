import { Router } from "express";
import { ownerOnly, protect } from "../middlewares/auth.middleware.js";
import upload from "../config/multer.js";
import { createOwnerRestaurant, getOwnerBookings, getOwnerRestaurant, updateBookingStatus, updateOwnerRestaurant } from "../controllers/owner.controller.js";
import { getOwnerOverview } from "../controllers/payment.controller.js";

const ownerRouter = Router();

ownerRouter.use(protect);

ownerRouter.post("/restaurant", upload.single("image"), createOwnerRestaurant);

ownerRouter.use(ownerOnly);
ownerRouter.get("/restaurant", getOwnerRestaurant);
ownerRouter.get("/overview", getOwnerOverview);
ownerRouter.put("/restaurant", upload.single("image"), updateOwnerRestaurant);
ownerRouter.get("/bookings", getOwnerBookings);
ownerRouter.put("/bookings/:id/status", updateBookingStatus);

export default ownerRouter;
