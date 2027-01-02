import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { User } from "../models/user.model.js";
import { PortalHandoff } from "../models/portal-handoff.model.js";
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { isSupportedImageType, saveUserProfileImage } from "../config/imageStorage.js";
import {
    sendEmailVerificationOtpEmail,
    sendPasswordResetOtpEmail,
} from "../config/email.js";

// Helper to generate JWT token
const generateToken = (id: string, issuedAt?: number) => {
    const payload = issuedAt === undefined ? { id } : { id, iat: issuedAt };
    return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: "30d" });
};

const authCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" as const : "lax" as const,
    path: "/",
    ...(process.env.AUTH_COOKIE_DOMAIN ? { domain: process.env.AUTH_COOKIE_DOMAIN } : {}),
    maxAge: 30 * 24 * 60 * 60 * 1000,
});

const setAuthCookie = (res: Response, token: string): void => {
    res.cookie("accessToken", token, authCookieOptions());
};

// Register a new user
// POST  /api/auth/register
export const registerUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password, phone, role } = req.body;
        const normalizedName = typeof name === "string" ? name.trim() : "";
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const rawPassword = typeof password === "string" ? password : "";

        if (!normalizedName || !normalizedEmail || !rawPassword) {
            res.status(400).json({ message: "Please provide all required fields" });
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            res.status(400).json({ message: "Please enter a valid email address" });
            return;
        }

        if (rawPassword.length < 6) {
            res.status(400).json({ message: "Password must be at least 6 characters long" });
            return;
        }

        // check if user exists (case-insensitive)
        const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const existingUser = await User.findOne({
            email: { $regex: `^${escapedEmail}$`, $options: "i" },
        });
        if (existingUser && existingUser.isEmailVerified !== false) {
            res.status(400).json({ message: "User already exists" });
            return;
        }

        // Hash password & generate 6-digit email verification OTP
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(rawPassword, salt);
        const otp = randomInt(100000, 1000000).toString();
        const otpHash = hashPasswordResetOtp(otp);
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
        const registrationRole = role === "owner" ? "owner" : "user";

        let user = existingUser;
        if (user) {
            // Refresh unverified account so the user can finish verification cleanly
            user.name = normalizedName;
            user.email = normalizedEmail;
            user.password = hashedPassword;
            user.phone = typeof phone === "string" ? phone.trim() : phone;
            user.role = registrationRole;
            user.isEmailVerified = false;
            user.emailVerificationOtpHash = otpHash;
            user.emailVerificationOtpExpires = otpExpires;
            user.emailVerificationOtpAttempts = 0;
            await user.save();
        } else {
            user = await User.create({
                name: normalizedName,
                email: normalizedEmail,
                password: hashedPassword,
                phone: typeof phone === "string" ? phone.trim() : phone,
                role: registrationRole,
                isEmailVerified: false,
                emailVerificationOtpHash: otpHash,
                emailVerificationOtpExpires: otpExpires,
                emailVerificationOtpAttempts: 0,
            });
        }

        try {
            await sendEmailVerificationOtpEmail(normalizedEmail, normalizedName, otp);
        } catch (emailError) {
            console.error("Failed to send signup verification OTP email:", emailError);
            if (!existingUser && user?._id) {
                await User.deleteOne({ _id: user._id });
            }
            res.status(500).json({
                message: "Unable to send the verification email right now. Please try again.",
            });
            return;
        }

        res.status(201).json({
            requiresEmailVerification: true,
            email: user.email,
            expiresInMinutes: 10,
            message: "We sent a 6-digit verification code to your email. Enter it to activate your account.",
        });


    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }

};

