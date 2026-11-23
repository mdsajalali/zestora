import { Response } from "express"; 
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Restaurant } from "../models/restaurant.model.js";
import { Booking } from "../models/booking.model.js";
import Stripe from "stripe";
import { Payment } from "../models/payment.model.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder");

const getSlotEnd = (booking: { date: Date; time: string }): Date => {
    const datePart = booking.date.toISOString().slice(0, 10);
    const [hours, minutes] = booking.time.split(":").map(Number);
    const slotEnd = new Date(`${datePart}T${String(hours || 0).padStart(2, "0")}:${String(minutes || 0).padStart(2, "0")}:00`);
    slotEnd.setHours(slotEnd.getHours() + 1);
    return slotEnd;
};

export const expireFinishedBookings = async (): Promise<number> => {
    const candidates = await Booking.find({
        status: { $in: ["PENDING", "CONFIRMED"] },
        $or: [
            { status: "CONFIRMED" },
            { status: "PENDING", paymentStatus: "PAID" },
        ],
    });

    const expiredIds = candidates
        .filter((booking) => getSlotEnd(booking).getTime() <= Date.now())
        .map((booking) => booking._id);

    if (expiredIds.length) {
        await Booking.updateMany(
            { _id: { $in: expiredIds }, status: { $in: ["PENDING", "CONFIRMED"] } },
            { $set: { status: "EXPIRED" } },
        );
    }
    return expiredIds.length;
};

const getBookingAmount = (restaurant: any): number => {
    const configuredAmount = Number(process.env.BOOKING_AMOUNT_CENTS);
    if (Number.isFinite(configuredAmount) && configuredAmount > 0) return configuredAmount;

    const priceAmounts: Record<string, number> = {
        "$": 2500,
        "$$": 5000,
        "$$$": 7500,
        "$$$$": 10000,
    };
    return priceAmounts[restaurant.priceRange] || 5000;
};

