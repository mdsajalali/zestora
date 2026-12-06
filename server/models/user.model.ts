import { Document, model, Schema } from "mongoose";

export interface IUser extends Document {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    profileImage?: string;
    role: "user" | "admin" | "owner";
    createdAt: Date;
    updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    password: {
        type: String,
        required: false,
        minlength: 6,
    },
    phone: {
        type: String,
        required: false,
        trim: true,
    },
    profileImage: {
        type: String,
        required: false,
        trim: true,
    },
    role: {
        type: String,
        enum: ["user", "admin", "owner"],
        default: "user"
    }
}, {
    timestamps: true
});

// Remove password when converting to JSON
UserSchema.set("toJSON", {
    transform: (doc, ret) => {
        delete ret.password;
        return ret;
    }
});

export const User = model<IUser>("User", UserSchema);