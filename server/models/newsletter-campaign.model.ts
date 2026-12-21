import mongoose, { Document, Schema, Types } from "mongoose";

export interface INewsletterCampaign extends Document {
    subject: string;
    message: string;
    target: "all" | "selected";
    recipients: string[];
    failedRecipients: string[];
    sentCount: number;
    failedCount: number;
    totalRecipients: number;
    sentBy?: Types.ObjectId;
    sentAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

const newsletterCampaignSchema = new Schema<INewsletterCampaign>(
    {
        subject: {
            type: String,
            required: true,
            trim: true,
            maxlength: 160,
        },
        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 10000,
        },
        target: {
            type: String,
            enum: ["all", "selected"],
            required: true,
        },
        recipients: {
            type: [String],
            default: [],
        },
        failedRecipients: {
            type: [String],
            default: [],
        },
        sentCount: {
            type: Number,
            required: true,
            default: 0,
        },
        failedCount: {
            type: Number,
            required: true,
            default: 0,
        },
        totalRecipients: {
            type: Number,
            required: true,
            default: 0,
        },
        sentBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },
        sentAt: {
            type: Date,
            default: Date.now,
            index: true,
        },
    },
    { timestamps: true }
);

export const NewsletterCampaign = mongoose.model<INewsletterCampaign>(
    "NewsletterCampaign",
    newsletterCampaignSchema
);
