import { Router } from "express";
import { ownerOnly, protect } from "../middlewares/auth.middleware.js";
import upload from "../config/multer.js";
import { createOwnerRestaurant, getOwnerBookings, getOwnerRestaurant, getOwnerReviews, updateBookingStatus, updateOwnerRestaurant } from "../controllers/owner.controller.js";

const ownerRouter = Router();

ownerRouter.use(protect);

ownerRouter.post("/restaurant", upload.fields([
    { name: "image", maxCount: 1 },
    { name: "galleryImages", maxCount: 8 },
]), createOwnerRestaurant);

ownerRouter.use(ownerOnly);
ownerRouter.get("/restaurant", getOwnerRestaurant);
ownerRouter.put("/restaurant", upload.fields([
    { name: "image", maxCount: 1 },
    { name: "galleryImages", maxCount: 8 },
]), updateOwnerRestaurant);
ownerRouter.get("/bookings", getOwnerBookings);
ownerRouter.put("/bookings/:id/status", updateBookingStatus);
ownerRouter.get("/reviews", getOwnerReviews);

export default ownerRouter;
