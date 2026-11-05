import { Response } from "express"; 
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Restaurant } from "../models/restaurant.model.js";

// Get all restaurants form admin management
// GET /api/admin/restaurants
export const getAllRestaurants = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const restaurants = await Restaurant.find({})
            .populate("owner", "name email phone")
            .sort({ createdAt: -1 });
        res.json(restaurants);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};