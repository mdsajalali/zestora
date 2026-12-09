import { model, Schema, Types } from "mongoose";

export interface IPortalHandoff {
    tokenHash: string;
    userId: Types.ObjectId;
    role: "owner" | "admin";
    expiresAt: Date;
    tokenIssuedAt?: number;
}

const PortalHandoffSchema = new Schema<IPortalHandoff>({
    tokenHash: {
        type: String,
        required: true,
        unique: true,
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    role: {
        type: String,
        enum: ["owner", "admin"],
        required: true,
    },
    expiresAt: {
        type: Date,
        required: true,
        expires: 0,
    },
    tokenIssuedAt: {
        type: Number,
    },
});

export const PortalHandoff = model<IPortalHandoff>("PortalHandoff", PortalHandoffSchema);
