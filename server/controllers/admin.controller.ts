import { Response } from "express"; 
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Restaurant } from "../models/restaurant.model.js";
import { User } from "../models/user.model.js";
import { Booking } from "../models/booking.model.js";
import { Review } from "../models/review.model.js";
import { saveRestaurantImage } from "../config/imageStorage.js";
import {
    sendRestaurantApprovedEmail,
    sendRestaurantRejectedEmail,
} from "../config/email.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";

const getOwnerDashboardUrl = (): string =>
    (process.env.OWNER_CLIENT_URL?.trim() || "https://zestora-owner.vercel.app").replace(/\/+$/, "");

const getClientBaseUrl = (): string =>
    (process.env.CLIENT_URL?.trim() || "https://zestora-web.vercel.app").replace(/\/+$/, "");

const notifyOwnerRestaurantStatusChange = async (
    status: "approved" | "rejected",
    restaurant: {
        name: string;
        slug: string;
        cuisine?: string;
        location?: string;
        owner?: unknown;
    },
): Promise<void> => {
    if (!restaurant.owner) return;
    const owner = await User.findById(restaurant.owner).select("name email");
    if (!owner?.email) return;

    if (status === "approved") {
        await sendRestaurantApprovedEmail({
            recipient: owner.email,
            ownerName: owner.name || "Partner",
            restaurantName: restaurant.name,
            cuisine: restaurant.cuisine,
            location: restaurant.location,
            dashboardUrl: getOwnerDashboardUrl(),
            liveUrl: `${getClientBaseUrl()}/restaurant/${restaurant.slug}`,
        });
    } else {
        await sendRestaurantRejectedEmail({
            recipient: owner.email,
            ownerName: owner.name || "Partner",
            restaurantName: restaurant.name,
            cuisine: restaurant.cuisine,
            location: restaurant.location,
            dashboardUrl: getOwnerDashboardUrl(),
        });
    }
};

const parseList = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.map(item => String(item).trim()).filter(Boolean);
    if (typeof value === "string") return value.split(",").map(item => item.trim()).filter(Boolean);
    return [];
};

const makeSlug = (name: string): string => name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

