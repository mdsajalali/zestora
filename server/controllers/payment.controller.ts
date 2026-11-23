import { Request, Response } from "express";
import Stripe from "stripe";
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Booking } from "../models/booking.model.js";
import { Payment } from "../models/payment.model.js";
import { Restaurant } from "../models/restaurant.model.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder");

export const stripeWebhook = async (req: Request, res: Response): Promise<void> => {
    const signature = req.headers["stripe-signature"];
    if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
        res.status(400).json({ message: "Missing Stripe webhook configuration" });
        return;
    }

    let event: Stripe.Event;
    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET,
        );
    } catch (error: any) {
        res.status(400).json({ message: `Webhook signature verification failed: ${error.message}` });
        return;
    }

    try {
        if (event.type === "checkout.session.completed") {
            const session = event.data.object as Stripe.Checkout.Session;
            const bookingId = session.metadata?.bookingId;
            if (!bookingId) {
                res.status(400).json({ message: "Booking metadata missing" });
                return;
            }

            const alreadyProcessed = await Payment.findOne({ stripeSessionId: session.id });
            if (alreadyProcessed) {
                await Booking.findByIdAndUpdate(bookingId, {
                    status: "CONFIRMED",
                    paymentStatus: "PAID",
                });
                res.json({ received: true });
                return;
            }

            const booking = await Booking.findById(bookingId).populate("restaurant");
            if (!booking) {
                res.status(404).json({ message: "Booking not found" });
                return;
            }

            const restaurant = await Restaurant.findById(booking.restaurant);
            if (!restaurant) {
                res.status(404).json({ message: "Restaurant not found" });
                return;
            }

            const amount = session.amount_total ?? booking.amount;
            const commissionAmount = Math.round(amount * 0.10);
            const ownerAmount = amount - commissionAmount;
            const paymentIntentId = typeof session.payment_intent === "string"
                ? session.payment_intent
                : session.payment_intent?.id;

            try {
                await Payment.create({
                    booking: booking._id,
                    user: booking.user,
                    restaurant: restaurant._id,
                    owner: restaurant.owner,
                    stripeSessionId: session.id,
                    paymentIntentId,
                    amount,
                    currency: session.currency || "usd",
                    commissionAmount,
                    ownerAmount,
                    status: "PAID",
                    paidAt: new Date(),
                });
            } catch (error: any) {
                if (error?.code !== 11000) throw error;
            }

            await Booking.findByIdAndUpdate(booking._id, {
                status: "CONFIRMED",
                paymentStatus: "PAID",
                amount,
            });
        }

        if (event.type === "checkout.session.expired") {
            const session = event.data.object as Stripe.Checkout.Session;
            const bookingId = session.metadata?.bookingId;
            if (bookingId) {
                await Booking.findByIdAndUpdate(bookingId, {
                    status: "CANCELLED",
                    paymentStatus: "UNPAID",
                });
            }
        }

        res.json({ received: true });
    } catch (error: any) {
        console.error("Stripe webhook error:", error);
        res.status(500).json({ message: error.message });
    }
};

export const refundBooking = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            res.status(404).json({ message: "Booking not found" });
            return;
        }

        const restaurant = await Restaurant.findById(booking.restaurant);
        const isUser = booking.user.toString() === req.user?._id.toString();
        const isOwner = restaurant?.owner.toString() === req.user?._id.toString();
        if (!isUser && !isOwner && req.user?.role !== "admin") {
            res.status(403).json({ message: "Not authorized to refund this booking" });
            return;
        }

        if (booking.status !== "CONFIRMED") {
            res.status(400).json({ message: "Only confirmed bookings can be refunded" });
            return;
        }

        const hoursUntilBooking = (booking.date.getTime() - Date.now()) / (1000 * 60 * 60);
        if (hoursUntilBooking < 24) {
            res.status(400).json({ message: "Refund window has closed. Refund required at least 24 hours notice." });
            return;
        }

        const payment = await Payment.findOne({ booking: booking._id, status: "PAID" });
        if (!payment) {
            res.status(400).json({ message: "No paid payment found for this booking" });
            return;
        }
        if (!payment.paymentIntentId) {
            res.status(400).json({ message: "Stripe payment intent is unavailable" });
            return;
        }

        await stripe.refunds.create({ payment_intent: payment.paymentIntentId });
        payment.status = "REFUNDED";
        payment.refundedAt = new Date();
        await payment.save();
        booking.status = "CANCELLED";
        booking.paymentStatus = "REFUNDED";
        await booking.save();

        res.json({ message: "Booking refunded and cancelled", booking });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const getOwnerOverview = async (req: AuthRequest, res: Response): Promise<void> => {
    const restaurants = await Restaurant.find({ owner: req.user?._id }).select("_id");
    const restaurantIds = restaurants.map((restaurant) => restaurant._id);

    const paidMatch = { owner: req.user?._id, status: "PAID" };
    const earnings = await Payment.aggregate([
        { $match: paidMatch },
        { $group: { _id: null, totalEarnings: { $sum: "$ownerAmount" }, paidBookings: { $sum: 1 } } },
    ]);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const [totalBookings, todayBookings, monthlyRevenue, recentBookings] = await Promise.all([
        Booking.countDocuments({ restaurant: { $in: restaurantIds } }),
        Booking.countDocuments({ restaurant: { $in: restaurantIds }, createdAt: { $gte: startOfToday } }),
        Payment.aggregate([
            { $match: paidMatch },
            { $group: {
                _id: { year: { $year: "$paidAt" }, month: { $month: "$paidAt" } },
                revenue: { $sum: "$ownerAmount" },
            } },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]),
        Booking.find({ restaurant: { $in: restaurantIds } })
            .populate("user", "name email")
            .populate("restaurant", "name")
            .sort({ createdAt: -1 })
            .limit(10),
    ]);

    res.json({
        totalBookings,
        todayBookings,
        totalEarnings: earnings[0]?.totalEarnings || 0,
        monthlyRevenue,
        recentBookings,
    });
};

export const getAdminOverview = async (_req: AuthRequest, res: Response): Promise<void> => {
    const [totalRestaurants, totalBookings, earnings, earningsPerRestaurant] = await Promise.all([
        Restaurant.countDocuments(),
        Booking.countDocuments(),
        Payment.aggregate([
            { $match: { status: "PAID" } },
            { $group: { _id: null, totalEarnings: { $sum: "$amount" }, paidBookings: { $sum: 1 } } },
        ]),
        Payment.aggregate([
            { $match: { status: "PAID" } },
            { $group: { _id: "$restaurant", earnings: { $sum: "$amount" }, bookings: { $sum: 1 } } },
            { $sort: { earnings: -1 } },
        ]),
    ]);

    const restaurantIds = earningsPerRestaurant.map((item) => item._id);
    const restaurants = await Restaurant.find({ _id: { $in: restaurantIds } }).select("name");
    const names = new Map(restaurants.map((restaurant) => [restaurant._id.toString(), restaurant.name]));

    res.json({
        totalRestaurants,
        totalBookings,
        totalEarnings: earnings[0]?.totalEarnings || 0,
        earningsPerRestaurant: earningsPerRestaurant.map((item) => ({
            restaurantId: item._id,
            restaurantName: names.get(item._id.toString()) || "Unknown restaurant",
            earnings: item.earnings,
            bookings: item.bookings,
        })),
    });
};
