import { z } from "zod";

export const userProfileSchema = z.object({
  id: z.string(),
  username: z.string(),
  displayName: z.string(),
  role: z.string(),
  permissions: z.array(z.string()),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

export const sessionResponseSchema = z.object({
  user: userProfileSchema,
  expiresAt: z.string(),
  csrfToken: z.string().optional(),
});

export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const loginFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username is required.")
    .max(128, "Username must be 128 characters or fewer."),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(256, "Password must be 256 characters or fewer."),
});

export type LoginCredentials = z.infer<typeof loginFormSchema>;
