import { z } from "zod";
import { profileFields } from "./user.schema.js";

export const registerSchema = z.object({
    ...profileFields,
    email: z.string().email(),
    password: z.string().min(8),
});

export type RegisterUserInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
    identifier: z.string().min(1),
    password: z.string().min(1),
});

export type LoginUserInput = z.infer<typeof loginSchema>;