export const getAdminOwners = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const owners = await User.find({
            role: { $in: ["owner", "user"] },
        }).select("name email phone role").sort({ name: 1 });
        res.json(owners);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const createAdminRestaurant = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const {
            name, description, cuisine, priceRange, location, address, chef,
            tags, availableSlots, totalSeats, openingHours, phone, status,
            featured, exclusive,
            ownerId, ownerName, ownerEmail, ownerPhone,
        } = req.body;

        if (!name || !description || !cuisine || !priceRange || !location || !address || !chef) {
            res.status(400).json({ message: "Please provide all required restaurant fields" });
            return;
        }
        if (!ownerId) {
            res.status(400).json({ message: "Please select an owner account" });
            return;
        }

        const owner = await User.findById(ownerId);
        if (!owner) {
            res.status(404).json({ message: "Owner account not found" });
            return;
        }

        const normalizedOwnerEmail = ownerEmail?.trim().toLowerCase();
        if (normalizedOwnerEmail && normalizedOwnerEmail !== owner.email) {
            const emailTaken = await User.findOne({
                _id: { $ne: owner._id },
                email: normalizedOwnerEmail,
            });
            if (emailTaken) {
                res.status(409).json({ message: "An account with this owner email already exists" });
                return;
            }
        }

        const slug = makeSlug(name);
        if (!slug) {
            res.status(400).json({ message: "Restaurant name must contain letters or numbers" });
            return;
        }
        if (await Restaurant.findOne({ slug })) {
            res.status(409).json({ message: "A restaurant with this name already exists" });
            return;
        }

        const uploadedFiles = req.files as {
            image?: Express.Multer.File[];
            galleryImages?: Express.Multer.File[];
        } | undefined;
        let image = "";
        if (uploadedFiles?.image?.[0]) {
            image = await saveRestaurantImage(uploadedFiles.image[0]);
        }
        const galleryImages: string[] = [];
        for (const file of uploadedFiles?.galleryImages ?? []) {
            galleryImages.push(await saveRestaurantImage(file));
        }

        const restaurant = await Restaurant.create({
            name: name.trim(),
            slug,
            description,
            cuisine,
            priceRange,
            location,
            address,
            chef,
            image,
            galleryImages,
            tags: parseList(tags),
            availableSlots: parseList(availableSlots),
            totalSeats: totalSeats ? Number(totalSeats) : 20,
            openingHours: openingHours?.trim() || "Available for reservations",
            phone: phone?.trim() || "",
            owner: owner._id,
            status: ["approved", "rejected", "pending"].includes(status) ? status : "pending",
            featured: featured === true || featured === "true",
            exclusive: exclusive === true || exclusive === "true",
        });

        owner.role = "owner";
        if (ownerName?.trim()) owner.name = ownerName.trim();
        if (ownerEmail?.trim()) owner.email = ownerEmail.trim().toLowerCase();
        if (ownerPhone?.trim()) owner.phone = ownerPhone.trim();
        await owner.save();

        res.status(201).json(await restaurant.populate("owner", "name email phone"));
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const updateAdminRestaurant = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const restaurant = await Restaurant.findById(req.params.id);
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }
        const previousStatus = restaurant.status;

        const {
            name, description, cuisine, priceRange, location, address, chef,
            tags, availableSlots, totalSeats, openingHours, phone, status,
            featured, exclusive,
            ownerId, ownerName, ownerEmail, ownerPhone, removeCover, removeGallery,
        } = req.body;

        if (name) {
            const nextSlug = makeSlug(name);
            if (!nextSlug) {
                res.status(400).json({ message: "Restaurant name must contain letters or numbers" });
                return;
            }
            const slugExists = await Restaurant.findOne({ _id: { $ne: restaurant._id }, slug: nextSlug });
            if (slugExists) {
                res.status(409).json({ message: "A restaurant with this name already exists" });
                return;
            }
            restaurant.name = name.trim();
            restaurant.slug = nextSlug;
        }
        if (description !== undefined) restaurant.description = description;
        if (cuisine !== undefined) restaurant.cuisine = cuisine;
        if (priceRange) restaurant.priceRange = priceRange;
        if (location !== undefined) restaurant.location = location;
        if (address !== undefined) restaurant.address = address;
        if (chef !== undefined) restaurant.chef = chef;
        if (tags !== undefined) restaurant.tags = parseList(tags);
        if (availableSlots !== undefined) restaurant.availableSlots = parseList(availableSlots);
        if (totalSeats !== undefined) restaurant.totalSeats = Number(totalSeats);
        if (openingHours !== undefined) restaurant.openingHours = openingHours.trim();
        if (phone !== undefined) restaurant.phone = phone.trim();
        if (["approved", "rejected", "pending"].includes(status)) restaurant.status = status;
        if (featured !== undefined) restaurant.featured = featured === true || featured === "true";
        if (exclusive !== undefined) restaurant.exclusive = exclusive === true || exclusive === "true";

        const uploadedFiles = req.files as {
            image?: Express.Multer.File[];
            galleryImages?: Express.Multer.File[];
        } | undefined;
        if (uploadedFiles?.image?.[0]) {
            restaurant.image = await saveRestaurantImage(uploadedFiles.image[0]);
        }
        if (removeCover === "true") restaurant.image = "";
        if (removeGallery) {
            try {
                const removedUrls = JSON.parse(removeGallery);
                restaurant.galleryImages = (restaurant.galleryImages ?? []).filter(url => !removedUrls.includes(url));
            } catch {
                // Ignore malformed removal metadata.
            }
        }
        for (const file of uploadedFiles?.galleryImages ?? []) {
            const url = await saveRestaurantImage(file);
            restaurant.galleryImages = [...(restaurant.galleryImages ?? []), url].slice(0, 8);
        }

        if (ownerId) {
            const owner = await User.findById(ownerId);
            if (!owner) {
                res.status(404).json({ message: "Owner account not found" });
                return;
            }
            const normalizedOwnerEmail = ownerEmail?.trim().toLowerCase();
            if (normalizedOwnerEmail && normalizedOwnerEmail !== owner.email) {
                const emailTaken = await User.findOne({
                    _id: { $ne: owner._id },
                    email: normalizedOwnerEmail,
                });
                if (emailTaken) {
                    res.status(409).json({ message: "An account with this owner email already exists" });
                    return;
                }
            }
            owner.role = "owner";
            if (ownerName?.trim()) owner.name = ownerName.trim();
            if (normalizedOwnerEmail) owner.email = normalizedOwnerEmail;
            if (ownerPhone?.trim()) owner.phone = ownerPhone.trim();
            await owner.save();
            restaurant.owner = owner._id;
        }

        await restaurant.save();

        if (
            previousStatus !== restaurant.status &&
            (restaurant.status === "approved" || restaurant.status === "rejected")
        ) {
            void notifyOwnerRestaurantStatusChange(restaurant.status, restaurant).catch((err) => {
                console.error(`Failed to send restaurant ${restaurant.status} email:`, err);
            });
        }

        res.json(await restaurant.populate("owner", "name email phone"));
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const deleteAdminRestaurant = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const restaurant = await Restaurant.findById(req.params.id);
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }
        const previousStatus = restaurant.status;
        await Review.deleteMany({ restaurant: restaurant._id });
        await Booking.deleteMany({ restaurant: restaurant._id });
        await Restaurant.findByIdAndDelete(restaurant._id);
        res.json({ message: "Restaurant and related reservations/reviews deleted" });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

