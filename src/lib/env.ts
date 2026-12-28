import { z } from "zod";

const optionalUrl = z.string().url().optional().or(z.literal(""));

const environmentSchema = z.object({
  DATABASE_URL: optionalUrl,
  DIRECT_URL: optionalUrl,
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: optionalUrl,
  NEXT_PUBLIC_APP_URL: optionalUrl,
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  SEED_ADMIN_EMAIL: z.string().email().optional(),
  SEED_ADMIN_PASSWORD: z.string().min(8).optional(),
  SEED_DEMO_PASSWORD: z.string().min(8).optional(),
});

export type AppEnvironment = z.infer<typeof environmentSchema>;

export function getEnvironment(source: NodeJS.ProcessEnv = process.env): AppEnvironment {
  return environmentSchema.parse(source);
}

export function getRequiredEnvironmentValue(
  key: "DATABASE_URL" | "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL",
  source: AppEnvironment = getEnvironment(),
): string {
  const value = source[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}
