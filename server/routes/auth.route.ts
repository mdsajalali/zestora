import { Router } from "express"; 
import { getMe, loginUser, registerUser, updateMe } from "../controllers/auth.controller.js";
import { protect } from "../middlewares/auth.middleware.js";
import upload from "../config/multer.js";

const authRouter = Router();

authRouter.post("/register", registerUser);
authRouter.post("/login", loginUser);
authRouter.get("/me", protect, getMe);
authRouter.put("/me", protect, upload.single("profileImage"), updateMe);

export default authRouter;