import { Response } from "express"; 
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Restaurant } from "../models/restaurant.model.js";
import { saveRestaurantImage } from "../config/imageStorage.js";
import { Booking } from "../models/booking.model.js";
import { Review } from "../models/review.model.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";
import {
    sendBookingCancelledEmail,
    sendBookingCompletedReviewEmail,
} from "../config/email.js";

export const getOwnerReviews = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ owner: req.user?._id });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant profile not found" });
            return;
        }

        const { isPaginated, page, limit, skip } = parsePagination(
            req.query as Record<string, unknown>,
            6,
        );

        const ratingParam = Number(req.query.rating);
        const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

        const baseFilter: Record<string, unknown> = { restaurant: restaurant._id };
        if (Number.isInteger(ratingParam) && ratingParam >= 1 && ratingParam <= 5) {
            baseFilter.rating = ratingParam;
        }

        const allReviews = await Review.find(baseFilter)
            .populate("user", "name email")
            .sort({ createdAt: -1, _id: -1 });

        const filtered = search
            ? allReviews.filter((review: any) => {
                  const haystack = `${review.user?.name ?? ""} ${review.user?.email ?? ""} ${review.comment ?? ""}`.toLowerCase();
                  return haystack.includes(search);
              })
            : allReviews;

        if (!isPaginated) {
            res.json(filtered);
            return;
        }

        const paged = filtered.slice(skip, skip + limit);

        res.json({
            data: {
                reviews: paged,
                pagination: buildPaginationMeta(page, limit, filtered.length, paged.length),
            },
        });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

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

// Create owner's restaurant (submitted to pending)
// POST /api/owner/restaurant
export const createOwnerRestaurant = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const existing = await Restaurant.findOne({ owner: req.user?._id });
        if (existing) {
            res
                .status(400)
                .json({ message: "You already have a restaurant registered" });
            return;
        }
        const {
            name,
            description,
            cuisine,
            priceRange,
            location,
            address,
            chef,
            tags,
            availableSlots,
            totalSeats,
            openingHours,
            phone,
        } = req.body;

        console.log("Received restaurant data:", req.body);

        if (
            !name ||
            !description ||
            !cuisine ||
            !priceRange ||
            !location ||
            !address ||
            !chef
        ) {
            res.status(400).json({ message: "Please provide all required fields" });
            return;
        }

        // Generate slug form name
        const slug = name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)+/g, "");

        const slugExists = await Restaurant.findOne({ slug });
        if (slugExists) {
            res
                .status(400)
                .json({ message: "A Restaurant with this name already exists" });
            return;
        }

        // Handle image
        let imageUrl = "";
        const uploadedFiles = req.files as {
            image?: Express.Multer.File[];
            galleryImages?: Express.Multer.File[];
        } | undefined;
        if (uploadedFiles?.image?.[0]) {
            imageUrl = await saveRestaurantImage(
                uploadedFiles.image[0],
            );
        }
        const galleryImages: string[] = [];
        for (const file of uploadedFiles?.galleryImages ?? []) {
            galleryImages.push(await saveRestaurantImage(file));
        }

        // Setup parsed tags and slots
        const parsedTags =
            typeof tags === "string"
                ? tags.split(",").map((tag: string) => tag.trim()).filter(Boolean)
                : Array.isArray(tags)
                    ? tags.map((tag: string) => String(tag).trim()).filter(Boolean)
                    : [];
        const parsedSlots =
            typeof availableSlots === "string"
                ? availableSlots.split(",").map((slot: string) => slot.trim()).filter(Boolean)
                : Array.isArray(availableSlots)
                    ? availableSlots.map((slot: string) => String(slot).trim()).filter(Boolean)
                    : ["17:00", "18:00", "19:00", "20:00", "21:00"];

        const restaurant = await Restaurant.create({
            name,
            description,
            cuisine,
            priceRange,
            location,
            address,
            chef,
            image: imageUrl,
            galleryImages,
            tags: parsedTags,
            availableSlots: parsedSlots,
            totalSeats: totalSeats ? Number(totalSeats) : 20,
            slug,
            owner: req.user?._id,
            status: "pending",
            openingHours: openingHours?.trim() || "Available for reservations",
            phone: phone?.trim() || "",
        });

        console.log("Restaurant created:", restaurant);

        // Completing an application grants owner access to the pending
        // restaurant management area without allowing users to bypass admin
        // approval for publication.
        if (req.user && req.user.role === "user") {
            req.user.role = "owner";
            await req.user.save();
        }

        res.status(201).json(restaurant);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Update Owner's restaurant
