import { Router } from "express"; 
import { rateLimit } from "express-rate-limit";
import {
    getMe,
    loginUser,
    logoutUser,
    registerUser,
    becomeRestaurantOwner,
    requestPasswordReset,
    resetPassword,
    verifyPasswordResetOtp,
    updateMe,
    createPortalHandoff,
    exchangePortalHandoff,
    verifyEmailOtp,
    resendVerificationOtp,
} from "../controllers/auth.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import upload from "../config/multer.js";

const authRouter = Router();
const passwordResetRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many reset requests. Please try again in 15 minutes." },
});
const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts. Please try again in 15 minutes." },
});
const portalHandoffExchangeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many portal verification attempts. Please try again later." },
});

authRouter.post("/register", registerUser);
authRouter.post("/verify-email-otp", passwordResetLimiter, verifyEmailOtp);
authRouter.post("/resend-verification-otp", passwordResetRequestLimiter, resendVerificationOtp);
authRouter.post("/login", loginUser);
authRouter.post("/logout", logoutUser);
authRouter.post("/portal-handoff", protect, createPortalHandoff);
authRouter.post("/portal-handoff/exchange", portalHandoffExchangeLimiter, exchangePortalHandoff);
authRouter.post("/become-owner", protect, becomeRestaurantOwner);
authRouter.post("/forgot-password", passwordResetRequestLimiter, requestPasswordReset);
authRouter.post("/verify-password-reset-otp", passwordResetLimiter, verifyPasswordResetOtp);
authRouter.post("/reset-password", passwordResetLimiter, resetPassword);
authRouter.get("/me", protect, getMe);
authRouter.put("/me", protect, upload.single("profileImage"), updateMe);

export default authRouter;