// Get all restaurants form admin management
// GET /api/admin/restaurants
export const getAllRestaurants = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { isPaginated, page, limit, skip } = parsePagination(
            req.query as Record<string, unknown>,
            12,
            50,
            false,
        );

        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const rawStatus = typeof req.query.status === "string" ? req.query.status.trim().toLowerCase() : "";

        const filter: Record<string, unknown> = {};
        if (["approved", "pending", "rejected"].includes(rawStatus)) {
            filter.status = rawStatus;
        }

        if (search) {
            const safeRegex = { $regex: escapeRegex(search), $options: "i" };
            const matchingOwners = await User.find({
                $or: [{ name: safeRegex }, { email: safeRegex }],
            })
                .select("_id")
                .lean();

            const orConditions: Record<string, unknown>[] = [
                { name: safeRegex },
                { cuisine: safeRegex },
                { location: safeRegex },
                { address: safeRegex },
                { chef: safeRegex },
                { slug: safeRegex },
            ];
            if (matchingOwners.length > 0) {
                orConditions.push({ owner: { $in: matchingOwners.map((o) => o._id) } });
            }
            filter.$or = orConditions;
        }

        if (!isPaginated) {
            const restaurants = await Restaurant.find(filter)
                .populate("owner", "name email phone")
                .sort({ createdAt: -1, _id: -1 });
            res.json(restaurants);
            return;
        }

        const [restaurants, total] = await Promise.all([
            Restaurant.find(filter)
                .populate("owner", "name email phone")
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit),
            Restaurant.countDocuments(filter),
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

// Approve/reject a restaurant profile
// PUT /api/admin/restaurants/:id/approve
export const approveRestaurant = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { status } = req.body;
        if (!status || !["approved", "rejected", "pending"].includes(status)) {
            res
                .status(400)
                .json({ message: "Please provide a valid approval status" });
            return;
        }

        const restaurant = await Restaurant.findById(req.params.id);
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant profile not found" });
            return;
        }

        const previousStatus = restaurant.status;
        restaurant.status = status;
        await restaurant.save();

        if (previousStatus !== status && (status === "approved" || status === "rejected")) {
            void notifyOwnerRestaurantStatusChange(status, restaurant).catch((err) => {
                console.error(`Failed to send restaurant ${status} email:`, err);
            });
        }

        res.json(restaurant);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Get system statistics
// GET /api/admin/stats
export const getAdminStats = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const totalUsers = await User.countDocuments({ role: "user" });
        const totalOwners = await User.countDocuments({ role: "owner" });
        const totalBookings = await Booking.countDocuments();
        const totalRestaurants = await Restaurant.countDocuments();

        // Get latest 10 bookings
        const latestBookings = await Booking.find({})
            .populate("user", "name email")
            .populate("restaurant", "name")
            .sort({ createdAt: -1 })
            .limit(10);
        res.json({
            users: {
                totalUsers,
                totalOwners,
                total: totalUsers + totalOwners,
            },
            restaurants: {
                total: totalRestaurants,
            },
            bookings: {
                total: totalBookings,
            },
            latestBookings,
        });
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get paginated platform bookings with search & status filter
// GET /api/admin/bookings
export const getAdminBookings = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const paginationParams = parsePagination(req.query as Record<string, unknown>, 10, 50, true);
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const rawStatus = typeof req.query.status === "string" ? req.query.status.trim().toLowerCase() : "";

        const filter: Record<string, unknown> = {};
        if (["confirmed", "cancelled", "completed"].includes(rawStatus)) {
            filter.status = rawStatus;
        }

        if (search) {
            const safeRegex = { $regex: escapeRegex(search), $options: "i" };
            const [matchingUsers, matchingRestaurants] = await Promise.all([
                User.find({ $or: [{ name: safeRegex }, { email: safeRegex }] }).select("_id").lean(),
                Restaurant.find({ name: safeRegex }).select("_id").lean(),
            ]);

            const orConditions: Record<string, unknown>[] = [
                { time: safeRegex },
                { bookingId: safeRegex },
                { guestName: safeRegex },
                { guestEmail: safeRegex },
                { guestPhone: safeRegex },
                { occasion: safeRegex },
            ];
            if (matchingUsers.length > 0) {
                orConditions.push({ user: { $in: matchingUsers.map((u) => u._id) } });
            }
            if (matchingRestaurants.length > 0) {
                orConditions.push({ restaurant: { $in: matchingRestaurants.map((r) => r._id) } });
            }
            if (mongoose.Types.ObjectId.isValid(search)) {
                orConditions.push({ _id: new mongoose.Types.ObjectId(search) });
            }
            if (/^\d{4}-\d{2}-\d{2}$/.test(search)) {
                const startOfDay = new Date(`${search}T00:00:00.000Z`);
                const endOfDay = new Date(`${search}T23:59:59.999Z`);
                if (!Number.isNaN(startOfDay.getTime())) {
                    orConditions.push({ date: { $gte: startOfDay, $lte: endOfDay } });
                }
            }

            filter.$or = orConditions;
        }

        const total = await Booking.countDocuments(filter);
        const bookings = await Booking.find(filter)
            .populate("user", "name email")
            .populate("restaurant", "name")
            .sort({ createdAt: -1, _id: -1 })
            .skip(paginationParams.skip)
            .limit(paginationParams.limit)
            .lean();

        const pagination = buildPaginationMeta(
            paginationParams.page,
            paginationParams.limit,
            total,
            bookings.length,
        );

        res.json({
            data: {
                bookings,
                pagination,
            },
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: error.message || "Failed to fetch bookings" });
    }
};