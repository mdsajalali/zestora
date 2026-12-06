import { Router } from "express"; 
import { createRestaurantReview, getCuisineCounts, getFeaturedRestaurants, getPartnerRestaurants, getRestaurantAvailability, getRestaurantBySlug, getRestaurantPriceBounds, getRestaurantReviews, getRestaurants, updateRestaurantReview } from "../controllers/restaurant.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const restaurantRouter = Router();

restaurantRouter.get("/", getRestaurants);
restaurantRouter.get("/price-bounds", getRestaurantPriceBounds);
restaurantRouter.get("/featured", getFeaturedRestaurants);
restaurantRouter.get("/cuisines/counts", getCuisineCounts);
restaurantRouter.get("/partners", getPartnerRestaurants);
restaurantRouter.get("/:slug/reviews", getRestaurantReviews);
restaurantRouter.post("/:slug/reviews", protect, createRestaurantReview);
restaurantRouter.put("/:slug/reviews", protect, updateRestaurantReview);
restaurantRouter.get("/:slug", getRestaurantBySlug); 
restaurantRouter.get("/:id/availability", getRestaurantAvailability);


export default restaurantRouter;