// PUT /api/owner/restaurant
export const updateOwnerRestaurant = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ owner: req.user?._id });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant profile not found" });
            return;
        }

        const {
            name,
            description,
            cuisine,
            priceRange,
            location,
            address,
            chef,
            tags,
            availableSlots,
            totalSeats,
            openingHours,
            phone,
            removeCover,
            removeGallery,
        } = req.body;

        if (name !== undefined) {
            const nextName = String(name).trim();
            const nextSlug = nextName
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)+/g, "");
            if (!nextSlug) {
                res.status(400).json({ message: "Restaurant name must contain letters or numbers" });
                return;
            }
            const slugExists = await Restaurant.findOne({
                _id: { $ne: restaurant._id },
                slug: nextSlug,
            });
            if (slugExists) {
                res.status(409).json({ message: "A restaurant with this name already exists" });
                return;
            }
            restaurant.name = nextName;
            restaurant.slug = nextSlug;
        }
        if (description) restaurant.description = description;
        if (cuisine) restaurant.cuisine = cuisine;
        if (priceRange) restaurant.priceRange = priceRange;
        if (location) restaurant.location = location;
        if (address) restaurant.address = address;
        if (chef) restaurant.chef = chef;
        if (totalSeats) restaurant.totalSeats = Number(totalSeats);
        if (openingHours) restaurant.openingHours = openingHours.trim();
        if (phone) restaurant.phone = phone.trim();

        if (tags !== undefined) {
            restaurant.tags =
                typeof tags === "string"
                    ? tags.split(",").map((tag: string) => tag.trim()).filter(Boolean)
                    : Array.isArray(tags)
                        ? tags.map((tag: string) => String(tag).trim()).filter(Boolean)
                        : [];
        }

        if (availableSlots !== undefined) {
            restaurant.availableSlots =
                typeof availableSlots === "string"
                    ? availableSlots.split(",").map((slot: string) => slot.trim()).filter(Boolean)
                    : Array.isArray(availableSlots)
                        ? availableSlots.map((slot: string) => String(slot).trim()).filter(Boolean)
                        : [];
        }

        const uploadedFiles = req.files as {
            image?: Express.Multer.File[];
            galleryImages?: Express.Multer.File[];
        } | undefined;
        if (uploadedFiles?.image?.[0]) {
            restaurant.image = await saveRestaurantImage(
                uploadedFiles.image[0],
            );
        }
        if (removeCover === "true") {
            restaurant.image = "";
        }
        if (removeGallery) {
            let removedUrls: string[] = [];
            try {
                removedUrls = JSON.parse(removeGallery);
            } catch {
                removedUrls = [];
            }
            if (Array.isArray(removedUrls) && removedUrls.length) {
                restaurant.galleryImages = (restaurant.galleryImages ?? [])
                    .filter(url => !removedUrls.includes(url));
            }
        }
        if (uploadedFiles?.galleryImages?.length) {
            const galleryImages: string[] = [];
            for (const file of uploadedFiles.galleryImages) {
                galleryImages.push(await saveRestaurantImage(file));
            }
            restaurant.galleryImages = [...(restaurant.galleryImages ?? []), ...galleryImages].slice(0, 8);
        }

        if (restaurant.status === "rejected") {
            restaurant.status = "pending";
        }
        const updated = await restaurant.save();
        res.json(updated);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Get bookings for owner's restaurant