// Authenticate a user & get token
// POST  /api/auth/login
export const loginUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!normalizedEmail || !password) {
            res.status(400).json({ message: "Please provide email and password fields" });
            return;
        }

        // Check for user (supports legacy mixed-case emails too)
        const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const user =
            (await User.findOne({ email: normalizedEmail })) ??
            (await User.findOne({ email: { $regex: `^${escapedEmail}$`, $options: "i" } }));
        if (!user) {
            res.status(401).json({ message: "Invalid email or password" });
            return;
        }

        // check if password matches (user.password is not undefined because we queried it)
        const isMatch = await bcrypt.compare(password, user.password || "");
        if (!isMatch) {
            res.status(401).json({ message: "Invalid email or password" });
            return;
        }

        if (user.isEmailVerified === false) {
            res.status(403).json({
                message: "Please verify your email address before signing in.",
                requiresEmailVerification: true,
                email: user.email,
            });
            return;
        }

        const token = generateToken(user._id.toString());
        setAuthCookie(res, token);
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            profileImage: user.profileImage,
            role: user.role,
            token
        });

    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Verify signup email OTP and automatically sign the user in
// POST /api/auth/verify-email-otp
export const verifyEmailOtp = async (req: Request, res: Response): Promise<void> => {
    const email = typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) {
        res.status(400).json({ message: "Please enter a valid 6-digit verification code." });
        return;
    }

    try {
        const now = new Date();
        const otpHash = hashPasswordResetOtp(otp);

        const user = await User.findOneAndUpdate(
            {
                email,
                isEmailVerified: false,
                emailVerificationOtpHash: otpHash,
                emailVerificationOtpExpires: { $gt: now },
                emailVerificationOtpAttempts: { $lt: 5 },
            },
            {
                $set: { isEmailVerified: true },
                $unset: {
                    emailVerificationOtpHash: 1,
                    emailVerificationOtpExpires: 1,
                    emailVerificationOtpAttempts: 1,
                },
            },
            { new: true },
        );

        if (!user) {
            await User.updateOne(
                {
                    email,
                    isEmailVerified: false,
                    emailVerificationOtpExpires: { $gt: now },
                    emailVerificationOtpAttempts: { $lt: 5 },
                },
                { $inc: { emailVerificationOtpAttempts: 1 } },
            );
            res.status(400).json({ message: "The verification code is invalid or has expired." });
            return;
        }

        const token = generateToken(user._id.toString());
        setAuthCookie(res, token);
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            profileImage: user.profileImage,
            role: user.role,
            isEmailVerified: true,
            token,
        });
    } catch (error) {
        console.error("Email verification OTP failed:", error);
        res.status(500).json({ message: "Unable to verify your email right now. Please try again." });
    }
};

// Resend 6-digit email verification OTP
// POST /api/auth/resend-verification-otp
export const resendVerificationOtp = async (req: Request, res: Response): Promise<void> => {
    const email = typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            res.json({
                message: "If an unverified account exists for that email, a new verification code has been sent.",
                expiresInMinutes: 10,
            });
            return;
        }

        if (user.isEmailVerified !== false) {
            res.status(400).json({ message: "This email is already verified. Please sign in." });
            return;
        }

        const otp = randomInt(100000, 1000000).toString();
        const otpHash = hashPasswordResetOtp(otp);
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

        await User.updateOne(
            { _id: user._id },
            {
                $set: {
                    emailVerificationOtpHash: otpHash,
                    emailVerificationOtpExpires: otpExpires,
                    emailVerificationOtpAttempts: 0,
                },
            },
        );

        await sendEmailVerificationOtpEmail(user.email, user.name, otp);

        res.json({
            message: "A new 6-digit verification code has been sent to your email.",
            expiresInMinutes: 10,
        });
    } catch (error) {
        console.error("Resend email verification OTP failed:", error);
        res.status(500).json({ message: "Unable to resend verification code right now. Please try again." });
    }
};

export const createPortalHandoff = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    if (!req.user) {
        res.status(401).json({ message: "Not authorized" });
        return;
    }

    const role = req.body?.role;
    if ((role !== "owner" && role !== "admin") || req.user.role !== role) {
        res.status(403).json({ message: "You cannot access that portal." });
        return;
    }

    try {
        const code = randomBytes(32).toString("hex");
        await PortalHandoff.create({
            tokenHash: createHash("sha256").update(code).digest("hex"),
            userId: req.user._id,
            role,
            expiresAt: new Date(Date.now() + 60 * 1000),
        });
        res.status(201).json({ code });
    } catch (error) {
        console.error("Failed to create portal handoff:", error);
        res.status(500).json({ message: "Unable to open the requested portal." });
    }
};

