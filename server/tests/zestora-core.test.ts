import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import { Types } from "mongoose";
import {
    buildBookingCancelledEmailContent,
    buildBookingCompletedReviewEmailContent,
    buildBookingConfirmationEmailContent,
    buildEmailVerificationOtpContent,
    buildRestaurantApprovedEmailContent,
    buildRestaurantRejectedEmailContent,
} from "../config/email.js";
import { loginUser, verifyEmailOtp } from "../controllers/auth.controller.js";
import { createBooking } from "../controllers/booking.controller.js";
import {
    createRestaurantReview,
    getRestaurantAvailability,
    getReviewEligibility,
    isSlotBookingWindowClosed,
} from "../controllers/restaurant.controller.js";
import { Booking } from "../models/booking.model.js";
import { Restaurant } from "../models/restaurant.model.js";
import { Review } from "../models/review.model.js";
import { User } from "../models/user.model.js";

const createMockResponse = () => {
    const res: any = {
        statusCode: 200,
        body: undefined,
        headers: {} as Record<string, string>,
        cookies: {} as Record<string, { value: string; options: unknown }>,
        setHeader(key: string, value: string) {
            this.headers[key] = value;
            return this;
        },
        cookie(name: string, value: string, options: unknown) {
            this.cookies[name] = { value, options };
            return this;
        },
        status(code: number) {
            this.statusCode = code;
            return this;
        },
        json(payload: unknown) {
            this.body = payload;
            return this;
        },
    };
    return res;
};

test("booking confirmation, cancellation, and completed review email templates render safely", () => {
    const confirm = buildBookingConfirmationEmailContent({
        recipient: "guest@example.com",
        guestName: "Aria <Chef>",
        bookingId: "GR-1A2B3C4D",
        restaurantName: "L'Artiste",
        restaurantAddress: "42 Madison Ave, NY",
        date: "2026-12-25",
        time: "19:30",
        guests: 4,
        occasion: "Anniversary",
        specialRequests: "Window seat",
    });
    assert.match(confirm.subject, /GR-1A2B3C4D/);
    assert.match(confirm.html, /Aria &lt;Chef&gt;/);

    const cancelled = buildBookingCancelledEmailContent({
        recipient: "guest@example.com",
        guestName: "Aria",
        bookingId: "GR-1A2B3C4D",
        restaurantName: "L'Artiste",
        date: "2026-12-25",
        time: "19:30",
        guests: 4,
        cancelledBy: "guest",
    });
    assert.match(cancelled.subject, /Cancelled/i);
    assert.match(cancelled.html, /GR-1A2B3C4D/);

    const completed = buildBookingCompletedReviewEmailContent({
        recipient: "guest@example.com",
        guestName: "Aria",
        bookingId: "GR-1A2B3C4D",
        restaurantName: "L'Artiste",
        date: "2026-12-25",
        time: "19:30",
        guests: 4,
        reviewUrl: "https://zestora-web.vercel.app/restaurant/l-artiste",
    });
    assert.match(completed.subject, /Verified Diner Review/i);
    assert.match(completed.html, /https:\/\/zestora-web\.vercel\.app\/restaurant\/l-artiste/);
});

test("isSlotBookingWindowClosed enforces 30-minute cutoff for past and future dates", () => {
    assert.equal(isSlotBookingWindowClosed("2020-01-01", "18:00", 0), true);
    assert.equal(isSlotBookingWindowClosed("2099-12-31", "21:30", 0), false);
});

test("createBooking rejects duplicate confirmed booking for same user, restaurant, date, and slot (409)", async (t) => {
    const restaurantId = new Types.ObjectId();
    const userId = new Types.ObjectId();

    const originalFindById = Restaurant.findById;
    const originalBookingFind = Booking.find;

    t.after(() => {
        Restaurant.findById = originalFindById;
        Booking.find = originalBookingFind;
    });

    (Restaurant as any).findById = async () => ({
        _id: restaurantId,
        name: "L'Artiste",
        status: "approved",
        availableSlots: ["19:30"],
        totalSeats: 40,
    });
    (Booking as any).find = async () => [
        { user: userId, time: "19:30", guests: 2, status: "confirmed" },
    ];

    const req: any = {
        user: { _id: userId, name: "Diner", email: "diner@example.com" },
        body: {
            restaurantId: restaurantId.toString(),
            date: "2099-12-31",
            time: "19:30",
            guests: 2,
            tzOffset: 0,
        },
    };
    const res = createMockResponse();

    await createBooking(req, res);

    assert.equal(res.statusCode, 409);
    assert.match(res.body.message, /already have a confirmed reservation/i);
});

