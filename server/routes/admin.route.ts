import { Router } from "express"; 
import { adminOnly, protect } from "../middlewares/auth.middleware.js";
import { approveRestaurant, getAdminStats, getAllRestaurants } from "../controllers/admin.controller.js";
import { getAdminOverview } from "../controllers/payment.controller.js";

const adminRouter = Router();

adminRouter.use(protect);
adminRouter.use(adminOnly);

adminRouter.get("/restaurants", getAllRestaurants);
adminRouter.get("/overview", getAdminOverview);
adminRouter.put("/restaurants/:id/approve", approveRestaurant);
adminRouter.get("/stats", getAdminStats);

export default adminRouter;