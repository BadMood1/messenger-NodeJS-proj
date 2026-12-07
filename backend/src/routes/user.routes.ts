import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { search, updateMe } from "../controllers/user.controller.js";
// api/users/

export const userRouter = Router();

userRouter.get("/search", authMiddleware, search);
userRouter.patch("/me", authMiddleware, updateMe);
