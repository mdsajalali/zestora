import { Document, model, Schema, Types } from "mongoose";
import crypto from "crypto";

export interface IBooking extends Document {
    user: Types.ObjectId;
    restaurant: Types.ObjectId;
    date: Date;
    time: string;
    guests: number;
    occasion?: string;
    specialRequests?: string;
    status: "PENDING" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
    amount: number;
    paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
    bookingId: string;
    createdAt: Date;
    updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    guests: { type: Number, required: true, min: 1 },
    occasion: { type: String, trim: true },
    specialRequests: { type: String, trim: true },
    status: { type: String, enum: ["PENDING", "CONFIRMED", "CANCELLED", "EXPIRED"], default: "PENDING" },
    amount: { type: Number, required: true, min: 0, default: 0 },
    paymentStatus: { type: String, enum: ["UNPAID", "PAID", "REFUNDED"], default: "UNPAID" },
    bookingId: { type: String, unique: true },
}, {
    timestamps: true
});

BookingSchema.index(
    { restaurant: 1, date: 1, time: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ["PENDING", "CONFIRMED"] } },
    },
);

// Auto generate reference code on save
BookingSchema.pre<IBooking>("save", function () {
    if (!this.bookingId) {
        this.bookingId = `GR-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    }
})

export const Booking = model<IBooking>("Booking", BookingSchema);