test("getRestaurantAvailability deducts confirmed and completed bookings accurately", async (t) => {
    const restaurantId = new Types.ObjectId();
    const originalFindById = Restaurant.findById;
    const originalBookingFind = Booking.find;

    t.after(() => {
        Restaurant.findById = originalFindById;
        Booking.find = originalBookingFind;
    });

    (Restaurant as any).findById = async () => ({
        _id: restaurantId,
        totalSeats: 93,
        availableSlots: ["21:30", "18:30"],
    });
    (Booking as any).find = async () => [
        { time: "21:30", guests: 2, status: "confirmed" },
        { time: "18:30", guests: 3, status: "completed" },
    ];

    const req: any = {
        params: { id: restaurantId.toString() },
        query: { date: "2099-12-31", tzOffset: "0" },
    };
    const res = createMockResponse();

    await getRestaurantAvailability(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.deepEqual(res.body, [
        { time: "21:30", availableSeats: 91, isPast: false, isAvailable: true },
        { time: "18:30", availableSeats: 90, isPast: false, isAvailable: true },
    ]);
});

test("createRestaurantReview rejects unverified diners (403) and allows completed-booking diners (201)", async (t) => {
    const restaurantId = new Types.ObjectId();
    const userId = new Types.ObjectId();

    const originalFindOne = Restaurant.findOne;
    const originalFindByIdAndUpdate = Restaurant.findByIdAndUpdate;
    const originalBookingExists = Booking.exists;
    const originalReviewFindOne = Review.findOne;
    const originalReviewCreate = Review.create;
    const originalReviewAggregate = Review.aggregate;

    t.after(() => {
        Restaurant.findOne = originalFindOne;
        Restaurant.findByIdAndUpdate = originalFindByIdAndUpdate;
        Booking.exists = originalBookingExists;
        Review.findOne = originalReviewFindOne;
        Review.create = originalReviewCreate;
        Review.aggregate = originalReviewAggregate;
    });

    (Restaurant as any).findOne = async () => ({
        _id: restaurantId,
        slug: "l-artiste",
        status: "approved",
    });

    // Unverified diner -> 403
    (Booking as any).exists = async () => null;
    const res403 = createMockResponse();
    await createRestaurantReview(
        { params: { slug: "l-artiste" }, user: { _id: userId }, body: { rating: 5, comment: "Great!" } } as any,
        res403,
    );
    assert.equal(res403.statusCode, 403);

    // Verified diner -> 201
    (Booking as any).exists = async () => ({ _id: new Types.ObjectId() });
    (Review as any).findOne = async () => null;
    (Review as any).create = async (doc: any) => ({
        _id: new Types.ObjectId(),
        ...doc,
        async populate() {
            return this;
        },
    });
    (Review as any).aggregate = async () => [{ _id: restaurantId, averageRating: 5, reviewCount: 1 }];
    (Restaurant as any).findByIdAndUpdate = async () => null;

    const res201 = createMockResponse();
    await createRestaurantReview(
        { params: { slug: "l-artiste" }, user: { _id: userId }, body: { rating: 5, comment: "Superb dining!" } } as any,
        res201,
    );
    assert.equal(res201.statusCode, 201);
});

test("getReviewEligibility reflects completed booking and existing review status", async (t) => {
    const restaurantId = new Types.ObjectId();
    const userId = new Types.ObjectId();

    const originalFindOne = Restaurant.findOne;
    const originalBookingExists = Booking.exists;
    const originalReviewExists = Review.exists;

    t.after(() => {
        Restaurant.findOne = originalFindOne;
        Booking.exists = originalBookingExists;
        Review.exists = originalReviewExists;
    });

    (Restaurant as any).findOne = async () => ({
        _id: restaurantId,
        slug: "l-artiste",
        status: "approved",
    });
    (Booking as any).exists = async () => ({ _id: new Types.ObjectId() });
    (Review as any).exists = async () => null;

    const res = createMockResponse();
    await getReviewEligibility({ params: { slug: "l-artiste" }, user: { _id: userId } } as any, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.canReview, true);
    assert.equal(res.body.hasCompletedBooking, true);
    assert.equal(res.body.hasReviewed, false);
});

test("buildEmailVerificationOtpContent renders 6-digit OTP and escapes HTML", () => {
    const content = buildEmailVerificationOtpContent("Sajal <Admin>", "482910");
    assert.match(content.subject, /Verify/i);
    assert.match(content.html, /482910/);
    assert.match(content.html, /Sajal &lt;Admin&gt;/);
    assert.match(content.text, /482910/);
});

test("loginUser blocks unverified accounts with 403 and requiresEmailVerification flag", async (t) => {
    const hashedPassword = await bcrypt.hash("secret123", 4);
    const originalFindOne = User.findOne;
    t.after(() => {
        User.findOne = originalFindOne;
    });

    (User as any).findOne = async () => ({
        _id: new Types.ObjectId(),
        name: "New Diner",
        email: "new@example.com",
        password: hashedPassword,
        role: "user",
        isEmailVerified: false,
    });

    const res = createMockResponse();
    await loginUser(
        { body: { email: "new@example.com", password: "secret123" } } as any,
        res,
    );

    assert.equal(res.statusCode, 403);
    assert.equal(res.body.requiresEmailVerification, true);
    assert.equal(res.body.email, "new@example.com");
});

test("verifyEmailOtp rejects invalid OTP (400) and verifies valid OTP with token + auth cookie (200)", async (t) => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = prevSecret || "test-jwt-secret-key-for-unit-tests";

    const originalFindOneAndUpdate = User.findOneAndUpdate;
    const originalUpdateOne = User.updateOne;
    t.after(() => {
        User.findOneAndUpdate = originalFindOneAndUpdate;
        User.updateOne = originalUpdateOne;
        if (prevSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = prevSecret;
        }
    });

    // Invalid/expired OTP -> 400
    (User as any).findOneAndUpdate = async () => null;
    let incremented = false;
    (User as any).updateOne = async () => {
        incremented = true;
        return { modifiedCount: 1 };
    };

    const resInvalid = createMockResponse();
    await verifyEmailOtp(
        { body: { email: "new@example.com", otp: "123456" } } as any,
        resInvalid,
    );
    assert.equal(resInvalid.statusCode, 400);
    assert.equal(incremented, true);

    // Valid OTP -> 200 + JWT + auth cookie
    const userId = new Types.ObjectId();
    (User as any).findOneAndUpdate = async () => ({
        _id: userId,
        name: "New Diner",
        email: "new@example.com",
        phone: "+8801700000000",
        role: "user",
        isEmailVerified: true,
    });

    const resValid = createMockResponse();
    await verifyEmailOtp(
        { body: { email: "new@example.com", otp: "654321" } } as any,
        resValid,
    );
    assert.equal(resValid.statusCode, 200);
    assert.equal(resValid.body.isEmailVerified, true);
    assert.equal(typeof resValid.body.token, "string");
    assert.ok(resValid.body.token.length > 20);
    assert.ok(resValid.cookies["accessToken"]);
});

