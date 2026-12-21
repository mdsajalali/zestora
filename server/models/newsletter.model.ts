import mongoose, { Document, Schema } from "mongoose";

export interface INewsletterSubscriber extends Document {
    email: string;
    status: "active" | "unsubscribed";
    subscribedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

const newsletterSubscriberSchema = new Schema<INewsletterSubscriber>(
    {
        email: {
            type: String,
            required: [true, "Email address is required"],
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        status: {
            type: String,
            enum: ["active", "unsubscribed"],
            default: "active",
        },
        subscribedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

export const NewsletterSubscriber = mongoose.model<INewsletterSubscriber>(
    "NewsletterSubscriber",
    newsletterSubscriberSchema
);
