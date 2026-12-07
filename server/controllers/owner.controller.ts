import { Response } from "express"; 
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Restaurant } from "../models/restaurant.model.js";
import { saveRestaurantImage } from "../config/imageStorage.js";
import { Booking } from "../models/booking.model.js";
import { Review } from "../models/review.model.js";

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

        const reviews = await Review.find({ restaurant: restaurant._id })
            .populate("user", "name")
            .sort({ createdAt: -1 });
        res.json(reviews);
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
                ? tags.split(",").map((tag: string) => tag.trim())
                : tags || [];
        const parsedSlots =
            typeof availableSlots === "string"
                ? availableSlots.split(",").map((slot: string) => slot.trim())
                : availableSlots || ["17:00", "18:00", "19:00", "20:00", "21:00"];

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

        if (tags) {
            restaurant.tags =
                typeof tags === "string"
                    ? tags.split(",").map((tag: string) => tag.trim())
                    : tags;
        }

        if (availableSlots) {
            restaurant.availableSlots =
                typeof availableSlots === "string"
                    ? availableSlots.split(",").map((slot: string) => slot.trim())
                    : availableSlots;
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

        restaurant.status = "pending";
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
        const bookings = await Booking.find({ restaurant: restaurant._id })
            .populate("user", "name email phone")
            .sort({ date: -1, time: -1 });
        res.json(bookings);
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

        booking.status = status;
        await booking.save();
        res.json(booking);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};
