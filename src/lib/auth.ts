import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { getEnvironment, getRequiredEnvironmentValue } from "@/lib/env";
import { sendAuthEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { authInputSchemas } from "@/lib/validation/auth";

const env = getEnvironment();
const googleConfigured = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  appName: "Loopwear",
  baseURL: getRequiredEnvironmentValue("BETTER_AUTH_URL", env),
  basePath: "/api/auth",
  secret: getRequiredEnvironmentValue("BETTER_AUTH_SECRET", env),
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  trustedOrigins: [env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Atur ulang password Loopwear",
        url,
        action: "mengatur ulang password",
      });
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Verifikasi email Loopwear",
        url,
        action: "memverifikasi email",
      });
    },
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
  },
  user: {
    additionalFields: {
      roles: { type: "string[]", required: false, defaultValue: ["RENTER"], input: false },
      status: { type: "string", required: false, defaultValue: "ACTIVE", input: false },
    },
  },
  ...(googleConfigured
    ? {
        socialProviders: {
          google: {
            clientId: env.GOOGLE_CLIENT_ID ?? "",
            clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
            requireEmailVerification: true,
          },
        },
      }
    : {}),
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    cookiePrefix: "loopwear",
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: false },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 10,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (context) => {
      const schema = Object.entries(authInputSchemas).find(([path]) => path === context.path)?.[1];
      if (!schema) return;
      const parsed = schema.safeParse(context.body);
      if (!parsed.success) {
        throw new APIError("BAD_REQUEST", { message: "Data yang dikirim belum valid." });
      }
    }),
  },
});
