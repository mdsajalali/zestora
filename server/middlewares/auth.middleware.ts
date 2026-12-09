import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { IUser, User } from "../models/user.model.js";

export interface AuthRequest extends Request {
    user?: IUser;
}

const getCookieToken = (req: Request): string | undefined => {
    const cookie = req.headers.cookie
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith("accessToken="));

    const token = cookie?.slice("accessToken=".length);
    return token || undefined;
};

// Middleware to protect routes and ensure the user is authenticated
export const protect = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
    const authorization = req.headers.authorization;
    const bearerToken = authorization?.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length)
        : undefined;
    const token = bearerToken || getCookieToken(req);
    if (!token) {
        res.status(401).json({ message: "Not authorized, no token" });
        return;
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
            id: string;
        };
        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            res.status(401).json({ message: "Not authorized, user not found" });
            return;
        }

        req.user = user;
        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(401).json({ message: "Session expired. Please sign in again." });
            return;
        }

        if (error instanceof jwt.JsonWebTokenError) {
            console.warn("Rejected invalid access token:", error.message);
            res.status(401).json({ message: "Invalid session. Please sign in again." });
            return;
        }

        console.error("Failed to verify access token:", error);
        res.status(401).json({ message: "Not authorized, token failed" });
    }
};

// admin only middleware
export const adminOnly = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
    if (req.user && req.user.role === "admin") {
        next();
    } else {
        res.status(403).json({ message: "Access denied, admin role required" });
    }
}

// owner only middleware
export const ownerOnly = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
    // if (req.user && (req.user.role === "owner" || req.user.role === "admin")) { if you want to allow admin to access owner routes, uncomment this line and comment the next line
    if (req.user && req.user.role === "owner") {
        next();
    } else {
        res.status(403).json({
            message: "Access denied, restaurant owner role required",
            role: req.user?.role || null,
        });
    }
}