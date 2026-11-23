import { Document, model, Schema, Types } from "mongoose";

export interface IPayment extends Document {
    booking: Types.ObjectId;
    user: Types.ObjectId;
    restaurant: Types.ObjectId;
    owner: Types.ObjectId;
    stripeSessionId: string;
    paymentIntentId?: string;
    amount: number;
    currency: string;
    commissionAmount: number;
    ownerAmount: number;
    status: "PAID" | "REFUNDED";
    paidAt?: Date;
    refundedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>({
    booking: { type: Schema.Types.ObjectId, ref: "Booking", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    stripeSessionId: { type: String, required: true, unique: true },
    paymentIntentId: { type: String },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "usd" },
    commissionAmount: { type: Number, required: true, min: 0 },
    ownerAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["PAID", "REFUNDED"], default: "PAID" },
    paidAt: { type: Date },
    refundedAt: { type: Date },
}, { timestamps: true });

export const Payment = model<IPayment>("Payment", PaymentSchema);
