import { Document, model, Schema } from "mongoose";

export interface IUser extends Document {
    name: string;
    email: string;
    password?: string;
    isEmailVerified?: boolean;
    emailVerificationOtpHash?: string;
    emailVerificationOtpExpires?: Date;
    emailVerificationOtpAttempts?: number;
    passwordResetOtpHash?: string;
    passwordResetOtpExpires?: Date;
    passwordResetOtpAttempts?: number;
    passwordResetTokenHash?: string;
    passwordResetExpires?: Date;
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
    isEmailVerified: {
        type: Boolean,
        default: true,
    },
    emailVerificationOtpHash: {
        type: String,
        required: false,
        select: false,
    },
    emailVerificationOtpExpires: {
        type: Date,
        required: false,
        select: false,
    },
    emailVerificationOtpAttempts: {
        type: Number,
        required: false,
        select: false,
    },
    passwordResetOtpHash: {
        type: String,
        required: false,
        select: false,
    },
    passwordResetOtpExpires: {
        type: Date,
        required: false,
        select: false,
    },
    passwordResetOtpAttempts: {
        type: Number,
        required: false,
        select: false,
    },
    passwordResetTokenHash: {
        type: String,
        required: false,
        select: false,
        index: true,
    },
    passwordResetExpires: {
        type: Date,
        required: false,
        select: false,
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
        delete ret.emailVerificationOtpHash;
        delete ret.emailVerificationOtpExpires;
        delete ret.emailVerificationOtpAttempts;
        delete ret.passwordResetOtpHash;
        delete ret.passwordResetOtpExpires;
        delete ret.passwordResetOtpAttempts;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        return ret;
    }
});

export const User = model<IUser>("User", UserSchema);