test("buildRestaurantApprovedEmailContent renders venue, owner dashboard URL, live URL, and escapes HTML", () => {
    const content = buildRestaurantApprovedEmailContent({
        recipient: "owner@example.com",
        ownerName: "Sajal <Owner>",
        restaurantName: "L'Artiste",
        cuisine: "French",
        location: "Dhaka",
        dashboardUrl: "https://zestora-owner.vercel.app",
        liveUrl: "https://zestora-web.vercel.app/restaurant/l-artiste",
    });

    assert.match(content.subject, /Approved/i);
    assert.match(content.html, /Sajal &lt;Owner&gt;/);
    assert.match(content.html, /https:\/\/zestora-owner\.vercel\.app/);
    assert.match(content.html, /https:\/\/zestora-web\.vercel\.app\/restaurant\/l-artiste/);
    assert.match(content.text, /https:\/\/zestora-owner\.vercel\.app/);
});

test("buildRestaurantRejectedEmailContent renders venue, owner dashboard URL, and escapes HTML", () => {
    const content = buildRestaurantRejectedEmailContent({
        recipient: "owner@example.com",
        ownerName: "Sajal <Owner>",
        restaurantName: "L'Artiste",
        cuisine: "French",
        location: "Dhaka",
        dashboardUrl: "https://zestora-owner.vercel.app",
    });

    assert.match(content.subject, /Update required/i);
    assert.match(content.html, /Sajal &lt;Owner&gt;/);
    assert.match(content.html, /https:\/\/zestora-owner\.vercel\.app/);
    assert.match(content.text, /https:\/\/zestora-owner\.vercel\.app/);
});