export const exchangePortalHandoff = async (
    req: Request,
    res: Response,
): Promise<void> => {
    const code = req.body?.code;
    if (typeof code !== "string" || !/^[a-f0-9]{64}$/.test(code)) {
        res.status(400).json({ message: "Invalid or expired portal handoff." });
        return;
    }

    try {
        const handoff = await PortalHandoff.findOne({
            tokenHash: createHash("sha256").update(code).digest("hex"),
            expiresAt: { $gt: new Date() },
        });
        if (!handoff) {
            res.status(401).json({ message: "Invalid or expired portal handoff." });
            return;
        }

        const user = await User.findById(handoff.userId).select("-password");
        if (!user || user.role !== handoff.role) {
            res.status(401).json({ message: "Portal access is no longer available." });
            return;
        }

        let tokenIssuedAt = handoff.tokenIssuedAt;
        if (tokenIssuedAt === undefined) {
            const issuedAt = Math.floor(Date.now() / 1000);
            const claimedHandoff = await PortalHandoff.findOneAndUpdate(
                {
                    _id: handoff._id,
                    tokenIssuedAt: { $exists: false },
                    expiresAt: { $gt: new Date() },
                },
                { $set: { tokenIssuedAt: issuedAt } },
                { new: true },
            );
            if (claimedHandoff) {
                tokenIssuedAt = claimedHandoff.tokenIssuedAt;
            } else {
                const refreshedHandoff = await PortalHandoff.findOne({
                    _id: handoff._id,
                    expiresAt: { $gt: new Date() },
                });
                tokenIssuedAt = refreshedHandoff?.tokenIssuedAt;
            }
        }

        if (tokenIssuedAt === undefined) {
            res.status(401).json({ message: "Invalid or expired portal handoff." });
            return;
        }

        const token = generateToken(user._id.toString(), tokenIssuedAt);
        setAuthCookie(res, token);
        res.json({ token, role: user.role });
    } catch (error) {
        console.error("Failed to exchange portal handoff:", error);
        res.status(500).json({ message: "Unable to verify portal access." });
    }
};

export const logoutUser = (_req: Request, res: Response): void => {
    const { maxAge: _maxAge, ...options } = authCookieOptions();
    res.clearCookie("accessToken", options);
    res.json({ message: "Signed out successfully." });
};

export const becomeRestaurantOwner = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    if (!req.user) {
        res.status(401).json({ message: "Please sign in to apply as a restaurant owner." });
        return;
    }

    if (req.user.role === "admin") {
        res.status(403).json({ message: "Admin accounts cannot apply for restaurant owner access." });
        return;
    }

    if (req.user.role === "user") {
        req.user.role = "owner";
        await req.user.save();
    }

    res.json({
        role: req.user.role,
        message: "Owner access is ready. Submit your restaurant profile for admin approval.",
    });
};

export const requestPasswordReset = async (req: Request, res: Response): Promise<void> => {
    const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
    }

    try {
        const otp = randomInt(100000, 1000000).toString();
        const otpHash = hashPasswordResetOtp(otp);
        const updateResult = await User.updateOne(
            { email },
            {
                $set: {
                    passwordResetOtpHash: otpHash,
                    passwordResetOtpExpires: new Date(Date.now() + 10 * 60 * 1000),
                    passwordResetOtpAttempts: 0,
                },
                $unset: {
                    passwordResetTokenHash: 1,
                    passwordResetExpires: 1,
                },
            },
        );

        if (updateResult.matchedCount > 0) {
            try {
                await sendPasswordResetOtpEmail(email, otp);
            } catch (error) {
                await User.updateOne(
                    { email, passwordResetOtpHash: otpHash },
                    {
                        $unset: {
                            passwordResetOtpHash: 1,
                            passwordResetOtpExpires: 1,
                            passwordResetOtpAttempts: 1,
                        },
                    },
                );
                throw error;
            }
        }

        res.json({
            message: "If an account exists for that email, a verification code has been sent.",
        });
    } catch (error) {
        console.error("Password reset code request failed:", error);
        res.status(500).json({ message: "Unable to send a verification code right now. Please try again." });
    }
};

