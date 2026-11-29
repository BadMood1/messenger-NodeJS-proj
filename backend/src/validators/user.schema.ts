import { z } from "zod";

export const profileFields = {
    name: z.string().trim().min(1, "Name must contain at least 1 character"),
    username: z.string().trim().min(3, "Username must contain at least 3 characters").max(32, "Username must contain at most 32 characters"),
};

export const updateProfileSchema = z.strictObject(profileFields);
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
