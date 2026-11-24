import { Document, model, Schema, Types } from "mongoose";

export interface IReview extends Document {
    user: Types.ObjectId;
    restaurant: Types.ObjectId;
    rating: number;
    comment: string;
    createdAt: Date;
    updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 2, maxlength: 1000 },
}, {
    timestamps: true,
});

ReviewSchema.index({ user: 1, restaurant: 1 }, { unique: true });

export const Review = model<IReview>("Review", ReviewSchema);
