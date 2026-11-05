import { Response } from "express"; 
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Restaurant } from "../models/restaurant.model.js";

// Get owner's restaurant
// GET /api/owner/restaurant
export const getOwnerRestaurant = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ owner: req.user?._id });
        if (!restaurant) {
            res.status(200).json(null);
            return;
        }
        res.json(restaurant);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};