import { Document, model, Schema, Types } from "mongoose";

export interface IRestaurant extends Document {
    name: string;
    slug: string;
    description: string;
    cuisine: string;
    pricePerPerson?: number;
    priceRange?: "$" | "$$" | "$$$" | "$$$$";
    rating: number;
    reviewCount: number;
    location: string;
    address: string;
    image: string;
    galleryImages: string[];
    chef: string;
    openingHours: string;
    phone: string;
    tags: string[];
    availableSlots: string[];
    featured: boolean;
    exclusive: boolean;
    owner: Types.ObjectId;
    status: "pending" | "approved" | "rejected";
    totalSeats: number;
    createdAt: Date;
    updatedAt: Date;
}

const RestaurantSchema = new Schema<IRestaurant>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
        },
        description: {
            type: String,
            required: false,
        },
        cuisine: {
            type: String,
            required: false,
            trim: true,
        },
        pricePerPerson: {
            type: Number,
            min: 0,
            required: false,
        },
        priceRange: {
            type: String,
            enum: ["$", "$$", "$$$", "$$$$"],
            required: false,
        },

        rating: { type: Number, default: 0, min: 0, max: 5 },
        reviewCount: { type: Number, default: 0 },
        location: { type: String, required: true, trim: true },
        address: { type: String, required: true },
        image: { type: String, default: "" },
        galleryImages: [{ type: String }],
        chef: { type: String, required: true },
        openingHours: { type: String, trim: true, default: "Available for reservations" },
        phone: { type: String, trim: true, default: "" },
        tags: [{ type: String }],
        availableSlots: [{ type: String }],
        featured: { type: Boolean, default: false },
        exclusive: { type: Boolean, default: false },
        owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },
        totalSeats: { type: Number, default: 20 },
    },
    {
        timestamps: true,
    },
);

export const Restaurant = model<IRestaurant>("Restaurant", RestaurantSchema);
