import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { IUser, User } from "../models/user.model.js";

export interface AuthRequest extends Request {
    user?: IUser;
}

// Middleware to protect routes and ensure the user is authenticated
export const protect = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
) => {
    let token: string | undefined;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
    ) {
        try {
            token = req.headers.authorization.split(" ")[1];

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
            return;
        } catch (error) {
            console.error(error);
            res.status(401).json({ message: "Not authorized, token failed" });
            return;
        }
    }

    if (!token) {
        res.status(401).json({ message: "Not authorized, no token" });
        return;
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