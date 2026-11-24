import { Router } from "express"; 
import { adminOnly, protect } from "../middlewares/auth.middleware.js";
import {
    approveRestaurant,
    createAdminRestaurant,
    deleteAdminRestaurant,
    getAdminOwners,
    getAdminStats,
    getAllRestaurants,
    updateAdminRestaurant,
} from "../controllers/admin.controller.js";
import upload from "../config/multer.js";

const adminRouter = Router();

adminRouter.use(protect);
adminRouter.use(adminOnly);

adminRouter.get("/restaurants", getAllRestaurants);
adminRouter.get("/owners", getAdminOwners);
adminRouter.post("/restaurants", upload.fields([
    { name: "image", maxCount: 1 },
    { name: "galleryImages", maxCount: 8 },
]), createAdminRestaurant);
adminRouter.put("/restaurants/:id/approve", approveRestaurant);
adminRouter.put("/restaurants/:id", upload.fields([
    { name: "image", maxCount: 1 },
    { name: "galleryImages", maxCount: 8 },
]), updateAdminRestaurant);
adminRouter.delete("/restaurants/:id", deleteAdminRestaurant);
adminRouter.get("/stats", getAdminStats);

export default adminRouter;