import { Request, Response } from "express"; 
import jwt from "jsonwebtoken"; 
import { Restaurant } from "../models/restaurant.model.js";
import { User } from "../models/user.model.js";
import { Booking } from "../models/booking.model.js";
import { Review } from "../models/review.model.js";
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";

const updateRestaurantRating = async (restaurantId: unknown): Promise<void> => {
    const result = await Review.aggregate([
        { $match: { restaurant: restaurantId } },
        {
            $group: {
                _id: "$restaurant",
                averageRating: { $avg: "$rating" },
                reviewCount: { $sum: 1 },
            },
        },
    ]);

    await Restaurant.findByIdAndUpdate(restaurantId, {
        rating: result[0] ? Math.round(result[0].averageRating * 10) / 10 : 0,
        reviewCount: result[0]?.reviewCount ?? 0,
    });
};

export const hasCompletedBookingForRestaurant = async (
    userId: unknown,
    restaurantId: unknown,
): Promise<boolean> => {
    if (!userId || !restaurantId) return false;
    const completedBooking = await Booking.exists({
        user: userId,
        restaurant: restaurantId,
        status: "completed",
    });
    return Boolean(completedBooking);
};

export const getReviewEligibility = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ slug: req.params.slug });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }

        const [hasCompletedBooking, existingReview] = await Promise.all([
            hasCompletedBookingForRestaurant(req.user?._id, restaurant._id),
            Review.exists({ user: req.user?._id, restaurant: restaurant._id }),
        ]);

        const hasReviewed = Boolean(existingReview);
        const isApproved = restaurant.status === "approved";
        const canReview = isApproved && hasCompletedBooking && !hasReviewed;

        let reason: string | null = null;
        if (!isApproved) {
            reason = "Reviews are available only for approved restaurants.";
        } else if (hasReviewed) {
            reason = "You have already reviewed this restaurant.";
        } else if (!hasCompletedBooking) {
            reason = "Only verified diners with a completed booking at this restaurant can leave a review.";
        }

        res.json({
            canReview,
            hasCompletedBooking,
            hasReviewed,
            reason,
        });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const getRestaurantReviews = async (req: Request, res: Response): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ slug: req.params.slug });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }

        const { isPaginated, page, limit, skip } = parsePagination(
            req.query as Record<string, unknown>,
            5,
        );

        if (!isPaginated) {
            const reviews = await Review.find({ restaurant: restaurant._id })
                .populate("user", "name")
                .sort({ createdAt: -1 });
            res.json(reviews);
            return;
        }

        const [reviews, total] = await Promise.all([
            Review.find({ restaurant: restaurant._id })
                .populate("user", "name")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Review.countDocuments({ restaurant: restaurant._id }),
        ]);

        res.json({
            data: {
                reviews,
                pagination: buildPaginationMeta(page, limit, total, reviews.length),
            },
        });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const createRestaurantReview = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ slug: req.params.slug });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }

        if (restaurant.status !== "approved") {
            res.status(400).json({ message: "Reviews are available only for approved restaurants" });
            return;
        }

        const isVerifiedDiner = await hasCompletedBookingForRestaurant(req.user?._id, restaurant._id);
        if (!isVerifiedDiner) {
            res.status(403).json({
                message: "Only verified diners with a completed booking at this restaurant can leave a review.",
            });
            return;
        }

        const rating = Number(req.body.rating);
        const comment = String(req.body.comment ?? "").trim();
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            res.status(400).json({ message: "Rating must be an integer from 1 to 5" });
            return;
        }
        if (comment.length < 2 || comment.length > 1000) {
            res.status(400).json({ message: "Review text must be between 2 and 1000 characters" });
            return;
        }

        const existingReview = await Review.findOne({
            user: req.user?._id,
            restaurant: restaurant._id,
        });
        if (existingReview) {
            res.status(409).json({ message: "You have already reviewed this restaurant" });
            return;
        }

        const review = await Review.create({
            user: req.user?._id,
            restaurant: restaurant._id,
            rating,
            comment,
        });
        await updateRestaurantRating(restaurant._id);

        await review.populate("user", "name");
        res.status(201).json(review);
    } catch (error: any) {
        if (error?.code === 11000) {
            res.status(409).json({ message: "You have already reviewed this restaurant" });
            return;
        }
        res.status(400).json({ message: error.message });
    }
};

export const updateRestaurantReview = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ slug: req.params.slug });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }

        const rating = Number(req.body.rating);
        const comment = String(req.body.comment ?? "").trim();
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            res.status(400).json({ message: "Rating must be an integer from 1 to 5" });
            return;
        }
        if (comment.length < 2 || comment.length > 1000) {
            res.status(400).json({ message: "Review text must be between 2 and 1000 characters" });
            return;
        }

        const review = await Review.findOne({
            user: req.user?._id,
            restaurant: restaurant._id,
        });
        if (!review) {
            res.status(404).json({ message: "Your review was not found" });
            return;
        }

        review.rating = rating;
        review.comment = comment;
        await review.save();
        await updateRestaurantRating(restaurant._id);

        await review.populate("user", "name");
        res.json(review);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

