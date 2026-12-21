import { Router } from "express"; 
import { adminOnly, protect } from "../middlewares/auth.middleware.js";
import {
    approveRestaurant,
    createAdminRestaurant,
    deleteAdminRestaurant,
    getAdminBookings,
    getAdminOwners,
    getAdminStats,
    getAllRestaurants,
    updateAdminRestaurant,
} from "../controllers/admin.controller.js";
import {
    deleteNewsletterSubscriber,
    getNewsletterCampaigns,
    getNewsletterSubscribers,
    sendNewsletterCampaign,
} from "../controllers/newsletter.controller.js";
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
adminRouter.get("/bookings", getAdminBookings);

adminRouter.get("/newsletter", getNewsletterSubscribers);
adminRouter.get("/newsletter/campaigns", getNewsletterCampaigns);
adminRouter.delete("/newsletter/:id", deleteNewsletterSubscriber);
adminRouter.post("/newsletter/send", sendNewsletterCampaign);

export default adminRouter;