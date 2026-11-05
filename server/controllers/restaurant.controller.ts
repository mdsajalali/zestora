import { Request, Response } from "express"; 
import jwt from "jsonwebtoken"; 
import { Restaurant } from "../models/restaurant.model.js";

// Get all restaurants with search and filters
// GET /api/restaurants
export const getRestaurants = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const { search, priceRange, rating, location, sort } = req.query;

        const queryObj: any = { status: "approved" };

        if (search) {
            queryObj.$or = [
                { name: { $regex: search, $options: "i" } },
                { tags: { $regex: search, $options: "i" } },
                { location: { $regex: search, $options: "i" } },
            ];
        }
        if (priceRange) {
            const prices = Array.isArray(priceRange) ? priceRange : [priceRange];
            queryObj.priceRange = { $in: prices };
        }
        if (rating) {
            queryObj.rating = { $gte: parseFloat(rating as string) };
        }
        if (location) {
            queryObj.location = { $regex: location as string, $options: "i" };
        }

        // sorting
        let sortOption: any = { createdAt: -1 };
        if (sort === "rating") {
            sortOption = { rating: -1 };
        } else if (sort === "price_low") {
            sortOption = { priceRange: 1 };
        } else if (sort === "price_high") {
            sortOption = { priceRange: -1 };
        }

        const restaurants = await Restaurant.find(queryObj).sort(sortOption);
        res.json(restaurants);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Get featured and exclusive restaurants
// GET /api/restaurants/featured
export const getFeaturedRestaurants = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const featured = await Restaurant.find({
            status: "approved",
            $or: [{ featured: true }, { exclusive: true }],
        }).limit(6);
        res.json(featured);
    } catch (error) {
        console.error("Get Featured Restaurants Error", error);
        res.status(500).json({ message: "Server error" });
    }
};