// Get all restaurants with search and filters
// GET /api/restaurants
export const getRestaurants = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const { search, priceRange, rating, location, cuisine, sort } = req.query;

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
        if (cuisine) {
            const cuisines = Array.isArray(cuisine) ? cuisine : [cuisine];
            queryObj.cuisine = {
                $in: cuisines.map(value => new RegExp(`^${String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")),
            };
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

        const { isPaginated, page, limit, skip } = parsePagination(
            req.query as Record<string, unknown>,
            12,
        );

        const fetchList = () => {
            if (sort === "availability") {
                const pipeline: any[] = [
                    { $match: queryObj },
                    {
                        $addFields: {
                            availableSlotCount: {
                                $size: { $ifNull: ["$availableSlots", []] },
                            },
                        },
                    },
                    { $sort: { availableSlotCount: -1, createdAt: -1 } },
                ];
                if (isPaginated) {
                    pipeline.push({ $skip: skip }, { $limit: limit });
                }
                pipeline.push({ $project: { availableSlotCount: 0 } });
                return Restaurant.aggregate(pipeline);
            }

            const query = Restaurant.find(queryObj).sort(sortOption);
            if (isPaginated) {
                query.skip(skip).limit(limit);
            }
            return query;
        };

        if (!isPaginated) {
            const restaurants = await fetchList();
            res.json(restaurants);
            return;
        }

        const [restaurants, total] = await Promise.all([
            fetchList(),
            Restaurant.countDocuments(queryObj),
        ]);

        res.json({
            data: {
                restaurants,
                pagination: buildPaginationMeta(page, limit, total, restaurants.length),
            },
        });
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

export const getCuisineCounts = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const cuisines = await Restaurant.aggregate([
            { $match: { status: "approved", cuisine: { $nin: ["", null] } } },
            { $group: { _id: "$cuisine", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $project: { _id: 0, cuisine: "$_id", count: 1 } },
        ]);
        res.json(cuisines);
    } catch (error: any) {
        res.status(500).json({ message: "Server error" });
    }
};

export const getPartnerRestaurants = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const partners = await Restaurant.find({
            status: "approved",
        })
            .select("name image cuisine location owner")
            .populate("owner", "name")
            .sort({ createdAt: -1 })
            .limit(12);
        res.json(partners);
    } catch (error: any) {
        res.status(500).json({ message: "Server error" });
    }
};

// Get signal restaurant by slug
// GET /api/restaurants/:slug
export const getRestaurantBySlug = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ slug: req.params.slug });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }

        // If not approved, verify authorization (owner or admin)
        if (restaurant.status !== "approved") {
            let isAuthorized = false;
            if (
                req.headers.authorization &&
                req.headers.authorization.startsWith("Bearer")
            ) {
                try {
                    const token = req.headers.authorization?.split(" ")[1];
                    const decoded = jwt.verify(
                        token,
                        process.env.JWT_SECRET as string,
                    ) as { id: string };

                    const user = await User.findById(decoded.id);

                    if (
                        user &&
                        (user.role === "admin" ||
                            (user.role === "owner" &&
                                restaurant.owner.toString() === user._id.toString()))
                    ) {
                        isAuthorized = true;
                    }
                } catch (error) {
                    console.error("Token Verification Error", error);
                }
            }
            if (!isAuthorized) {
                res.status(404).json({ message: "Restaurant not found or pending approval" });
                return;
            }
        }
        res.json(restaurant);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

export const BOOKING_CUTOFF_MINUTES = 30;

export const isSlotBookingWindowClosed = (
    dateValue: Date | string,
    slotTime: string,
    tzOffsetMinutes = 0,
    cutoffMinutes = BOOKING_CUTOFF_MINUTES,
): boolean => {
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return true;
    const [hours, minutes] = String(slotTime).trim().split(":").map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return false;

    const safeOffset = Number.isFinite(tzOffsetMinutes) ? tzOffsetMinutes : 0;
    const slotUtcMs =
        Date.UTC(
            parsed.getUTCFullYear(),
            parsed.getUTCMonth(),
            parsed.getUTCDate(),
            hours,
            minutes,
        ) +
        safeOffset * 60_000;

    return Date.now() > slotUtcMs - cutoffMinutes * 60_000;
};

// Get dynamic seat availability for slots
// GET /api/restaurants/:id/availability
export const getRestaurantAvailability = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const { date, tzOffset } = req.query;
        if (!date) {
            res.status(400).json({ message: "Please provide a date" });
            return;
        }

        const restaurant = await Restaurant.findById(req.params.id);
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }

        const bookingDate = new Date(date as string);
        if (Number.isNaN(bookingDate.getTime())) {
            res.status(400).json({ message: "Please provide a valid date" });
            return;
        }

        const parsedTzOffset =
            typeof tzOffset === "string" && tzOffset.trim() !== ""
                ? Number(tzOffset)
                : new Date().getTimezoneOffset();

        const dayStart = new Date(
            Date.UTC(
                bookingDate.getUTCFullYear(),
                bookingDate.getUTCMonth(),
                bookingDate.getUTCDate(),
            ),
        );
        const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

        // Get all active (non-cancelled) bookings on this date for the restaurant
        const bookings = await Booking.find({
            restaurant: restaurant._id,
            date: { $gte: dayStart, $lt: dayEnd },
            status: { $in: ["confirmed", "completed"] },
        });

        // Map slots to available capacities
        const availability = restaurant.availableSlots.map((slot) => {
            const normalizedSlot = String(slot).trim();
            const bookedSeats = bookings
                .filter((booking) => String(booking.time).trim() === normalizedSlot)
                .reduce((total, booking) => total + Number(booking.guests || 0), 0);

            const totalSeats = restaurant.totalSeats || 0;
            const availableSeats = Math.max(0, totalSeats - bookedSeats);
            const isPast = isSlotBookingWindowClosed(dayStart, normalizedSlot, parsedTzOffset);

            return {
                time: slot,
                availableSeats,
                isPast,
                isAvailable: !isPast && availableSeats > 0,
            };
        });

        res.setHeader("Cache-Control", "no-store");
        res.json(availability);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};