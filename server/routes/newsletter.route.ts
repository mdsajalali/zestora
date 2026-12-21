import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { subscribeNewsletter } from "../controllers/newsletter.controller.js";

const newsletterRouter = Router();

const newsletterSubscribeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many subscription attempts. Please try again in a few minutes." },
});

newsletterRouter.post("/subscribe", newsletterSubscribeLimiter, subscribeNewsletter);

export default newsletterRouter;