// GET /api/owner/bookings
export const getOwnerBookings = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ owner: req.user?._id });
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant profile not found" });
            return;
        }

        const { isPaginated, page, limit, skip } = parsePagination(
            req.query as Record<string, unknown>,
            8,
        );

        if (!isPaginated) {
            const bookings = await Booking.find({ restaurant: restaurant._id })
                .populate("user", "name email phone")
                .sort({ date: -1, time: -1 });
            res.json(bookings);
            return;
        }

        const statusParam = typeof req.query.status === "string" ? req.query.status.toLowerCase() : "";
        const dateFilter = typeof req.query.dateFilter === "string" ? req.query.dateFilter.toLowerCase() : "";
        const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

        const allBookings = await Booking.find({ restaurant: restaurant._id })
            .populate("user", "name email phone")
            .sort({ date: -1, time: -1 });

        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const tomorrowStart = todayStart + 24 * 60 * 60 * 1000;

        const filtered = allBookings.filter((booking: any) => {
            if (statusParam && statusParam !== "all" && booking.status !== statusParam) {
                return false;
            }
            if (dateFilter && dateFilter !== "all") {
                const parsed = new Date(booking.date);
                if (!Number.isNaN(parsed.getTime())) {
                    const dayTime = new Date(
                        parsed.getUTCFullYear(),
                        parsed.getUTCMonth(),
                        parsed.getUTCDate(),
                    ).getTime();
                    if (dateFilter === "today" && (dayTime < todayStart || dayTime >= tomorrowStart)) {
                        return false;
                    }
                    if (dateFilter === "upcoming" && dayTime < todayStart) return false;
                    if (dateFilter === "past" && dayTime >= todayStart) return false;
                }
            }
            if (search) {
                const haystack = `${booking.bookingId ?? ""} ${booking._id} ${booking.guestName ?? ""} ${booking.guestEmail ?? ""} ${booking.guestPhone ?? ""} ${booking.user?.name ?? ""} ${booking.user?.email ?? ""} ${booking.user?.phone ?? ""} ${booking.occasion ?? ""} ${booking.time ?? ""}`.toLowerCase();
                if (!haystack.includes(search)) return false;
            }
            return true;
        });

        const todayCount = allBookings.filter((booking: any) => {
            const parsed = new Date(booking.date);
            if (Number.isNaN(parsed.getTime())) return false;
            const dayTime = new Date(
                parsed.getUTCFullYear(),
                parsed.getUTCMonth(),
                parsed.getUTCDate(),
            ).getTime();
            return dayTime >= todayStart && dayTime < tomorrowStart && booking.status !== "cancelled";
        }).length;
        const confirmedCount = allBookings.filter((b: any) => b.status === "confirmed").length;
        const completedCount = allBookings.filter((b: any) => b.status === "completed").length;

        const paged = filtered.slice(skip, skip + limit);
        res.json({
            data: {
                bookings: paged,
                pagination: buildPaginationMeta(page, limit, filtered.length, paged.length),
                summary: {
                    todayCount,
                    confirmedCount,
                    completedCount,
                    averageRating: Number(restaurant.rating ?? 0),
                    totalReviews: Number(restaurant.reviewCount ?? 0),
                },
            },
        });
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Update status of a booking
// PUT /api/owner/bookings/:id/status
export const updateBookingStatus = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { status } = req.body;
        if (!status || !["confirmed", "cancelled", "completed"].includes(status)) {
            res.status(400).json({ message: "Please enter a valid booking status" });
            return;
        }
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            res.status(404).json({ message: "Booking not found" });
            return;
        }

        const restaurant = await Restaurant.findById(booking.restaurant);
        if (
            !restaurant ||
            restaurant.owner.toString() !== req.user?._id.toString()
        ) {
            res
                .status(401)
                .json({ message: "Not authorized to manage this booking" });
            return;
        }

        const previousStatus = booking.status;
        booking.status = status;
        await booking.save();

        if (previousStatus !== status && (status === "cancelled" || status === "completed")) {
            await booking.populate("user", "name email");
            const userDoc = booking.user as any;
            const recipientEmail = booking.guestEmail || userDoc?.email;
            const recipientName = booking.guestName || userDoc?.name || "Valued Guest";

            if (recipientEmail) {
                const clientBaseUrl = (process.env.CLIENT_URL ?? "")
                    .split(",")[0]
                    ?.trim()
                    .replace(/\/+$/, "");
                const reviewUrl =
                    clientBaseUrl && restaurant.slug
                        ? `${clientBaseUrl}/restaurant/${encodeURIComponent(restaurant.slug)}`
                        : "";

                try {
                    if (status === "cancelled") {
                        await sendBookingCancelledEmail({
                            recipient: recipientEmail,
                            guestName: recipientName,
                            bookingId: booking.bookingId || String(booking._id),
                            restaurantName: restaurant.name,
                            date: booking.date,
                            time: booking.time,
                            guests: booking.guests,
                            cancelledBy: "restaurant",
                        });
                    } else if (status === "completed") {
                        await sendBookingCompletedReviewEmail({
                            recipient: recipientEmail,
                            guestName: recipientName,
                            bookingId: booking.bookingId || String(booking._id),
                            restaurantName: restaurant.name,
                            restaurantSlug: restaurant.slug,
                            date: booking.date,
                            time: booking.time,
                            guests: booking.guests,
                            reviewUrl,
                        });
                    }
                } catch (emailError) {
                    console.error(`Failed to send booking ${status} email:`, emailError);
                }
            }
        }

        res.json(booking);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};
