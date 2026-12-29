import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Restaurant } from "../models/restaurant.model.js";
import { Booking } from "../models/booking.model.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";
import { sendBookingCancelledEmail, sendBookingConfirmationEmail } from "../config/email.js";
import { BOOKING_CUTOFF_MINUTES, isSlotBookingWindowClosed } from "./restaurant.controller.js";

// Create a new booking
// POST /api/bookings
// @access Private
export const createBooking = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const {
            restaurantId,
            date,
            time,
            guests,
            occasion,
            specialRequests,
            guestName,
            guestEmail,
            guestPhone,
            tzOffset,
        } = req.body;

        if (!restaurantId || !date || !time || !guests) {
            res
                .status(400)
                .json({ message: "Please provide all required reservation details" });
            return;
        }

        const bookingDate = new Date(date);
        if (Number.isNaN(bookingDate.getTime())) {
            res.status(400).json({ message: "Please provide a valid reservation date" });
            return;
        }

        const requestedGuests = Number(guests);
        if (!Number.isInteger(requestedGuests) || requestedGuests < 1) {
            res.status(400).json({ message: "Please provide a valid person size" });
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

        if (!restaurant.availableSlots.includes(time)) {
            res.status(400).json({ message: "The selected time is not available" });
            return;
        }

        const parsedTzOffset =
            typeof tzOffset === "number" && Number.isFinite(tzOffset)
                ? tzOffset
                : typeof tzOffset === "string" && tzOffset.trim() !== "" && Number.isFinite(Number(tzOffset))
                    ? Number(tzOffset)
                    : new Date().getTimezoneOffset();

        if (isSlotBookingWindowClosed(bookingDate, String(time).trim(), parsedTzOffset)) {
            res.status(400).json({
                message: `Reservations for this time slot are closed. Please book at least ${BOOKING_CUTOFF_MINUTES} minutes before the dining time.`,
            });
            return;
        }

        // Verify seat availability using a normalized UTC day range
        const dayStart = new Date(
            Date.UTC(
                bookingDate.getUTCFullYear(),
                bookingDate.getUTCMonth(),
                bookingDate.getUTCDate(),
            ),
        );
        const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

        const existingBookings = await Booking.find({
            restaurant: restaurantId,
            date: { $gte: dayStart, $lt: dayEnd },
            time: String(time).trim(),
            status: { $in: ["confirmed", "completed"] },
        });

        const hasDuplicateActiveBooking = existingBookings.some(
            (existing) =>
                existing.status === "confirmed" &&
                existing.user.toString() === req.user?._id.toString(),
        );
        if (hasDuplicateActiveBooking) {
            res.status(409).json({
                message: "You already have a confirmed reservation for this restaurant at this date and time.",
            });
            return;
        }

        const bookedSeats = existingBookings.reduce(
            (total, booking) => total + Number(booking.guests || 0),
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

        const recipientEmail =
            typeof guestEmail === "string" && guestEmail.trim()
                ? guestEmail.trim()
                : req.user?.email;
        const recipientName =
            typeof guestName === "string" && guestName.trim()
                ? guestName.trim()
                : req.user?.name || "Valued Guest";
        const recipientPhone =
            typeof guestPhone === "string" && guestPhone.trim()
                ? guestPhone.trim()
                : req.user?.phone || "";

        const booking = await Booking.create({
            user: req.user?._id,
            restaurant: restaurantId,
            date: dayStart,
            time: String(time).trim(),
            guests: Number(guests),
            occasion,
            specialRequests,
            guestName: recipientName,
            guestEmail: recipientEmail,
            guestPhone: recipientPhone,
            status: "confirmed",
        });

        const populatedBooking = await booking.populate(
            "restaurant",
            "name location image address",
        );

        let emailSent = false;
        if (recipientEmail) {
            try {
                await sendBookingConfirmationEmail({
                    recipient: recipientEmail,
                    guestName: recipientName,
                    bookingId: booking.bookingId || String(booking._id),
                    restaurantName: restaurant.name,
                    restaurantLocation: restaurant.location,
                    restaurantAddress: restaurant.address,
                    date: booking.date,
                    time: booking.time,
                    guests: booking.guests,
                    occasion: booking.occasion,
                    specialRequests: booking.specialRequests,
                });
                emailSent = true;
            } catch (emailError) {
                console.error("Failed to send booking confirmation email:", emailError);
            }
        }

        res.status(201).json({
            ...populatedBooking.toObject(),
            emailSent,
            confirmationEmail: recipientEmail || null,
        });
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
        const { isPaginated, page, limit, skip } = parsePagination(
            req.query as Record<string, unknown>,
            6,
        );
        const section = typeof req.query.section === "string" ? req.query.section : "";

        const allBookings = await Booking.find({ user: req.user?._id })
            .populate("restaurant", "name location image address slug")
            .sort({ date: -1, time: -1 });

        if (!isPaginated) {
            res.json(allBookings);
            return;
        }

        const nowMs = Date.now();
        const toTimestamp = (booking: any): number => {
            const d = new Date(booking.date);
            const [h, m] = String(booking.time ?? "00:00").split(":").map(Number);
            return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h || 0, m || 0).getTime();
        };

        const upcomingList = allBookings
            .filter((b) => b.status === "confirmed" && toTimestamp(b) >= nowMs)
            .sort((a, b) => toTimestamp(a) - toTimestamp(b));
        const historyList = allBookings
            .filter((b) => b.status !== "confirmed" || toTimestamp(b) < nowMs)
            .sort((a, b) => toTimestamp(b) - toTimestamp(a));

        const targetList = section === "upcoming"
            ? upcomingList
            : section === "history"
                ? historyList
                : allBookings;

        const paged = targetList.slice(skip, skip + limit);
        res.json({
            data: {
                bookings: paged,
                pagination: buildPaginationMeta(page, limit, targetList.length, paged.length),
            },
        });
    } catch (error: any) {
        console.error(error);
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

        if (booking.status === "completed") {
            res.status(400).json({ message: "Completed bookings cannot be cancelled" });
            return;
        }
        if (booking.status === "cancelled") {
            res.status(400).json({ message: "This booking is already cancelled" });
            return;
        }

        booking.status = "cancelled";
        await booking.save();
        const populatedBooking = await booking.populate(
            "restaurant",
            "name location image address slug",
        );

        const recipientEmail = booking.guestEmail || req.user?.email;
        const recipientName = booking.guestName || req.user?.name || "Valued Guest";
        const restaurantDoc = populatedBooking.restaurant as any;
        if (recipientEmail && restaurantDoc?.name) {
            try {
                await sendBookingCancelledEmail({
                    recipient: recipientEmail,
                    guestName: recipientName,
                    bookingId: booking.bookingId || String(booking._id),
                    restaurantName: restaurantDoc.name,
                    date: booking.date,
                    time: booking.time,
                    guests: booking.guests,
                    cancelledBy: "guest",
                });
            } catch (emailError) {
                console.error("Failed to send guest cancellation email:", emailError);
            }
        }

        res.json(populatedBooking);
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};