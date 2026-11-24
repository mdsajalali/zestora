import { Router } from "express";
import { subscribeNewsletter, unsubscribeByToken } from "../controllers/newsletter.controller.js";

const newsletterRouter = Router();

newsletterRouter.post("/subscribe", subscribeNewsletter);
newsletterRouter.get("/unsubscribe/:token", unsubscribeByToken);

export default newsletterRouter;