export const verifyPasswordResetOtp = async (req: Request, res: Response): Promise<void> => {
    const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const otp = typeof req.body.otp === "string" ? req.body.otp.trim() : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) {
        res.status(400).json({ message: "The verification code is invalid or has expired." });
        return;
    }

    try {
        const now = new Date();
        const resetToken = randomBytes(32).toString("hex");
        const otpHash = hashPasswordResetOtp(otp);
        const resetTokenHash = createHash("sha256").update(resetToken).digest("hex");
        const user = await User.findOneAndUpdate(
            {
                email,
                passwordResetOtpHash: otpHash,
                passwordResetOtpExpires: { $gt: now },
                passwordResetOtpAttempts: { $lt: 5 },
            },
            {
                $set: {
                    passwordResetTokenHash: resetTokenHash,
                    passwordResetExpires: new Date(now.getTime() + 10 * 60 * 1000),
                },
                $unset: {
                    passwordResetOtpHash: 1,
                    passwordResetOtpExpires: 1,
                    passwordResetOtpAttempts: 1,
                },
            },
            { new: false },
        );

        if (!user) {
            await User.updateOne(
                {
                    email,
                    passwordResetOtpExpires: { $gt: now },
                    passwordResetOtpAttempts: { $lt: 5 },
                },
                { $inc: { passwordResetOtpAttempts: 1 } },
            );
            res.status(400).json({ message: "The verification code is invalid or has expired." });
            return;
        }

        res.json({ resetToken });
    } catch (error) {
        console.error("Password reset code verification failed:", error);
        res.status(500).json({ message: "Unable to verify the code right now. Please try again." });
    }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
    const { resetToken, password } = req.body;

    if (typeof resetToken !== "string" || !/^[a-f0-9]{64}$/.test(resetToken)) {
        res.status(400).json({ message: "Please verify your email code before resetting your password." });
        return;
    }
    if (typeof password !== "string" || password.length < 8) {
        res.status(400).json({ message: "Password must be at least 8 characters long." });
        return;
    }

    try {
        const tokenHash = createHash("sha256").update(resetToken).digest("hex");
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.findOneAndUpdate(
            {
                passwordResetTokenHash: tokenHash,
                passwordResetExpires: { $gt: new Date() },
            },
            {
                $set: { password: hashedPassword },
                $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 },
            },
            { new: false },
        );

        if (!user) {
            res.status(400).json({ message: "Your verification has expired. Request and verify a new code." });
            return;
        }

        res.json({ message: "Password updated. You can now sign in with your new password." });
    } catch (error) {
        console.error("Password reset failed:", error);
        res.status(500).json({ message: "Unable to reset your password right now. Please try again." });
    }
};

const hashPasswordResetOtp = (otp: string): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET must be configured to securely verify password reset codes.");
    }
    return createHmac("sha256", secret).update(otp).digest("hex");
};

// Get user profile
// GET  /api/auth/me
// @access Private
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        if (!req.user) {
            res.status(401).json({ message: "Not authorized" });
            return
        }
        res.json(req.user)
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ message: error.message });
    }
};

// Update the authenticated user's phone number and optional profile image
// PUT /api/auth/me
export const updateMe = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        if (!req.user) {
            res.status(401).json({ message: "Not authorized" });
            return;
        }

        if (typeof req.body.phone !== "string") {
            res.status(400).json({ message: "Phone number must be provided as text." });
            return;
        }

        if (req.file && !isSupportedImageType(req.file.mimetype)) {
            res.status(400).json({ message: "Unsupported image type. Use JPG, PNG, WEBP, or GIF." });
            return;
        }

        req.user.phone = req.body.phone.trim();
        if (req.file) {
            req.user.profileImage = await saveUserProfileImage(
                req.file,
                req.user._id.toString(),
            );
        }

        await req.user.save();
        res.json(req.user);
    } catch (error: any) {
        console.error("Error updating user profile:", error);
        res.status(500).json({ message: error.message || "Failed to update profile." });
    }
};