// Create a new booking
// POST /api/bookings
// @access Private
export const createBooking = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const { restaurantId, date, time, guests, occasion, specialRequests } =
            req.body;

        if (!restaurantId || !date || !time || !guests) {
            res
                .status(400)
                .json({ message: "Please provide all required reservation details" });
            return;
        }

        // Check if restaurant exists
        const restaurant = await Restaurant.findById(restaurantId);
        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" });
            return;
        }

        // Verify restaurant is approved
        if (restaurant.status !== "approved") {
            res
                .status(400)
                .json({ message: "Restaurant are not open for this restaurant yet" });
            return;
        }

        const requestedGuests = Number(guests);
        if (!Number.isFinite(requestedGuests) || requestedGuests < 1) {
            res.status(400).json({ message: "Please provide a valid guest count" });
            return;
        }

        const bookingDate = new Date(date);
        if (Number.isNaN(bookingDate.getTime())) {
            res.status(400).json({ message: "Please provide a valid booking date" });
            return;
        }

        await expireFinishedBookings();
        const [hours, minutes] = time.split(":").map(Number);
        const slotStart = new Date(bookingDate);
        slotStart.setHours(hours || 0, minutes || 0, 0, 0);
        if (slotStart.getTime() <= Date.now()) {
            res.status(400).json({ message: "That reservation time has already started." });
            return;
        }

        const existingBookings = await Booking.find({
            restaurant: restaurantId,
            date: bookingDate,
            time,
            status: { $in: ["PENDING", "CONFIRMED"] },
        });

        const bookedSeats = existingBookings.reduce(
            (total, booking) => total + booking.guests,
            0,
        );
        const totalSeats = restaurant.totalSeats || 20;
        const availableSeats = totalSeats - bookedSeats;

        if (requestedGuests > availableSeats) {
            res.status(400).json({
                message: `Unable to reserve. Only ${availableSeats} seats are available for this time slot.`,
            });
            return;
        }

        const slotTaken = existingBookings.some((booking) => booking.time === time);
        if (slotTaken) {
            res.status(409).json({ message: "This slot is already held or booked." });
            return;
        }

        const amount = getBookingAmount(restaurant);
        const booking = await Booking.create({
            user: req.user?._id,
            restaurant: restaurantId,
            date: bookingDate,
            time,
            guests: requestedGuests,
            occasion,
            specialRequests,
            status: "PENDING",
            amount,
            paymentStatus: "UNPAID",
        });

        try {
            if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.includes("your_")) {
                throw new Error("STRIPE_SECRET_KEY is not configured");
            }

            const clientUrl = (process.env.CLIENT_URL || "http://localhost:4200").replace(/\/$/, "");
            const session = await stripe.checkout.sessions.create({
                mode: "payment",
                line_items: [{
                    quantity: 1,
                    price_data: {
                        currency: "usd",
                        unit_amount: amount,
                        product_data: {
                            name: `Table reservation at ${restaurant.name}`,
                            description: `${bookingDate.toISOString().slice(0, 10)} at ${time} for ${requestedGuests} guests`,
                        },
                    },
                }],
                metadata: {
                    bookingId: booking._id.toString(),
                },
                success_url: `${clientUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}&booking_id=${booking._id}`,
                cancel_url: `${clientUrl}/payment-cancel?booking_id=${booking._id}`,
                expires_at: Math.floor(Date.now() / 1000) + (30 * 60),
            });

            res.status(201).json({
                booking,
                url: session.url,
                sessionId: session.id,
            });
        } catch (error) {
            await Booking.findByIdAndUpdate(booking._id, { status: "EXPIRED" });
            throw error;
        }
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Get logged in user bookings
// GET /api/bookings/my
// @access Private
export const getMyBookings = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        await expireFinishedBookings();
        const bookings = await Booking.find({ user: req.user?._id })
            .populate("restaurant", "name location image address slug")
            .sort({ date: -1, time: -1 });
        res.json(bookings);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Get a booking status for payment-success polling
// GET /api/bookings/:id/status
export const getBookingStatus = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const booking = await Booking.findById(req.params.id).populate(
            "restaurant",
            "name location address image",
        );
        if (!booking) {
            res.status(404).json({ message: "Booking not found" });
            return;
        }
        if (booking.user.toString() !== req.user?._id.toString()) {
            res.status(403).json({ message: "Not authorized to view this booking" });
            return;
        }
        res.json({
            status: booking.status,
            paymentStatus: booking.paymentStatus,
            booking,
        });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

// Cancel a booking
// PUT /api/bookings/:id/cancel
// @access Private
export const cancelBooking = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            res.status(404).json({ message: "Booking not found" });
            return;
        }

        if (booking.user.toString() !== req.user?._id.toString()) {
            res
                .status(401)
                .json({ message: "Not authorized to cancel this booking" });
            return;
        }

        if (booking.status === "CANCELLED") {
            res.json(booking);
            return;
        }

        const hoursUntilBooking = (booking.date.getTime() - Date.now()) / (1000 * 60 * 60);
        if (booking.status === "CONFIRMED" && hoursUntilBooking < 24) {
            res.status(400).json({
                message: "Refundable cancellation window has closed. Cancellations require at least 24 hours notice.",
            });
            return;
        }

        if (booking.status === "CONFIRMED") {
            const payment = await Payment.findOne({ booking: booking._id, status: "PAID" });
            if (payment?.paymentIntentId) {
                await stripe.refunds.create({ payment_intent: payment.paymentIntentId });
                payment.status = "REFUNDED";
                payment.refundedAt = new Date();
                await payment.save();
                booking.paymentStatus = "REFUNDED";
            }
        }

        booking.status = "CANCELLED";
        await booking.save();
        const populatedBooking = await booking.populate(
            "restaurant",
            "name location image address",
        );
        res.json(populatedBooking);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};