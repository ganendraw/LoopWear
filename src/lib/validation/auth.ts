import { z } from "zod";

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8).max(128);

export const authInputSchemas = {
  "/sign-up/email": z.object({ name: z.string().trim().min(2).max(80), email, password }),
  "/sign-in/email": z.object({ email, password }),
  "/request-password-reset": z.object({ email, redirectTo: z.string().max(2048).optional() }),
  "/reset-password": z.object({ token: z.string().min(1).max(2048), newPassword: password }),
} as const;
