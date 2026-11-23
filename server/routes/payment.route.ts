import { Router } from "express";
import { adminOnly, ownerOnly, protect } from "../middlewares/auth.middleware.js";
import {
    getAdminOverview,
    getOwnerOverview,
    refundBooking,
} from "../controllers/payment.controller.js";

const paymentRouter = Router();

paymentRouter.post("/refund/:id", protect, refundBooking);
paymentRouter.get("/owner/overview", protect, ownerOnly, getOwnerOverview);
paymentRouter.get("/admin/overview", protect, adminOnly, getAdminOverview);

export default paymentRouter;
