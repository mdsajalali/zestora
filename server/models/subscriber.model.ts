import { Document, model, Schema } from "mongoose";
import crypto from "crypto";

export interface ISubscriber extends Document {
    email: string;
    subscribedAt: Date;
    active: boolean;
    unsubscribeToken: string;
}

const SubscriberSchema = new Schema<ISubscriber>({
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    subscribedAt: { type: Date, default: Date.now },
    active: { type: Boolean, default: true },
    unsubscribeToken: {
        type: String,
        default: () => crypto.randomBytes(24).toString("hex"),
        unique: true,
        select: false,
    },
}, { timestamps: false });

export const Subscriber = model<ISubscriber>("Subscriber", SubscriberSchema);
